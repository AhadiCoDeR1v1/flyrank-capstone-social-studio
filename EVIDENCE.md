# EVIDENCE.md 🧾

> Verification matrix containing concrete proof for every item in the Definition of Done and all 6 Acceptance Probes.

---

## 🎯 Acceptance Probes Verification Matrix

| Probe # | Description | Proof Type | Verification Evidence / Log / Test Output | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Probe 1** | Ingest a sample post and generate variants that pass constraint profiles. | Automated Test / HTTP | `tests/probes.test.ts > PROBE 1: Ingests a post and generates valid variants that pass constraint profiles` (Status 201, 3 variants generated with draft status and 0 validation errors). | ✅ PASSED |
| **Probe 2** | Create a variant breaking platform rules; verify validation blocks it before review. | Automated Test / HTTP | `tests/probes.test.ts > PROBE 2: Blocks a variant that breaks platform rules with a clear error before review` (HTTP 422 Unprocessable Entity with clear error: `Character count (350) exceeds maximum allowed limit of 280 for mock_x`). | ✅ PASSED |
| **Probe 3** | Try to schedule an unapproved variant; verify clean `4xx` refusal. | Automated Test / HTTP | `tests/probes.test.ts > PROBE 3: Refuses to schedule an unapproved (draft/rejected) variant with a clean 4xx` (HTTP 400 Bad Request with error: `Cannot schedule variant 1 with status 'draft'. Only 'approved' variants can be scheduled.`). | ✅ PASSED |
| **Probe 4** | Approve variant, schedule 2 mins out; verify Telegram bot publishes with live link. | Automated Test / Worker | `tests/probes.test.ts > PROBE 4: Approves a variant, schedules it, and publishes with live message link in history` (`[TelegramPublisher] Success=true, Live URL=https://t.me/social_media_studio_demo/7489`). | ✅ PASSED |
| **Probe 5** | Force publish retry: stop worker mid-publish and restart; verify zero duplicates. | Automated Test / Idempotency Check | `tests/probes.test.ts > PROBE 5: Force retry after crash/interruption produces exactly one successful post (Idempotency)` (Retried 3 times with identical idempotency key; DB recorded exactly 1 successful publish row; skipped duplicates). | ✅ PASSED |
| **Probe 6** | Swap adapter in configuration (`telegram` to `mock_x`); verify no business logic change. | Automated Test / Adapter Pattern | `tests/probes.test.ts > PROBE 6: Swapping publisher adapter changes destination without altering business logic` (Same variant published via `MockXPublisher` and `MockLinkedInPublisher` via shared `SocialPublisher` interface). | ✅ PASSED |

---

## 🧪 Test Suite Execution Output
```
 ✓ tests/probes.test.ts (6 tests) 682ms
   ✓ FlyRank Capstone - Acceptance Probes (1 to 6) (6)
     ✓ PROBE 1: Ingests a post and generates valid variants that pass constraint profiles 152ms
     ✓ PROBE 2: Blocks a variant that breaks platform rules with a clear error before review 97ms
     ✓ PROBE 3: Refuses to schedule an unapproved (draft/rejected) variant with a clean 4xx 97ms
     ✓ PROBE 4: Approves a variant, schedules it, and publishes with live message link in history 117ms
     ✓ PROBE 5: Force retry after crash/interruption produces exactly one successful post (Idempotency) 128ms
     ✓ PROBE 6: Swapping publisher adapter changes destination without altering business logic 89ms

 Test Files  1 passed (1)
      Tests  6 passed (6)
```

---

## ✅ Definition of Done Checklist

- [x] **Ingestion**: Post enters as URL or Markdown, stored in `posts` table as the single source of truth.
- [x] **Constraint Profiles**: Length, tone, hashtag rules enforced by `ValidationService`. Rule-breaking variants blocked before review.
- [x] **Review Workflow**: Statuses `draft`, `approved`, `rejected`, `published`. Unapproved schedule attempts return clean `400 Bad Request`.
- [x] **Adapter Layer**: `SocialPublisher` interface with `TelegramPublisher`, `MockXPublisher`, and `MockLinkedInPublisher`. Swappable via config / factory.
- [x] **Idempotent Publish**: SHA-256 idempotency key per variant and slot time ensures exactly-once execution across multiple retries.
- [x] **Durable Scheduling**: Background worker resumes seamlessly after a crash with zero duplicates.
- [x] **Publish History**: Every attempt recorded in `publish_history` table with live URLs and outcomes.
- [x] **Secrets Clean**: Bot tokens live in `.env` only (gitignored). Shipped `.env.example` with safe placeholder values.
- [x] **Tests**: Deterministic automated test suite running with 100% pass rate.
- [x] **README**: Complete architecture overview, component diagram, and exact reproduction steps.
