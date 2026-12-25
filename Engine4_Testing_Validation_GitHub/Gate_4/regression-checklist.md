# Gate 4 — Engine 4 final regression checklist

1. Record release commit/hash, execution date, Node version, test database and environment.
2. Fix BUG-05 and retain evidence before and after the correction.
3. Rerun TC-01 to TC-13 against the final release candidate.
4. Resolve TC-14 by either implementing and testing the API if required, or recording the approved scope decision if it is not required.
5. Execute BND-10 using a valid extreme-low matchmaker input and record the actual clamp output.
6. Rerun BYP-01 to BYP-09 and preserve raw request/response logs.
7. Repeat all eight KPI measurements on the final release build; record the environment and measured values.
8. Capture end-to-end walkthroughs for General User, Rescue Volunteer, Veterinarian, Adopter, Donor and Admin.
9. Verify visible error, empty and unauthorized states.
10. Obtain signed gate assessment and mentor approval.

A test may be marked PASS only when the final release build was actually tested and its evidence is attached.
