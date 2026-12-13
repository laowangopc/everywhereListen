# Firestore Security Specification — 故事随身听

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/users/{userId}`, `/users/{userId}/aiMessages/{messageId}`, and `/users/{userId}/listeningLogs/{dateKey}` must have `ownerId == request.auth.uid` and `userId == request.auth.uid`.
2. **Master Gate Parent Existence**: Subcollection records (`aiMessages` and `listeningLogs`) cannot be created or modified unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **No PII Exposure / No Blanket Reads**: No collection allows blanket `isSignedIn()` reads. `/users` denies `list` completely. Subcollection `list` queries enforce `resource.data.ownerId == request.auth.uid`.
4. **Verified Identity**: All write operations require `request.auth.token.email_verified == true`.
5. **Strict Temporal & Immutable Integrity**: `createdAt` must equal `request.time` on creation and cannot be modified on update. `updatedAt` must equal `request.time` on every write. `ownerId` and `dateKey` are immutable.
6. **Bounded Strings & Arrays**: Every string enforces explicit `.size()` bounds matching `firebase-blueprint.json`. Arrays (`favoriteStoryIds <= 20`, `cachedEpisodeKeys <= 50`) are strictly capped and type-checked.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uid_alice` with `auth == null`.
2. **Cross-User Read**: `GET /users/uid_alice` authenticated as `uid_bob`.
3. **Users Collection Enumeration**: `LIST /users` authenticated as `uid_alice`.
4. **Identity Spoofing on Create**: `CREATE /users/uid_alice` as `uid_alice` with `{ ownerId: "uid_bob", ... }`.
5. **Unverified Email Write**: `CREATE /users/uid_alice` with `auth.token.email_verified == false`.
6. **Shadow Ghost Field Injection**: `UPDATE /users/uid_alice` including unexpected `{ isAdmin: true }`.
7. **Oversized String / Resource Poisoning**: `CREATE /users/uid_alice/aiMessages/msg1` with `question` length 500 (> 200).
8. **Poisoned Document ID**: `CREATE /users/uid_alice/aiMessages/bad$id!with*symbols` failing `^[a-zA-Z0-9_\-]+$`.
9. **Client-Forged Timestamp**: `CREATE /users/uid_alice` with `createdAt` set to a past client timestamp instead of `request.time`.
10. **Immutable Field Tampering**: `UPDATE /users/uid_alice` attempting to alter `createdAt` or `ownerId`.
11. **Orphaned Subcollection Write**: `CREATE /users/uid_alice/aiMessages/msg1` when parent `/users/uid_alice` does not exist.
12. **Array Overflow / Value Poisoning**: `UPDATE /users/uid_alice` with `favoriteStoryIds` containing 25 items (> 20) or `dailyLimit: 999` (> 90).
