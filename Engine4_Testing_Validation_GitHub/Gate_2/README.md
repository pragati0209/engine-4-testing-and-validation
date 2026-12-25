# Gate 2 — Engine Design & Data / Validation Architecture
**Engine 4:** Testing & Validation

## Purpose
Gate 2 defines how validation will be implemented across the integrated platform. Engine 4 focuses on server-side payload validation, upload checks, payment/ledger verification and multi-role end-to-end verification.

## Validation design
- Required fields, allowed enum values and positive amount checks.
- Receipt upload formats JPG/JPEG/PNG/WEBP and maximum size 5 MB.
- Payment state and ledger balance: only completed donations count; verified expenses reduce balance.
- JWT-protected routes and role-based permissions.
- Duplicate-pending and adopted/archived animal restrictions.
- Cow care routed through Gaushala/Shelter workflow.
- Expense dates validated against Asia/Kolkata (IST).
- UI, API, business rules and database behaviour checked across roles.

## Engine dependencies
- Engine 1 supplies Mongoose models and database constraints.
- Engine 2 supplies business rules and scoring routes.
- Engine 3 supplies role-based screens and REST API requests.
- Engine 4 verifies the integrated behaviour and evidence.

## Evidence
- `Gate_2_Engine_4_Report.docx`
- `validation-design.md`

## Code status
Gate 2 is a design gate. Executable checks and recorded outcomes are placed under Gate 3 and final regression is tracked under Gate 4.
