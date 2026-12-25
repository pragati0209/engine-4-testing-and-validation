# Engine 4 backend test scripts

These 16 scripts were extracted from the supplied `miniproject` source ZIP without changing their contents. They expect the complete project's backend files and dependencies.

## Important
The scripts are stored here for version control and individual Engine 4 ownership. Because some scripts use relative imports such as `./routes/...` and `./models/...`, copy the selected script into the full project's `backend/` directory before running it. Do not run them from this folder unless you have adjusted the relative imports deliberately.

## Prerequisites
1. Extract the complete project separately.
2. In the full project's `backend/` folder, run `npm install`.
3. Configure a dedicated test `.env` and test MongoDB database.
4. Start MongoDB and the backend at the expected local API address (`http://localhost:5000`) where required.
5. Run one script at a time from the full project's `backend/` directory.

Examples:
```bash
node test-adoption-module.js
node test-animal-module.js
node test-auth-separation.js
node test-receipt-and-ledger.mjs
```

## Safety
Some scripts create, update or delete test records; some depend on seed data or test credentials. Use only a disposable test database. Never use production data or commit `.env`, passwords, JWT secrets, payment secrets or private keys.
