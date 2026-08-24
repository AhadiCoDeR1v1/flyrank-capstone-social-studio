# Social Media Studio 🚀

> FlyRank Internship · Backend Track Capstone Project

Transform one published blog post into a reliable, constraint-checked, multi-platform social media campaign. Featuring clean adapter architecture, strict platform constraint enforcement, human-in-the-loop review workflow, durable scheduling, and bulletproof idempotent publishing.

---

## 🎯 Architecture Overview

```
[ Blog Post: URL or Markdown ]
              │
              ▼
   [ Post Ingestion Layer ] ────────► [ Database: SQLite / PostgreSQL ]
              │
              ▼
  [ Variant Generation Engine ] ────► [ Constraint Validation Engine ]
                                                   │
                                                   ▼
                                       [ Review Workflow ]
                                    (draft ➔ approved | rejected)
                                                   │
                                                   ▼ (approved only)
                                       [ Durable Job Scheduler ]
                                                   │
                                                   ▼
                                     [ SocialPublisher Adapter ]
                                      ├── TelegramBotPublisher (Real)
                                      ├── MockXPublisher (Mock)
                                      └── MockLinkedInPublisher (Mock)
                                                   │
                                                   ▼
                                   [ Publish History & Idempotency Store ]
                                         (One Slot = One Post)
```

---

## 🛠 Tech Stack

- **Runtime & Language**: Node.js, TypeScript
- **Framework**: Express.js
- **Database**: SQLite / PostgreSQL
- **Scheduling / Queue**: Persistent Job Store / Redis + BullMQ
- **Real Platform Target**: Telegram Bot API
- **Testing**: Vitest / Jest (Full suite covering 6 Acceptance Probes)

---

## 📋 Core Capabilities & Guarantees

1. **Single Source of Truth**: All platform variants derive exclusively from the stored blog post.
2. **Strict Constraint Profiles**: Platform-specific character counts, hashtag rules, and tone restrictions enforced before review.
3. **Review Gatekeeping**: Unapproved variants cannot be scheduled (returns `4xx` error).
4. **Adapter Seam**: Clean `SocialPublisher` interface; swapping platform destinations requires zero changes to core business logic.
5. **Idempotent Publishing**: Idempotency key per variant and slot ensures exactly-once delivery, even under mid-batch worker crashes and retries.
6. **Durable Scheduling**: Background worker resumes seamlessly after a crash with zero duplicates.

---

## 🚀 Quick Start & Running Instructions

### Prerequisites
- Node.js (v18+)
- npm or pnpm

### Setup
```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/flyrank-capstone-social-studio.git
cd flyrank-capstone-social-studio

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env

# 4. Run database migrations & seed sample data
npm run db:migrate
npm run db:seed

# 5. Start development server & background scheduler
npm run dev
```

### Running Tests (All 6 Acceptance Probes)
```bash
npm test
```

---

## 📁 Repository Structure
```
├── src/
│   ├── adapters/          # SocialPublisher implementations (Telegram, MockX, MockLinkedIn)
│   ├── config/            # Environment configurations & platform constraints
│   ├── controllers/       # HTTP route handlers
│   ├── middleware/        # Validation, error handling, logging middleware
│   ├── models/            # Database entities & schema definitions
│   ├── services/          # Ingestion, generation, constraint validator, idempotency
│   ├── scheduler/         # Background worker & durable queue
│   ├── types/             # TypeScript interfaces & domain types
│   └── app.ts             # Express app setup
├── tests/                 # Acceptance probes & unit tests
├── .env.example           # Environment template
├── BUILDLOG.md            # AI usage & development log
├── EVIDENCE.md            # Proof of DoD and probe passes
└── README.md
```

---

## ⚠️ Known Limitations & Non-Goals
- Real publishing is supported for Telegram Bot API; Mock adapters are provided for X and LinkedIn.
- Image generation and audience analytics are out of scope.
