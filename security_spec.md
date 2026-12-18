# Security Specification — Arcade Cloud Progress, Leaderboard & Grand Chess

## 1. Data Invariants

1. **Zero PII Storage**: `chess_matches`, `multiplayer_rooms`, `user_progress`, and `leaderboard_entries` store only Firebase Auth UIDs and display labels (`whiteName`, `blackName`, `hostName`, `guestName`, `displayName`, `playerName`). Emails, phones, and addresses are never stored.
2. **Authenticated Auth Required for Writes**: Every `create`, `update`, and `delete` requires `request.auth != null` (supporting both Google and Email/Password providers), with strict ownership bound directly to `request.auth.uid`.
3. **Owner-Only Cloud Saves (`user_progress/{userId}`)**: Only `userId == request.auth.uid` may read, create, update, or delete their progress document. Collection `list` queries are completely denied. All 24 game keys and their integer/string bounds are strictly validated.
4. **Deterministic Anti-Spam Leaderboard Keys (`leaderboard_entries/{entryId}`)**: Every entry must use `entryId == gameId + '__' + request.auth.uid`, guaranteeing at most one entry per player per game. Only `uid == request.auth.uid` may create, update, or delete their entry, and `gameId`, `uid`, `entryId`, and `createdAt` are immutable after creation.
5. **Scoped Leaderboard Queries**: `list` on `leaderboard_entries` explicitly checks `isSignedIn() && resource.data.gameId in [...]`.
6. **Chess Match Lifecycle**: Host seat integrity on `create`, waiting-to-active join action, turn-authoritative move transitions, terminal state lock on `status == 'finished'`, and `request.time` server timestamp enforcement.
7. **Multiplayer Rooms (`multiplayer_rooms/{roomId}`)**: Strict schema validation, host-bound `create`, non-self `join` (`guestUid == request.auth.uid != hostUid`), turn-authoritative `four-line` drops, single-submission-per-participant `score_duel` runs, immutable identifiers, terminal state lock on `finished`, and host-only `delete` while `waiting`.

---

## 2. Adversarial Payloads

| # | Attack Vector | Target Operation | Expected Outcome |
|---|--------------|------------------|------------------|
| 1 | Unauthenticated read/list on any collection | `get` / `list` | `PERMISSION_DENIED` |
| 2 | Reading another player's `user_progress/{otherUid}` | `get` | `PERMISSION_DENIED` |
| 3 | Listing `user_progress` collection | `list` | `PERMISSION_DENIED` |
| 4 | Injecting extra game keys or shadow fields in `user_progress` | `create` / `update` | `PERMISSION_DENIED` |
| 5 | Creating a leaderboard entry with mismatched `entryId` or spoofed `uid` | `create` | `PERMISSION_DENIED` |
| 6 | Updating another user's leaderboard entry | `update` | `PERMISSION_DENIED` |
| 7 | Changing `gameId` or `createdAt` during leaderboard update | `update` | `PERMISSION_DENIED` |
| 8 | Negative or overflowing `bestScore` / oversized `playerName` | `create` / `update` | `PERMISSION_DENIED` |
| 9 | Client timestamp forgery (`createdAt` / `updatedAt` != `request.time`) | `create` / `update` | `PERMISSION_DENIED` |
| 10 | Chess or Four-Line out-of-turn move spoofing or spectator hijack | `update` | `PERMISSION_DENIED` |
| 11 | Chess or MultiplayerRoom post-finish tampering after `status == 'finished'` | `update` | `PERMISSION_DENIED` |
| 12 | Deleting another player's leaderboard entry or waiting multiplayer room | `delete` | `PERMISSION_DENIED` |
| 13 | Re-submitting or overwriting opponent score in a `score_duel` room | `update` | `PERMISSION_DENIED` |
| 14 | Self-joining own waiting `multiplayer_rooms` room as guest | `update` | `PERMISSION_DENIED` |
