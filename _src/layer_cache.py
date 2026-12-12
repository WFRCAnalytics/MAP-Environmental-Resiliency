"""
ensure_layers(): make sure the remote inputs listed in sources.yml are cached locally as GeoParquet.

    from layer_cache import ensure_layers
    L = ensure_layers(["rtp_at_lines", "agfl"])
    con.sql(f"SELECT * FROM '{L['agfl']}'")

sources.yml is the record of every remote input (URL, cache path, access, why). The cache itself
(data/remote/) is gitignored and can always be rebuilt. Each cached file also carries its fetch time,
feature count and service last-edit date in its Parquet metadata - see `describe_cache()`.
Whole layers are downloaded; filtering happens locally (DuckDB) in the notebooks, never at download time.
"""

from __future__ import annotations

import sys
from pathlib import Path

import duckdb
import yaml

_SRC = Path(__file__).parent
ROOT = _SRC.parent
SOURCES = ROOT / "sources.yml"
if str(_SRC) not in sys.path:
    sys.path.insert(0, str(_SRC))

from arcgis_utils import download_layer, generate_token  # noqa: E402


def load_sources() -> dict:
    with open(SOURCES, encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def ensure_layers(keys: list[str], force: bool | list[str] = False, token: str | None = None) -> dict[str, Path]:
    """Return {key: absolute cache Path}, downloading any missing (or forced) layers first."""
    layers = load_sources()["layers"]
    paths: dict[str, Path] = {}
    for key in keys:
        if key not in layers:
            raise KeyError(f"Unknown layer {key!r}. Add it to sources.yml. Known: {', '.join(sorted(layers))}")
        entry = layers[key]
        path = ROOT / entry["cache"]
        do_force = force is True or (isinstance(force, list) and key in force)
        if path.exists() and not do_force:
            print(f"[cached ] {key:<22} {_provenance(path)}")
        else:
            if entry.get("access") == "private" and token is None:
                print("  private layer - generating token from .env")
                token = generate_token()
            print(f"[fetch  ] {key:<22} {entry['url']}")
            download_layer(path, entry["url"], token=token if entry.get("access") == "private" else None, bbox=entry.get("bbox"), where=entry.get("where", "1=1"))
        paths[key] = path
    return paths


def _provenance(path: Path) -> dict:
    con = duckdb.connect()
    rows = con.execute("SELECT key, value FROM parquet_kv_metadata(?)", [path.as_posix()]).fetchall()
    con.close()
    kv = {k.decode() if isinstance(k, bytes) else k: v.decode() if isinstance(v, bytes) else v for k, v in rows}
    return {k: kv.get(k, "") for k in ("fetched_utc", "feature_count", "service_last_edit", "geometry_precision", "skipped_oids")}


def describe_cache(keys: list[str] | None = None):
    """DataFrame of every cached layer: key, description, fetched, rows, service last edit."""
    import pandas as pd

    src = load_sources()
    layers = {**src["layers"], **src.get("tables", {})}
    out = []
    for key in keys or layers:
        path = ROOT / layers[key]["cache"]
        row = {"key": key, "description": layers[key].get("description", ""), "cached": path.exists()}
        if path.exists():
            row.update(_provenance(path))
        out.append(row)
    return pd.DataFrame(out)
