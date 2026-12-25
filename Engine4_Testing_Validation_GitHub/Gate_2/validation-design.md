# Gate 2 — Validation design and evidence plan

| Validation area | Designed check | Planned evidence |
|---|---|---|
| Payload validation | Required fields, enum values and minimum positive amounts | Valid/invalid API request and response |
| Receipt uploads | JPG/JPEG/PNG/WEBP, maximum 5 MB | Accepted file and rejected type/oversize response |
| Payment/ledger | Completed donations only; verified expenses reduce balance | Ledger before/after values and payment status |
| Authentication/RBAC | JWT and role permissions | Authorized and unauthorized route results |
| Adoption | Duplicate pending and adopted/archived restrictions | Application state and refusal response |
| Species welfare | Cow care follows shelter/Gaushala workflow | API/UI state evidence |
| Date validation | Expense date must not be in the future in IST | Boundary request and response |
| Integration | UI/API/rules/database agree across roles | Six-role walkthrough evidence |

Gate 2 defines the validation design. It does not claim the planned evidence has already been collected.
