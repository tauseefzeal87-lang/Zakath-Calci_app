# Security Specification — Zakath Calculator Feedback

## Data Invariants
1. Every document in `/feedback/{feedbackId}` must have a valid ID (`^[a-zA-Z0-9_\-]+$`, length `<= 128`).
2. Every document in `/feedback/{feedbackId}` must contain strictly the required keys `['rating', 'comment', 'language', 'createdAt']` and optional `'name'` (no extra/shadow keys allowed).
3. `rating` must be an integer between `1` and `5` inclusive.
4. `comment` must be a string with length `0` to `1000`.
5. `name`, when present, must be a string with length `0` to `80`.
6. `language` must be one of the 10 supported app language codes (`en`, `hi`, `ur`, `bn`, `te`, `mr`, `ta`, `gu`, `kn`, `ml`).
7. `createdAt` must equal `request.time` (server timestamp; client-supplied timestamps are rejected).
8. Feedback is strictly append-only: `update` and `delete` are denied for all clients.
9. No PII (email, phone, address, account UID) is stored in `/feedback`.
10. List queries are strictly bounded to `request.query.limit <= 25` to prevent unbounded collection scans.

## Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection**: `{ rating: 5, comment: "Nice", language: "en", createdAt: serverTimestamp(), isAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` check).
2. **Rating Out of Range (High)**: `{ rating: 6, comment: "Great", language: "en", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
3. **Rating Out of Range (Low)**: `{ rating: 0, comment: "Bad", language: "en", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
4. **Float Rating Type Poisoning**: `{ rating: 4.5, comment: "Good", language: "en", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED` (`is int`).
5. **String Rating Type Poisoning**: `{ rating: "5", comment: "Good", language: "en", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
6. **Oversized Comment (1001 chars)**: `{ rating: 4, comment: "a".repeat(1001), language: "en", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
7. **Oversized Name (81 chars)**: `{ rating: 4, comment: "Ok", name: "n".repeat(81), language: "en", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
8. **Invalid Language Code**: `{ rating: 5, comment: "Great", language: "zz", createdAt: serverTimestamp() }` -> `PERMISSION_DENIED`.
9. **Spoofed Client Timestamp**: `{ rating: 5, comment: "Great", language: "en", createdAt: new Date("2020-01-01") }` -> `PERMISSION_DENIED` (`== request.time`).
10. **Invalid Document ID Poisoning**: Creating `/feedback/bad$id!` or a 200-char ID -> `PERMISSION_DENIED` (`isValidId`).
11. **Unauthorized Update Attempt**: Updating an existing feedback document's `rating` or `comment` -> `PERMISSION_DENIED` (`allow update: if false`).
12. **Unauthorized Delete or Unbounded List**: Deleting a feedback document or listing with `limit(100)` / no limit -> `PERMISSION_DENIED`.
