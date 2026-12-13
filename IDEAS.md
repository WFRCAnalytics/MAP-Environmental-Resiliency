# IDEAS.md

Researched but **not built** ideas, kept so they can be picked up later. Nothing here changes the analysis until the owners decide.
Last revised 2026-12-12.

## 1. Distance decay (instead of the sharp search distance)

**What.** Today a layer counts 1 if its nearest feature is strictly inside the search distance and 0 otherwise (a step). Decay gives a weight
between 0 and 1 that falls with distance. The category score then uses the sum of weights, capped at the max-out, instead of a count of hits.
The rest (percent of highest, bins) is unchanged.

| Function | Weight at distance d | Behavior |
|---|---|---|
| Step (today) | 1 if d < R, else 0 | Cliff at R |
| Linear | 1 - d/R | Simplest; 0 at R |
| Gaussian | exp(-d^2 / 2 sigma^2) | Flat near the project, then drops |
| Exponential | 0.5^(d/h) | Fast early drop, long tail, never 0 |
| Inverse power | d^-beta | Very steep near 0; needs a floor |

**Why consider it.** Removes cliff effects (5.2 % of pieces change by 5 points or more of the maximum when the step goes from 100 to 150 ft),
breaks ties (step at 100 ft gives 49 distinct piece scores; linear to 1,320 ft gives about 3,600), and 10 % of pieces score exactly 0 today.

**Measured on the 2027 data** (28,943 pieces, 1,425 projects; project metric = mean piece score; compared with the default step at 100 ft;
ad-hoc script, not in the repo):

| Scoring | Top-25 shared with default | Spearman (projects) | Mean piece score |
|---|---|---|---|
| Step 100 ft (default) | 25 | 1.00 | 0.100 |
| Step 500 ft | 6 | 0.80 | 0.147 |
| Step 1,320 ft | 3 | 0.57 | 0.226 |
| Step 5,280 ft | 0 | 0.22 | 0.464 |
| Linear to 500 ft | 13 | 0.94 | 0.118 |
| Linear to 1,320 ft | 7 | 0.80 | 0.162 |
| Linear to 5,280 ft | 0 | 0.44 | 0.314 |
| Exponential, half-weight 100 ft | 18 | 0.97 | 0.102 |
| Exponential, half-weight 500 ft | 7 | 0.82 | 0.164 |
| Gaussian sigma 300 ft | 9 | 0.89 | 0.133 |
| Gaussian sigma 1,000 ft | 4 | 0.63 | 0.217 |

Gentle decay (exponential, 100 ft half-weight) is the safest change; wide decay changes the top 25 almost entirely.

**Literature.** Comparisons of decay forms agree that the function and radius matter a lot and disagree on a best one:
[six decay forms in 2SFCA](https://ica-abs.copernicus.org/articles/1/41/2019/),
[Ostha et al. 2016](https://cris.unibo.it/retrieve/e1dcb32e-26b7-7715-e053-1705fe0a6cc9/Osth%20et%20al.EJTIR-2016.pdf),
[power vs exponential (Chen)](https://arxiv.org/pdf/1503.02915),
[Accessibility Toolbox](https://typeset.io/pdf/accessibility-toolbox-for-r-and-arcgis-9yrtj2v979.pdf),
[Gaussian 2SFCA](https://www.geog.leeds.ac.uk/groups/geocomp/2017/papers/14.pdf).
Most MPOs that score equity use plain proximity buffers, so the step is normal practice. No source compared decay against buffers for an
RTP environmental screen (partial excerpts only).

**What it would take.** No pipeline change (distances to one mile are already stored). `web/src/lib/scoring.ts` and the preview SQL in
`3_export.qmd` get a weight function; the search-distance control becomes "reach"; "Why this score", the report, the segment table, the layer
"separates projects" meter and the 2023 comparison need new wording. Cost: explainability ("within 100 ft of 3 layers" becomes "weighted
exposure 2.4"). Per-layer shapes (physical overlap vs exposure) are possible later; not recommended at first.

**Options.** (1) keep the step; (2) add decay as a switchable mode, step stays default (recommended: keeps 2023 parity, insights drawer could
show how far the top 25 moves); (3) make decay the default (changes every published number).

**Open questions.** Replace or sit beside the step? One reach for all or per category? Is the explainability cost acceptable for RTP readers?

## 2. Original sources for each layer (review of 2026-12-12)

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

## 3. Future layers

No other layer research is recorded yet.
