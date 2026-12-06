# ExpertHub — Unified E-School, Advisory & Enterprise Academy Platform

ExpertHub harmonizes an accredited E-School learning system, 1-on-1 escrow-backed multi-domain consultations (across 9 life, career, financial, legal, health, technology, education, business, and relocation domains), and a comprehensive multi-campus corporate training platform into a single full-stack codebase.

## Architecture & Included Code Modules
- **Backend (`server.ts`, `server/routes.ts`, `server/store.ts`, `server/packageZip.ts`)**: Express server running on port 3000 with persisted datastore (`data/experthub-db.json`), token refresh authentication, `.ics` calendar exports, CSV bulk imports, and live `.zip` source packaging (`/api/package/download`).
- **Complete Database Layer (`database/`)**:
  - `database/schema.sql`: Production PostgreSQL 15+ DDL covering 45+ normalized tables (`users`, `institutions`, `courses`, `course_enrollments`, `flashcard_decks`, `study_plans`, `study_groups`, `learning_support_requests`, `consultations`, `decision_matrices`, `consultation_action_items`, `wallet_transactions`, `payouts`, `succession_grid`, `proctoring_sessions`, `webhooks`, `sso_configs`, and more).
  - `database/sqlite_schema.sql`: Complete SQLite 3 standalone relational mirror for local or embedded deployments.
  - `database/seed.sql`: Idempotent PostgreSQL seed script (`ON CONFLICT DO NOTHING`) populating demo accounts, 10 specialists across 9 advisory domains, courses, flashcards, study circles, decision matrices, and wallets.
  - `database/db.ts`: Zero-dependency parameterized TypeScript `DatabaseService` + `SqlDriver` adapter (`migrateAndSeed`, `findUserByEmail`, `listExpertsByDomain`, `getStudyPlan`, `logFocusMinutes`, `saveDecisionMatrix`).
- **Comprehensive Styling & Design System (`src/index.css`, `public/css/styles.css`)**: Cohesive light/dark semantic token system (`--eh-canvas`, `--eh-surface`, `--eh-accent-primary`, `--eh-accent-secondary`), `Plus Jakarta Sans` + `DM Sans` + `JetBrains Mono` typography, tabular figures, segmented progress tracks, flashcard flip surfaces, decision matrices, print styles, and accessibility accommodations (`.eh-readable-mode` & `.eh-high-contrast`).
- **Modern React SPA (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 dashboards for **Admin**, **Expert**, **Learner**, and **Institution Operations** roles with interactive SVG analytics, Course Player + Spaced Repetition + Study Hub, Consultation Room + Decision Matrix, and Drag-and-Drop 9-Box Succession Grid.
- **Harmonized Modular Vanilla JS Suite (`public/js/01-state.js`..`15-router.js`, `public/css/styles.css`, `public/legacy.html`)**: All 15 modular browser scripts harmonized and aligned to `/api/*` routes for standalone portability.

## Demo Accounts
- **Admin**: `admin@platform.com` / `admin123`
- **Expert**: `expert@platform.com` / `expert123`
- **Learner**: `learner@platform.com` / `learner123`
- **Institution Ops**: `ops@acme.com` / `ops123`

## Quick Start
```bash
npm install
npm run dev
```

Download the complete harmonized source, styling, and SQL database archive at `/api/package/download` or `/experthub-complete.zip`.
