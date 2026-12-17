# Niti-Carbon build round 1 — CHANGELOG

This delivery builds a single-file `index.html` from the supplied `original.html`; the original large HTML file is copied unchanged into the project folder and is not retyped. The build script uses exact, counted patches and stops before writing output when a required match is missing or ambiguous.

| Prompt item | Implementation |
|---|---|
| 1. Start questions | `fragments/start-questions.html`, `fragments/engine-override.js`; choices are sourced from `data/tracks.json`, persisted in the existing `nitiProject` localStorage key. Compliance notice is shown and site conditions hidden for the compliance track. |
| 2. Ask only what is needed | `fragments/engine-override.js`; uses `RULES`, `FACTS`, and the selection to hide inactive screening fields while retaining their values. Fact labels/help/options come from `data/facts.json`. |
| 3. Screening from engine | `engine/factgap.js` embedded unchanged; `runScreen()` override renders engine statuses, rationale, needs, UNVERIFIED source badges, open-question controls, and collapsed NOT_TRIGGERED / NOT_RUN sections. |
| 4. Dashboard honesty | `fragments/engine-override.js`; static screening flag default is replaced at runtime, status counts are computed from `window.screenRows`, immediate attention lists only TRIGGERED / UNRESOLVED, and the dashboard shows basic-details and screening-question progress. |
| 5. Coverage | `fragments/coverage.html` plus `renderCoverage()`; rows are sourced from `TRACKS.coverage`. |
| 6. One name, one version | `APP_VERSION = '0.3.0'`; sidebar and CSV/JSON metadata use the same version. Subtitle changed to the requested wording. |
| 7. Assistant honesty | Claude sample/download hosting calls are removed; assistant label/limitation copy is patched. The existing local basic-helper behavior is retained. |
| 8. Map without outside code | `india_states_inline.js` embedded; map loader uses `INDIA_STATES_GEOJSON`, external dynamic import is removed, fallback is explicit, state dropdown remains, and OpenStreetMap credit is linked. Lakshadweep extent feature receives a dashed class and explanatory title. |
| 9. Case-study labels | Case-study navigation is renamed; matching references are tagged NOT VERIFIED; three excerpt-adjacent badges are added; NDAIAPA receives a verification note. No new legal source is added. |
| 10. Font and width | `fragments/patch.css`; max width 1180px, paragraph width 72ch, controls and nav use the UI font. |

## Assumptions and limitations

- The supplied `tracks.json`, `facts.json`, `coastal_site_laws.json`, `factgap.js`, and inline India map data are included in this project under `data/` and `engine/` so the builder is reproducible. `gold_set.json`, `engine/factgap.py`, and the starter ZIP were not supplied and were not recreated.
- `tests/test_build.py` is a new text/build regression suite. It does not replace the user's missing `tests/check_packs.py`, `tests/run_gold.py`, or `tests/run_gold.js`.
- The case-study tag insertion is a text-level patch, not legal verification. Existing excerpts remain explicitly not machine-checked.
- The app uses the provided pack and its existing draft/unverified language. No source is upgraded to verified.
- The map data file supplied by the user describes itself as simplified OpenStreetMap-derived boundaries. The build retains its data attribution and does not assert cadastral or survey accuracy.
- The original page's map renderer is retained with minimal class/title additions for the `extent_only` feature. Browser rendering, keyboard interaction, and the 3-second fallback still require a browser test.
- Browser-only acceptance tests (fresh-storage dashboard state, detailed rule outcomes, live dropdown updates, compliance behavior, map fallback behavior) were not run in this environment.
