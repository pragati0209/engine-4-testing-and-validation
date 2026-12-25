# Gate 1 — Engine 4 test plan

| Area | Positive verification | Negative / boundary verification |
|---|---|---|
| Registration/login | Valid credentials authenticate | Invalid credentials and duplicate account rejected |
| Rescue report | Complete report is saved | Missing required fields rejected |
| Pet search | Results match selected filters | Empty/invalid filter handled safely |
| Matching/ranking | Score follows defined preferences | Score bounds checked when finalized |
| Medical update | Authorized veterinarian saves linked record | Unauthorized role rejected |
| Donation ledger | Valid completed donation is recorded | Zero/negative amount rejected |
| Reports/admin access | Authorized report reflects stored data | Unauthorized admin access rejected |

At execution time, add the actual input, expected output, observed output, status and evidence reference. Do not pre-fill a PASS result.
