# Security Specification: UniPlace Hub

## 1. Data Invariants
1. **Identity & Roles**: Users cannot modify their own roles. Only MASTER_ADMIN or an INSTITUTION_ADMIN can change roles (or an initialization system). PII (email, name) can only be read by authorized personnel (Faculty, Placement, Admins) and the owner.
2. **Academic Integrity**: Students are strictly forbidden from writing or modifying their own `students/{studentId}` records (SRS scores, cards, skills). Only `FACULTY` or Admins from the same institution can modify this data.
3. **Application Autonomy**: A student can only apply for themselves (`studentId == request.auth.uid`). When applying, the student's `srsScore` MUST meet the job's `minSrs` requirement.
4. **Drive Curation Check**: Placement operations (`jobs`) are restricted to `PLACEMENT`, `MASTER_ADMIN` or `INSTITUTION_ADMIN`. 
5. **Timestamp Integrity**: All `createdAt` or `appliedAt` fields must match `request.time`.

## 2. The "Dirty Dozen" Payloads
1. **Self-Escalation Attack**: A `STUDENT` attempts to update their `users/{userId}` document to set `role: "MASTER_ADMIN"`.
2. **Impersonated Application**: A student creates an application in `jobs/{jobId}/applications/{appId}` where `studentId` belongs to a higher-scoring student.
3. **Score Forgery**: A `STUDENT` attempts a write to `students/{studentId}` to increase their `srsScore`.
4. **Drive Sabotage**: A `STUDENT` tries to delete or modify `jobs/{jobId}`.
5. **Unauthorized Pipeline Move**: A `STUDENT` tries to update `status` in their own `Application` to "Offered".
6. **Cross-Tenant Overreach**: An `INSTITUTION_ADMIN` of "Inst_A" attempts to delete a `user` or `student` from "Inst_B".
7. **Array Bombing**: An attacker fills `skills` array with 5,000 items to exhaust capacity.
8. **Chronal Spoofing**: Setting `appliedAt` to a future or past date to circumvent deadlines.
9. **Creation Shadow-Props**: Adding hidden fields during account creation (e.g., `isBanned` setting).
10. **Type Poisoning**: Changing `srsScore` to a string literal like "100" to break queries.
11. **Unverified Email Loophole**: Applying to jobs without an email-verified status.
12. **PII Collection Scraping**: A student attempts to execute a blanket `list` operation on `users/` to scrape emails.

## 3. Test Runner Definition
* (See `firestore.rules.test.ts` for full implementation validating these 12 scenarios)
