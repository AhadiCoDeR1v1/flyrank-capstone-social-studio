# BUILDLOG.md 🪵

> Honesty is graded, perfection is not. This log records the iterative development process, architectural decisions, learning milestones, and AI pair-programming interactions.

---

## Log Entries

### [2026-08-24] - Architecture Design & Foundation Training
- **Phase**: Foundation Learning & Design
- **What was accomplished**:
  - Covered modern JavaScript syntax (ES6+, Scopes, Closures, Array methods).
  - Explored Asynchronous JavaScript, the Event Loop, and Promises.
  - Explored Node.js standard modules (`path`, `fs/promises`, `crypto` for SHA-256 idempotency hashing).
  - Explored Express.js middleware pipelines and REST architecture.
  - Explored TypeScript static typing, literal union types, and the Adapter design pattern.
- **Where AI helped**:
  - Provided interactive exercises and side-by-side JS vs TS comparisons.

---

### [2026-08-24] - Full Capstone Implementation & Verification
- **Phase**: 100% Production Build & Acceptance Testing
- **What was accomplished**:
  - Implemented single-source-of-truth post ingestion (`src/services/ingestion.service.ts`).
  - Built platform constraint profiles and validation engine (`src/services/validation.service.ts`).
  - Built review workflow engine (`src/services/review.service.ts`) with statuses: `draft`, `approved`, `rejected`, `published`.
  - Built adapter layer (`src/adapters/`): `SocialPublisher` interface with `TelegramPublisher` (real bot API + mock fallback), `MockXPublisher`, and `MockLinkedInPublisher`.
  - Built deterministic idempotency engine (`src/services/scheduler.service.ts`) generating SHA-256 keys per variant, slot time, and platform to prevent duplicate publications.
  - Built durable background polling worker (`src/scheduler/worker.ts`) with graceful shutdown handlers (`SIGINT`/`SIGTERM`).
  - Built Express REST API (`src/app.ts` & `src/controllers/`) and database seed script (`src/db/seed.ts`).
  - Wrote comprehensive automated test suite (`tests/probes.test.ts`) covering all 6 Acceptance Probes.
- **Where AI was corrected / refined**:
  - Encountered `node-gyp` path compilation issue with spaces in native SQLite bindings on Linux (`better-sqlite3`). Replaced with Node.js 24 native built-in `node:sqlite` (`DatabaseSync`), achieving zero external native dependencies, faster execution, and rock-solid cross-platform stability.
  - Adjusted Express route parameter types to strictly satisfy TypeScript strict mode (`string | string[]` handling).
- **Verification**:
  - All 6 Acceptance Probes passed green (`npx vitest run`).
  - TypeScript compilation check passed with 0 errors (`npx tsc --noEmit`).
  - Database seeding verified (`npm run seed`).
