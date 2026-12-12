"""
Download ArcGIS REST layers (FeatureServer / MapServer) straight into GeoParquet.

* Pure `requests` + DuckDB spatial - no arcgis SDK, no geopandas needed to fetch.
* Pages are fetched in parallel. Features are streamed to a temporary GeoJSON-lines file and converted by DuckDB, so large
  layers (e.g. statewide wetlands) do not have to fit in Python memory.
* Provenance (source URL, fetch time, feature count, service last-edit date) is written into the
  Parquet key/value metadata, so every cached file describes where it came from.

Credentials for private layers come from `.env` (see `.env.example`):
    ARCGIS_USERNAME, ARCGIS_PASSWORD, and optionally ARCGIS_PORTAL_URL (alias: ARCGIS_URL).
"""

from __future__ import annotations

import json
import os
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import duckdb
import requests
from dotenv import load_dotenv

load_dotenv()

REFERER = "https://services1.arcgis.com"
MAX_PAGE = 1000   # features per request: small pages rarely fail, even on servers that advertise 50,000
WORKERS = 6       # pages fetched at the same time
# Coordinates are requested rounded to 4 decimals of the output unit (0.1 mm in EPSG:26912), about the storage resolution of the
# source services. This removes no vertices and is far below the accuracy of any source here. It matters for correctness: some
# servers fail on very large polygons written at full floating-point precision (UGS wetlands has a polygon with 1,031,546 vertices;
# it fails unrounded and succeeds at 3, 4 or 5 decimals).
GEOMETRY_PRECISION = 4
STORE_EPSG = 26912  # NAD83 / UTM zone 12N (meters). Requested from the service itself (outSR); never reprojected locally.


def generate_token(expiration: int = 60) -> str:
    """Short-lived token for private services. Uses client=referer, which hosted AGOL services require."""
    username = os.getenv("ARCGIS_USERNAME")
    password = os.getenv("ARCGIS_PASSWORD")
    portal = os.getenv("ARCGIS_PORTAL_URL") or os.getenv("ARCGIS_URL") or "https://www.arcgis.com"
    if not username or not password:
        raise OSError("Set ARCGIS_USERNAME and ARCGIS_PASSWORD in .env (see .env.example).")
    resp = requests.post(
        portal.rstrip("/") + "/sharing/rest/generateToken",
        data={"username": username, "password": password, "client": "referer", "referer": REFERER,
              "expiration": expiration, "f": "json"},
        timeout=30,
    )
    resp.raise_for_status()
    result = resp.json()
    if "error" in result:
        raise PermissionError(f"Token generation failed: {result['error'].get('message', result['error'])}")
    return result["token"]


def _iso(epoch_ms) -> str:
    if not epoch_ms:
        return ""
    return datetime.fromtimestamp(epoch_ms / 1000, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _get(url: str, params: dict, token: str | None, attempts: int = 4) -> dict:
    if token:
        params = {**params, "token": token}
    last = None
    for attempt in range(attempts):  # long downloads (hundreds of pages) should survive a transient timeout or 5xx
        try:
            resp = requests.get(url, params=params, headers={"Referer": REFERER} if token else {}, timeout=(15, 120))
            resp.raise_for_status()
            payload = resp.json()
            break
        except (requests.RequestException, ValueError) as exc:
            last = exc
            time.sleep(2 * (attempt + 1))
    else:
        raise RuntimeError(f"Request failed after {attempts} attempts: {url}") from last
    if "error" in payload:
        err = payload["error"]
        if err.get("code") in (498, 499):
            raise PermissionError(f"Authentication required/invalid for {url}: {err.get('message')}")
        raise RuntimeError(f"ArcGIS error {err.get('code')} for {url}: {err.get('message')}")
    return payload


def layer_info(url: str, token: str | None = None) -> dict:
    """Layer metadata (fields, geometry type, maxRecordCount, editingInfo...)."""
    return _get(url.rstrip("/"), {"f": "json"}, token)


def download_layer(cache_path: Path, url: str, token: str | None = None, where: str = "1=1", bbox: list[float] | None = None) -> dict:
    """
    Download ALL features of a layer (by default) to `cache_path` as GeoParquet in EPSG:26912.
    `bbox` = [xmin, ymin, xmax, ymax] in lon/lat (EPSG:4326): only for nationwide services that have no state field.
    Returns the provenance dict that was embedded in the file.
    """
    spatial = (
        {"geometry": ",".join(str(v) for v in bbox), "geometryType": "esriGeometryEnvelope", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects"}
        if bbox else {}
    )
    url = url.rstrip("/")
    info = layer_info(url, token)
    # Some servers advertise huge pages (UGS: 50,000) and then fail on them, so request at most MAX_PAGE features at a time.
    max_count = min(int(info.get("maxRecordCount", 1000)), MAX_PAGE)
    ids = _get(url + "/query", {"where": where, "returnIdsOnly": "true", "f": "json", **spatial}, token).get("objectIds") or []
    if not ids:
        raise ValueError(f"No features returned by {url} for where={where!r}")
    oid_field = info.get("objectIdField") or next((f["name"] for f in info["fields"] if f["type"] == "esriFieldTypeOID"), "OBJECTID")
    ids.sort()
    print(f"  {len(ids):,} features, batch size {max_count} ({-(-len(ids) // max_count)} requests)")

    cache_path = Path(cache_path)
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        seq = Path(tmp) / "features.geojsonl"
        n = 0
        with open(seq, "w", encoding="utf-8") as fh:
            skipped: list[int] = []

            def fetch_ids(batch: list[int]) -> list[dict]:
                """Fetch the features whose OIDs are in `batch`. If the server rejects the page, halve it and retry (cheaply);
                a single feature the server cannot return is skipped and recorded in the file metadata (`skipped_oids`)."""
                # filter by OID range (the id list is sorted, so the range holds exactly these ids, even with a `where`)
                rng = f"({where}) AND {oid_field} >= {batch[0]} AND {oid_field} <= {batch[-1]}"
                try:
                    page = _get(url + "/query", {"where": rng, "outFields": "*", "outSR": STORE_EPSG, "f": "geojson",
                                                 "geometryPrecision": GEOMETRY_PRECISION, **spatial}, token,
                                attempts=4 if len(batch) >= max_count else 2)
                    return page.get("features", [])
                except RuntimeError:
                    if len(batch) == 1:
                        skipped.append(batch[0])
                        print(f"  skipped {oid_field} {batch[0]} (server cannot return it)")
                        return []
                    mid = len(batch) // 2
                    print(f"  page of {len(batch)} failed, splitting")
                    return fetch_ids(batch[:mid]) + fetch_ids(batch[mid:])

            # fetch several pages at once; pool.map hands the pages back in order, so the file is written in OID order
            batches = [ids[i : i + max_count] for i in range(0, len(ids), max_count)]
            with ThreadPoolExecutor(max_workers=WORKERS) as pool:
                for k, features in enumerate(pool.map(fetch_ids, batches)):
                    for feat in features:
                        fh.write(json.dumps(feat) + "\n")
                        n += 1
                    if k % 25 == 24:
                        print(f"  {n:,} / {len(ids):,}")
        prov = {
            "source_url": url,
            "where": where,
            "skipped_oids": ",".join(map(str, skipped)),
            "bbox_lonlat": ",".join(str(v) for v in bbox) if bbox else "",
            "crs": f"EPSG:{STORE_EPSG}",
            "geometry_precision": str(GEOMETRY_PRECISION),
            "fetched_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "feature_count": str(n),
            "service_last_edit": _iso((info.get("editingInfo") or {}).get("dataLastEditDate")),
        }
        # GDAL assumes GeoJSON is WGS84; the server already returned UTM coordinates (outSR), so only the CRS label is set here.
        con = duckdb.connect()
        con.execute("INSTALL spatial; LOAD spatial;")
        kv = ", ".join("'{}': '{}'".format(k, str(v).replace("'", "''")) for k, v in prov.items())
        tmp_out = cache_path.with_suffix(".parquet.tmp")
        con.execute(
            f"COPY (SELECT * EXCLUDE (geom), ST_SetCRS(geom, 'EPSG:{STORE_EPSG}') AS geom FROM ST_Read('{seq.as_posix()}')) TO '{tmp_out.as_posix()}' "
            f"(FORMAT parquet, COMPRESSION zstd, KV_METADATA {{{kv}}})"
        )
        con.close()
    tmp_out.replace(cache_path)  # atomic: an interrupted run never leaves a half-written cache
    return prov
