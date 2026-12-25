# Engine 4 — Testing & Validation
**Project:** Pet Rescue and Animal Welfare Platform  
**Student:** Pragathi A  
**USN:** 01FE24BCA102  
**Division / Team:** B / 08

This repository contains the individual Engine 4 contribution, separated by Gate 0 through Gate 4. Each gate has its own report and README.

## Repository structure
- `Gate_0/` — theme/problem approval and initial validation responsibility.
- `Gate_1/` — requirements-to-test mapping and acceptance criteria.
- `Gate_2/` — validation architecture, boundaries and planned evidence.
- `Gate_3/` — supplied Engine 4 test scripts and recorded Gate 3 results.
- `Gate_4/` — final regression plan, pending closure items and evidence checklist.

## Important distinction between gates
Gate 0, Gate 1 and Gate 2 are planning/design stages; they do not claim executable test results. Gate 3 contains the 16 test scripts found in the supplied project source archive and the recorded test evidence. Gate 4 describes the final validation work still required. Do not report pending checks as passed.

## Test status carried forward from the supplied reports
- Functional tests TC-01 to TC-13: 12 PASS, TC-03 FAIL (BUG-05: reporter remains Inactive).
- TC-14: NOT RUN; the supplied Gate 3 report did not find an `/api/education` route.
- BND-10: NOT RUN.
- BYP-01 to BYP-09: 9/9 refused in the recorded Gate 3 evidence.
- Eight KPI values are Gate 3 baseline measurements, not new Gate 4 measurements.
- Gate 4 is not closed until BUG-05 is fixed and retested, TC-14 receives a documented scope decision, BND-10 is executed, regression and KPI reruns are recorded, six role walkthroughs are captured, and required approvals are obtained.

## Running the test scripts
The scripts in `Gate_3/backend/` were copied from the supplied project archive without changing their test logic. They are not a standalone application. Several scripts expect the complete project's backend files and run against `http://localhost:5000`.

1. Extract the complete Pet Rescue project separately.
2. Open its `backend` directory and install dependencies with `npm install`.
3. Configure `.env` using local test credentials and a dedicated test MongoDB database. Never commit `.env` or real credentials.
4. Start MongoDB and the backend according to the main project's setup.
5. Copy the required test script from `Gate_3/backend/` into the complete project's `backend/` directory. This preserves the relative import paths used by some scripts.
6. Run one script at a time, for example:
   ```bash
   node test-adoption-module.js
   node test-auth-separation.js
   node test-receipt-and-ledger.mjs
   ```
7. Save dated console output, API request/response evidence and environment details under the appropriate gate's `evidence/` folder. Only update a status after observing the result.

**Safety:** Some scripts create, update or delete database records and some expect particular seed data or credentials. Use a disposable development/test database only, never production data.

## GitHub upload
From inside this extracted repository folder:
```bash
git init
git add .
git commit -m "Add Engine 4 gate-wise testing and validation"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```
Replace the remote URL with your actual GitHub repository URL. If you already have a Git repository, do not run `git init` again; copy these folders into the existing repository and commit them there.

## Scope
This is an Engine 4 contribution package. It includes Engine 4 gate documents and test scripts only; it does not duplicate the full application or claim ownership of code belonging to Engines 1–3.
