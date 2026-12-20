# Security Specification — Shubh's World

## 1. Data Invariants
1. **Owner isolation**: `/users/{userId}`, `/users/{userId}/dailyLogs/{dateKey}`, `/users/{userId}/personalHabits/{habitId}`, and `/users/{userId}/todos/{todoId}` can only be read or written by the authenticated user whose `uid === userId` and `email_verified === true`.
2. **Public non-PII separation**: No emails, addresses, or phone numbers are ever written to `/habitEntries`.
3. **Bounded arrays & string sizes**: All string fields have strict `.size()` limits matching `firebase-blueprint.json`. `checkInDates` arrays are bounded to `<= 366` items (one year of check-ins per doc).
4. **Strict keys & timestamps**: All `create` operations enforce `hasAll` + `hasOnly` and `updatedAt == request.time`. All `update` operations enforce `affectedKeys().hasOnly(...)` and preserve immutable fields (`ownerId`, `dateKey`, `challengeId`).
5. **Challenge scope**: `/habitEntries` only permits `challengeId == 'daily-focus'`.
6. **Admin override**: Bootstrapped admin (`shubhpanwar477@gmail.com` with `email_verified == true`) may delete inappropriate habit board entries.
7. **Schedule publishing**: `/schedules/weekly` is publicly readable (`get`) and writable only by verified admin `shubhpanwar477@gmail.com`, enforcing a 7-slot `slots` array and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Malicious Payloads
1. Unauthenticated write to `/users/victim/dailyLogs/2026-12-20` -> `PERMISSION_DENIED`
2. Cross-user read of `/users/otherUser/dailyLogs/2026-12-20` -> `PERMISSION_DENIED`
3. Shadow field injection (`{ ..., isAdmin: true }`) on `/users/me` -> `PERMISSION_DENIED`
4. Spoofed `ownerId` (`ownerId: "victim"`) on `/habitEntries/entry1` -> `PERMISSION_DENIED`
5. Spoofed email without `email_verified: true` attempting admin delete -> `PERMISSION_DENIED`
6. Deprecated `challengeId: "five-am"` on `/habitEntries/entry1` -> `PERMISSION_DENIED`
7. Deprecated collection write to `/teams/atlas` or `/worldMap/IND` -> `PERMISSION_DENIED`
8. Deprecated collection write to `/songSuggestions/song1` -> `PERMISSION_DENIED`
9. Oversized `takeaway` (5000 chars) on `/users/me/dailyLogs/2026-12-20` -> `PERMISSION_DENIED`
10. Invalid `dateKey` (`"not-a-date"`) on `/users/me/dailyLogs/not-a-date` -> `PERMISSION_DENIED`
11. Unbounded `checkInDates` array (400 elements) on `/habitEntries/entry1` -> `PERMISSION_DENIED`
12. Fake client timestamp (`updatedAt` != `request.time`) on `/habitEntries/entry1` -> `PERMISSION_DENIED`
