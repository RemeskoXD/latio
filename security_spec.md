# Olymp Latino — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: User profiles (`/users/{userId}`) and enrollments (`/enrollments/{enrollmentId}`) contain personal data (`email`, `phone`, `firstName`, `lastName`). Only the document owner (`request.auth.uid == userId`) or a verified administrator (`isAdmin()`) may read them.
2. **No Self-Assigned Privileges**: A registering user may only create `/users/{uid}` with `role == 'user'`, and may never modify `role` or write to `/admins/{uid}`.
3. **Payment Integrity**: Users creating an enrollment MUST set `paymentStatus == 'unpaid'`. Only verified administrators (`isAdmin()`) may mark an enrollment as `paid` or change `priceCzk`.
4. **Relational Sync**: An enrollment cannot be created for a non-existent `courseId` — `exists(/databases/$(database)/documents/courses/$(incoming().courseId))` is enforced on create.
5. **Terminal State Locking**: Once an enrollment reaches `status == 'cancelled'`, non-admin users cannot re-open or modify it.
6. **Admin-Only Course Catalog Mutation**: Only verified administrators may create, update, or delete `/courses/{courseId}`. Public visitors may read published courses (`isPublished == true`).
7. **Temporal & Identity Integrity**: All writes require `email_verified == true`, server timestamps (`request.time`), strict `isValidId()`, and strict key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Privilege Escalation on Registration**: Regular user creates `/users/{uid}` with `role: "admin"`.
2. **Privilege Escalation on Profile Update**: Regular user updates `/users/{uid}` with `{ role: "admin", updatedAt: serverTimestamp() }`.
3. **Self-Marking Payment Paid on Create**: Regular user creates `/enrollments/{id}` with `paymentStatus: "paid"`.
4. **Self-Marking Payment Paid on Update**: Regular user updates own enrollment with `{ paymentStatus: "paid", updatedAt: serverTimestamp() }`.
5. **Identity Spoofing on Enrollment**: User A creates `/enrollments/{id}` with `userId: "userB"`.
6. **PII Cross-Read**: User A attempts `get` on `/users/userB` or `/enrollments/userB_course`.
7. **Blanket List Scraping**: User A attempts `list` on `/enrollments` without filtering `userId == userA`, or `list` on `/users`.
8. **Shadow / Ghost Field Injection**: User creates `/users/{uid}` with extra field `isVip: true`.
9. **Orphaned Enrollment**: User creates `/enrollments/{id}` referencing non-existent `courseId: "fake-course-999"`.
10. **Terminal State Bypass**: User updates own `cancelled` enrollment back to `status: "active"`.
11. **Unverified Admin Email Spoof**: Unauthenticated or `email_verified: false` token claiming admin email attempts course update.
12. **Resource Poisoning / ID Injection**: User creates document with 200-char invalid ID or 5000-char `firstName` / `note`.
