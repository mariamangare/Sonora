# Sonora — Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity & PII Isolation**: A `/users/{userId}` document may only be read by its owner (`request.auth.uid == userId`) or a verified admin.
2. **No Self-Assigned Admin or Paid Plan**: A user creating or updating their own `/users/{userId}` profile cannot set `role` to `'admin'` or elevate `subscriptionStatus` to `'active'` without an admin approval.
3. **Immutable Ownership & Timestamps**: `uid` / `ownerUid` / `userId` and `createdAt` cannot change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
4. **Payment Request Integrity**: Users can only create `/paymentRequests/{requestId}` with `userId == request.auth.uid`, `status == 'pending'`, and referencing an existing `planId` in `/subscriptionPlans`.
5. **Payment Request Terminal Lock**: Once a payment request reaches `'approved'` or `'rejected'`, only an admin can modify it.
6. **Admin-Only Configuration**: `/subscriptionPlans`, `/paymentNetworks`, `/appConfig`, and `/admins` can only be written by verified admins (`mariamangare835@gmail.com` with `email_verified == true` or existence in `/admins/{uid}`).
7. **Strict Validation Blueprints**: Every write passes `isValid[Entity](incoming())` checking exact key sets (`hasAll`/`hasOnly`), data types, regex IDs, and max sizes.
8. **Secure List Queries**: Private collections (`/users`, `/paymentRequests`, `/admins`) enforce `resource.data` ownership or admin check in `allow list`.

## 2. Dirty Dozen Attack Payloads

1. **Admin Role Escalation on Profile Create**: `{ "uid": "user1", "role": "admin", "subscriptionStatus": "active" }` -> `PERMISSION_DENIED`
2. **Shadow Field Injection on Profile Update**: `{ "displayName": "Hacker", "isVerified": true }` -> `PERMISSION_DENIED`
3. **Email Spoof Admin Attempt**: Authenticated with `mariamangare835@gmail.com` and `email_verified: false` attempting write to `/appConfig/payments` -> `PERMISSION_DENIED`
4. **Cross-User Payment Request Read**: User B reading User A's `/paymentRequests/req1` -> `PERMISSION_DENIED`
5. **Self-Approving Payment Request**: User A creating `/paymentRequests/req2` with `{ "status": "approved" }` -> `PERMISSION_DENIED`
6. **Modifying Approved Payment Request**: User A updating `/paymentRequests/req1` after `status == 'approved'` -> `PERMISSION_DENIED`
7. **Unverified User Modifying Price Plan**: Regular user updating `/subscriptionPlans/individual` price to `0` -> `PERMISSION_DENIED`
8. **Hijacking Mobile Money Number**: Regular user updating `/paymentNetworks/orange-money` `accountNumber` -> `PERMISSION_DENIED`
9. **ID Poisoning Attack**: Document ID containing 200 characters or invalid symbols (`../../evil`) -> `PERMISSION_DENIED`
10. **Forged Timestamp Attack**: Creating track with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`
11. **Orphaned Payment Request**: Creating payment request referencing non-existent `planId: "fake_plan_999"` -> `PERMISSION_DENIED`
12. **Blanket Query Scraping**: Non-admin issuing unfiltered `list` on `/paymentRequests` -> `PERMISSION_DENIED`
