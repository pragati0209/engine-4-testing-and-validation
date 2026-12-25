# Gate 3 — Engine Readiness, Build & Integration
**Engine 4:** Testing & Validation

## Purpose
Gate 3 contains the Engine 4 test scripts found in the supplied Pet Rescue project ZIP and the test evidence/status recorded in the supplied Gate 3 report.

## Code included
The `backend/` folder contains the 16 original JavaScript/MJS test scripts. Their test logic has been copied from the supplied project archive; they are not a standalone backend and they rely on the complete project's routes, models, configuration and database.

See `backend/README.md` for safe setup and execution instructions.

## Recorded Gate 3 status
- TC-01 and TC-02: PASS.
- TC-03 / BUG-05: FAIL — reporter remains Inactive after rescue submission.
- TC-04 to TC-13: PASS as recorded in the supplied report.
- TC-14: NOT RUN — no `/api/education` route was found in the supplied project.
- BND-10: NOT RUN.
- BYP-01 to BYP-09: 9/9 refused (PASS) in the recorded evidence.
- Eight KPI measurements are Gate 3 baseline figures only.

These are carried-forward results from the supplied Gate 3 dossier, not fresh executions performed while preparing this repository.

## Evidence
- `Gate_3_Engine_4_Report.docx`
- `test-results.csv`
- `evidence/README.md`
