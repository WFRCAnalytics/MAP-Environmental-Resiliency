# Layers the analysis needs

Static reference, written 2026-12-11 and last revised 2026-12-12, so the sources for each layer can be found or replaced. The live record is `sources.yml`; this file is *not* regenerated, so check the two against each other when either changes.
Status: ✅ fetched from the organization that publishes the data; 🟡 fetched, but from a WFRC copy (or a draft) and should be replaced by the original; 🔴 no readable source yet.
'2023 item' is the ArcGIS Online item the 2023 app used (links may be dead). 'Filter' is what the 2023 analysis applied (SQL).

| Category | Code | Layer | Filter used in 2023 | 2023 item | Current service | Status |
|---|---|---|---|---|---|---|
| Agricultural and Farmland | AGFL | Agricultural and Farmland | Landuse='Agricultural' (4 counties: Box Elder, Weber, Davis, Salt Lake) | [item](https://www.arcgis.com/home/item.html?id=875527c1e41e40d8b52340f18e89fb52) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/WaterRelatedLandUse_2025/FeatureServer/27) (Utah DNR org, DNR Water Resources) | ✅ original publisher (chosen 2026-12-11)
| Cultural and Historic Resources | UHDS | Utah Historic Districts | none | [item](https://www.arcgis.com/home/item.html?id=eecae7fdf65f47aeae12ba817aa0d66b) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/HistoricDistricts/FeatureServer/0) (UGRC) | ✅ original publisher |
| Environmental Justice Consideration | CFAS (2023: EQFA) | Community Focus Areas (2023: Equity Focus Areas) | none | [item](https://www.arcgis.com/home/item.html?id=e197930af9d141e0948c72d1bb176ab5) | [service](https://services1.arcgis.com/taguadKoI1XFwivx/ArcGIS/rest/services/Equity_Focus_Areas_2023/FeatureServer/0) (WFRC) | 🟡 2023 copy fetched for the check only; 2027 areas are rebuilt from the ACS (see the note below)
| Floodplains | FLDP | Floodplains | FLD_ZONE in AE, AH, AO, VE (applied in `1_prepare.qmd`) | [2023 WFRC copy](https://www.arcgis.com/home/item.html?id=9100130e33034813833a938069b7bf79) | [FEMA NFHL, Flood Hazard Zones](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28), Utah only | 🟢 original source |
| Geological Hazards | QUFL | Quaternary Faults | none | [item](https://www.arcgis.com/home/item.html?id=9c85978d0fb54570bc60bec467e2fa7f) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Quaternary_Faults_20201207/FeatureServer/1) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | BEAR | Black Bear | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=6440f19a05c149b783baf1705e5f2a51) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Black_Bear_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | BISN | Bison | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=9bed043eb87641db88424d1080d03045) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Bison_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | BTPG | Band-Tailed Pigeon | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=524a4c4b704244d4979b4d2b56f1d937) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Band_tailed_Pigeon_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | CABS | California Bighorn Sheep | none | [item](https://www.arcgis.com/home/item.html?id=4c11e02a83f148dcafacbe203efc7432) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_California_Bighorn_Sheep_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | CAQU | California Quail | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=d5dae6ecfc8d490b87f1f67fd4d16fd9) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_California_Quail_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | CHKR | Chukar | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=97c6f7c74f704f84b687eb0746cc07ec) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Chuckar_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | CSTG | Columbian Sharp-Tailed Grouse | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=c8e7ae2533d84a9a98268357dafa15da) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Columbian_Sharptailed_Grouse_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | DEER | Mule Deer | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=a4ea235cef824862b560c693b4f7959b) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Mule_Deer_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | DGRS | Dusky Grouse | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=10382c7f5f384fc692d094fcb65bf251) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Dusky_Grouse_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | ELKS | Elk | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=224dbcbdca174d3e8648a8b5693fd130) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Elk_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | GOAT | Mountain Goat | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=b6b369f865d243399bfc80908426d31b) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Mountain_Goat_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Habitat and Wildlife | MOOS | Moose | VALUE='crucial' | [item](https://www.arcgis.com/home/item.html?id=e66c061ebd4346e3b16ed8786f5d5d78) | [service](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/Utah_Moose_Habitat/FeatureServer/0) (Utah DNR org) | ✅ original publisher |
| Hazardous Materials & Contamination | BFNT | Brownfields Not Targeted for Cleanup | none | [item](https://www.arcgis.com/home/item.html?id=5fd65304423d40b38b4d93e50698db70) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/BFNONTARGETED/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | BFWT | Brownfields Targeted for Cleanup | none | [item](https://www.arcgis.com/home/item.html?id=630351c0db444fe7933a08eab40e573e) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/BFTARGETED/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | FUDS | Formerly Used Defense Sites | none | [item](https://www.arcgis.com/home/item.html?id=dbcdc13c51614d109102f1251fe9530b) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/FUD/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | HZWO | Hazardous Waste & Used Oil Facilities | none | [item](https://www.arcgis.com/home/item.html?id=8e9e6310622043bca68ffc2298959126) | [Utah DEQ DWMRC](https://services2.arcgis.com/NnxP4LZ3zX8wWmP9/arcgis/rest/services/data_GEO_HW/FeatureServer/0) (UGRC does not host it) | 🟢 found |
| Hazardous Materials & Contamination | ICBZ | Institutional Control Buffer Zones | none | [item](https://www.arcgis.com/home/item.html?id=d8ea2ca541724277b01726d98197da32) | [Utah DEQ Environmental Covenants](https://services2.arcgis.com/NnxP4LZ3zX8wWmP9/arcgis/rest/services/Utah_DEQ_Environmental_Covenants/FeatureServer/0) | ✅ Utah DEQ is the owner (swapped 2026-12-12 from the UGRC copy; same 126 polygons) |
| Hazardous Materials & Contamination | MMRP | Military Munitions Response Program | none | [item](https://www.arcgis.com/home/item.html?id=c77c53794aeb4c448e1307b31c581909) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/MMRP/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | NPRL | National Priorities List | none | [item](https://www.arcgis.com/home/item.html?id=f9c01f05050c40d7b86dade7dd877cf9) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/NPL/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | SFST | Superfunded Sites | none | [item](https://www.arcgis.com/home/item.html?id=929a2e7a8d5347b8b3248a450cc42e33) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/SITEREM/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | SWLN | Solid Waste Landfills | none | [item](https://www.arcgis.com/home/item.html?id=1ce0d598a0e440558c63535661dc2399) | [Utah DEQ DWMRC](https://services2.arcgis.com/NnxP4LZ3zX8wWmP9/arcgis/rest/services/Solid_Waste_Facilities_gdb/FeatureServer/0): all solid waste facilities, not only landfills | 🟡 check scope |
| Hazardous Materials & Contamination | TXRI | Toxic Release Inventory | none | [item](https://www.arcgis.com/home/item.html?id=132ac94ba71d4e9b9bcffa57b07feb54) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/TRI/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hazardous Materials & Contamination | VCUP | Voluntary Cleanup Program | none | [item](https://www.arcgis.com/home/item.html?id=e0316bc7899d4e4896e88fe3a46aafa8) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/VCP/FeatureServer/0) (UGRC) | ✅ original publisher |
| Hydrological | RIPA | Riparians | none | [item](https://www.arcgis.com/home/item.html?id=58dc87c8dcff457d899ce0943750f352) | [service](https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/riparians/FeatureServer/0) (WFRC) | 🟡 WFRC copy: find the original |
| Hydrological | WETL | Wetlands | none | [item](https://www.arcgis.com/home/item.html?id=4fc2862f90064eb898d5b70861ab7174) | [service](https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/simplified_wetlands/FeatureServer/0) (WFRC) | 🟡 WFRC copy: find the original |
| Open Space, Parks, and Recreation | LCPK | Local Parks | none | [item](https://www.arcgis.com/home/item.html?id=818536733987486b8082e4c5dec0a1dd) | [service](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/UtahParksLocal/FeatureServer/0) (UGRC) | ✅ original publisher |
| Open Space, Parks, and Recreation | LOWN | State and Federal Lands | OWNER<>'Private' | [item](https://www.arcgis.com/home/item.html?id=929fe39efa1d43ac8b151c2898ad3efe) | [SITLA Land_Ownership](https://gis.trustlands.utah.gov/mapping/rest/services/Land_Ownership/FeatureServer/0) (listed by UGRC as the statewide dataset) | 🟢 found |
| Open Space, Parks, and Recreation | PAPR | Public Access Properties (WMA) | none | [item](https://www.arcgis.com/home/item.html?id=56aadb826ef3442db805553caf8126c0) | - | ⏸️ deferred: using the 2023 copy in `data/raw/papr_2023.parquet` for now |
| Steep Slopes | STSL | Steep Slopes | none | [item](https://www.arcgis.com/home/item.html?id=d42f60e142dd4366a1c24aae4993f8e3) | [service](https://services1.arcgis.com/taguadKoI1XFwivx/arcgis/rest/services/wfrc_slopesover30_noholes_smallpiecesgone/FeatureServer/0) (WFRC) | 🟢 WFRC layer kept on purpose (terrain changes little) |

## Notes on the layers that need a source decision

### Agricultural and Farmland (AGFL): Water-Related Land Use
2023 used UGRC's Water-Related Land Use, filtered to `Landuse = 'Agricultural'` in Box Elder, Weber, Davis and Salt Lake counties. Two current candidates, compared on 2026-12-11:

| | A: UGRC (OpenSGID) | B: Utah DNR Water Resources |
|---|---|---|
| URL | [WaterRelatedLandUse/FeatureServer/0](https://services1.arcgis.com/99lidPhWCzftIe9K/arcgis/rest/services/WaterRelatedLandUse/FeatureServer/0) | [WaterRelatedLandUse_2025/FeatureServer/27](https://services.arcgis.com/ZzrwjTRez6FJiOq4/arcgis/rest/services/WaterRelatedLandUse_2025/FeatureServer/27) |
| Publisher | UGRC mirror; one unversioned service that is replaced each year | `dnrwres` (DNR Water Resources, the data owner); name carries the survey year |
| Data last edited | 2026-07-28 | 2026-06-25 (schema edited 2026-11-30, item modified 2026-12-03) |
| Features | 332,795 | 332,794 |
| Survey year of the 4 counties | 2025 (all rows) | 2025 (all rows) |
| Agricultural polygons, 4 counties | 24,745 (374,861 ac) | 24,711 (374,261 ac) |
| Difference | 34 more ag polygons, all Box Elder (14,281 vs 14,247) | adds a `Wet Flats` class (1,328 polygons) not in A, plus `Field_Check_Yr`, `Date_only`, `Text_Multiline`; A has `LUID` |
| Service description | still says '2021' (stale text; the data are 2025) | describes the WRLU data and its survey method |

**Decision (2026-12-11): use B.** `sources.yml` keeps A as a commented-out alternative. Both have the same attribute structure for what we use (`Landuse`, `County`, `Acres`, `SURV_YEAR`, ...). B is the original and is named for its year, so it is the better fit for a reproducible analysis. A was edited a month later than B, so the 34-polygon gap is worth checking with DNR Water Resources before we choose.

### Wetlands (WETL) and Riparian (RIPA)
2023 used UGRC's UT_Wetlands.shp (excluding `WETLAND_TY = 'Riverine'`, simplified at 100 ft) and UT_Riparian.shp, downloaded from https://gis.utah.gov/data/water/wetlands/. A REST version of the same data would let us fetch them directly.

### Floodplains (FLDP)
2023 used four FEMA county downloads (49003C_20211216, 49011C_20230202, 49035C_20230228, 49057C_20221002) with `FLD_ZONE` in AE, AH, AO, VE. FEMA's National Flood Hazard Layer service could replace them.

### Steep Slopes (STSL)
The WFRC layer is slopes over 30 percent (`wfrc_slopesover30_noholes_smallpiecesgone`). How it was made is not recorded anywhere in the 2023 repo, so we need either its author's method or a rebuild from a DEM.

### Community Focus Areas (CFAS, called Equity Focus Areas in 2023)
**Rebuilt for 2027, not downloaded** (decision 2026-12). `1_prepare.qmd` recomputes the areas from the ACS 2020-2024 5-year tables (C17002 and B03002, block groups) joined to the 2024 Census block groups: poverty above 20 percent or racial and ethnic minority above 40 percent, and density of at least 500 people per square mile applied to the whole block group. 7 counties including Morgan and Tooele; result 427 areas. The method was checked by reproducing the 2023 layer from the 2020 ACS (385 flagged by the rules, 372 published, 370 after the density cutoff). The 2023 WFRC layer (`Equity_Focus_Areas_2023`, 372 block groups; the private draft `EFA2023_Data` is identical) is still fetched, but only for that check. Open: whether WFRC publishes an official 2027 update.

### Layers in the 2023 geodatabase that are not part of the 34

The 2023 analysis geodatabase (`process.gdb`) also holds 16 layers that were tried but never shipped: PRNG, TURK, HARE, RGRS, HPAR, BGHR, RNPH,
GMQU, WTPT, WWDV, UDBH, WTJR (habitat) and LLWD, EWAS, UTRI, PSTF (hazardous materials). They are absent from the 2023 layer table
(`lyrs.json`, 34 layers) and from every 2023 result file, so they are not part of the 2027 analysis. Checked 2026-12-11.

## Other inputs (not part of the 34 layers)

| Input | Source | Used for | Status |
|---|---|---|---|
| RTP 2027 projects: 3 point and 3 line layers (transit, road, active transportation) | WFRC `RTP2027_PreferredScenario_062026` FeatureServer, layers 0 to 5 (private; publishing the data is approved) | The projects that are scored; project key `plan_id`; cost and the from/to places | ✅ owner's data; the June 2026 Preferred Scenario is still a draft |
| ACS 2020-2024 5-year tables C17002 and B03002 (block groups) | Census Bureau API (needs `CENSUS_API_KEY`) | Rebuilding the Community Focus Areas | ✅ |
| ACS 2016-2020 5-year tables C17002 and B03002 | Census Bureau API | Only to check that the 2023 Community Focus Areas can be reproduced | ✅ |
| Census block groups 2024 (Utah) | Census TIGERweb `tigerWMS_ACS2024`, layer 10, filtered to `STATE = '49'` on the server | Geometry for the Community Focus Areas | ✅ |
| County boundaries, all 29 Utah counties | UGRC `UtahCountyBoundaries` (TIGERweb State_County is the alternative) | Clipping the map layer tiles and the county outlines | ✅ |
| Public Access Properties 2023 copy | `data/raw/papr_2023.parquet` (from the 2023 analysis geodatabase) | Stand-in until a current service is found | ⏸️ deferred |

## Basemaps in the web map (not analysis data)

Fetched by the browser at run time; none needs a key. Check the usage and attribution terms with the project owners.

| Basemap | Source |
|---|---|
| Positron, Dark, Liberty | OpenFreeMap vector styles (OpenStreetMap data) |
| UGRC Lite, UGRC Dark, UGRC Topo | UGRC vector tile services (hillshade, Lite or Outdoors base, labels), stacked as in `ar-puuk/ugrc-styles` |
| UGRC Hybrid | Esri World Imagery under the UGRC `Vector_Overlay` (UGRC's own aerial tiles need an API key) |
| Esri Topo | Esri World Topographic Map raster tiles |

## Original-source review (2026-12-12)

Rule: every layer except Steep Slopes and Public Access Properties should come from its original publisher; keep the mirror as a commented backup. Checked against DEQ's, EPA's and the Army Corps' ArcGIS services.

**Done:** ICBZ now comes from Utah DEQ (`Utah_DEQ_Environmental_Covenants`, 126 polygons, same as the UGRC copy).

**Original found, not adopted yet (the data differ, so scores would change; decide first):**
- NPRL: EPA `FAC_Superfund_Site_Boundaries_EPA_Public` (services.arcgis.com/cJ9YHowT8TU7DUyn), 26 Utah site boundary polygons. UGRC has 26 points.
- FUDS: Army Corps `FUDS_Data` FeatureServer layer 4 (services7.arcgis.com/n1YM8pTrFmm7L4hs), 17 Utah property polygons, edited 2026-07. UGRC has 61 points, so the meaning of the layer would change.
- MMRP: Corps layer 3 "FUDS Munitions Response Site" is a candidate. The UGRC mirror is the DEQ list; not compared.

**No better original found (keep the UGRC mirror, note the owner):**
- BFWT, BFNT, VCUP: owner is Utah DEQ Division of Environmental Response and Remediation; no DEQ-hosted copy exists.
- SFST (CERCLIS list): no DEQ service. EPA `FAC_Superfund_Site_Feature_Locations_EPA_Public` has 375 Utah features, a different list.
- TXRI: DEQ's `TRI` service has only 2 features (UGRC 461). EPA TRI is the federal original; endpoint not located.
- UHDS: owner is probably the Utah State Historic Preservation Office; no download found, only its interactive map.
- LCPK: UGRC compiles it from local governments; no single owner.

The `AGENTS.md` rule "Prefer UGRC when it publishes a layer" conflicts with this; change it once decided.

