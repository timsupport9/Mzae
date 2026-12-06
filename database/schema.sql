-- ============================================================================
-- ExpertHub 2.0 — Complete PostgreSQL 15+ Relational Database Schema
-- Covers: Auth & Governance, E-School & Comprehensive Learning Support,
-- Multi-Domain Consultations & Weighted Decision Engine, Escrow & Wallets,
-- and Enterprise Corporate Training Academies.
-- ============================================================================

BEGIN;

-- 1. USERS, AUTHENTICATION & ACCESSIBILITY ACCOMMODATIONS
CREATE TABLE IF NOT EXISTS users (
  id                     SERIAL PRIMARY KEY,
  name                   TEXT NOT NULL,
  email                  TEXT NOT NULL UNIQUE,
  password_hash          TEXT NOT NULL,
  role                   TEXT NOT NULL CHECK (role IN ('admin', 'expert', 'learner', 'institution')),
  status                 TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended', 'rejected')),
  phone                  TEXT,
  avatar                 TEXT,
  timezone               TEXT NOT NULL DEFAULT 'UTC',
  theme                  TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  intent                 TEXT DEFAULT 'both' CHECK (intent IN ('learn', 'consult', 'both')),

  -- Expert Advisory Profile Fields
  specialization         TEXT,
  hourly_rate            NUMERIC(10, 2) DEFAULT 0,
  bio                    TEXT,
  average_rating         NUMERIC(3, 2) DEFAULT 0,
  total_earnings         NUMERIC(12, 2) DEFAULT 0,
  verified_badge         BOOLEAN NOT NULL DEFAULT FALSE,
  is_online              BOOLEAN NOT NULL DEFAULT FALSE,
  instant_available      BOOLEAN NOT NULL DEFAULT FALSE,
  response_time_minutes  INTEGER DEFAULT 15,
  completion_rate        NUMERIC(5, 2) DEFAULT 100,
  domain_category        TEXT,
  subfields              JSONB NOT NULL DEFAULT '[]'::jsonb,
  languages              JSONB NOT NULL DEFAULT '["English"]'::jsonb,
  decision_frameworks    JSONB NOT NULL DEFAULT '[]'::jsonb,
  credentials            JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Enterprise Trainee & Operations Fields
  institution_id         INTEGER,
  institution_name       TEXT,
  institution_role       TEXT CHECK (institution_role IN ('operations_manager', 'coordinator', 'instructor', 'viewer')),
  permissions            JSONB NOT NULL DEFAULT '{}'::jsonb,
  department             TEXT,
  job_title              TEXT,
  employee_id            TEXT,
  cost_centre            TEXT,
  campus_id              INTEGER,
  at_risk                BOOLEAN NOT NULL DEFAULT FALSE,
  accessibility_notes    TEXT,
  internal_notes         TEXT,
  lifecycle_status       TEXT DEFAULT 'active',

  -- Learner Accommodations
  accommodations         JSONB NOT NULL DEFAULT '{"dyslexia_font":false,"extended_time_pct":0,"captions_required":true,"high_contrast":false,"study_reminders":true}'::jsonb,

  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at          TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role, status);
CREATE INDEX IF NOT EXISTS idx_users_domain ON users (domain_category);
CREATE INDEX IF NOT EXISTS idx_users_institution ON users (institution_id);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token                  TEXT PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token          TEXT NOT NULL UNIQUE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at             TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days')
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token                  TEXT PRIMARY KEY,
  email                  TEXT NOT NULL,
  expires_at             TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS account_setup_tokens (
  token                  TEXT PRIMARY KEY,
  email                  TEXT NOT NULL,
  name                   TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  message                TEXT NOT NULL,
  is_read                BOOLEAN NOT NULL DEFAULT FALSE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
  id                     SERIAL PRIMARY KEY,
  action                 TEXT NOT NULL,
  target                 TEXT NOT NULL,
  target_id              INTEGER,
  actor_name             TEXT NOT NULL,
  metadata               JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_settings (
  key                    TEXT PRIMARY KEY,
  value                  TEXT NOT NULL,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ENTERPRISE INSTITUTIONS, CAMPUSES & PROGRAMMES
CREATE TABLE IF NOT EXISTS institutions (
  id                     SERIAL PRIMARY KEY,
  name                   TEXT NOT NULL,
  slug                   TEXT NOT NULL UNIQUE,
  sector                 TEXT NOT NULL DEFAULT 'Corporate & Enterprise',
  training_field         TEXT NOT NULL DEFAULT 'Engineering, Cloud & AI',
  accreditation          TEXT,
  contact_email          TEXT,
  status                 TEXT NOT NULL DEFAULT 'active',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campuses (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  location               TEXT,
  timezone               TEXT DEFAULT 'UTC',
  trainee_count          INTEGER NOT NULL DEFAULT 0,
  programme_count        INTEGER NOT NULL DEFAULT 0,
  sessions_per_month     INTEGER NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS org_units (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  unit_type              TEXT NOT NULL CHECK (unit_type IN ('department', 'branch', 'division', 'team')),
  code                   TEXT,
  manager_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
  budget_amount          NUMERIC(12, 2) NOT NULL DEFAULT 0,
  active                 BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS programmes (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  category               TEXT,
  description            TEXT,
  duration_weeks         INTEGER DEFAULT 6,
  capacity               INTEGER DEFAULT 30,
  enrolled_count         INTEGER NOT NULL DEFAULT 0,
  cost_per_seat          NUMERIC(10, 2) DEFAULT 0,
  trainer_cost           NUMERIC(10, 2) DEFAULT 0,
  materials_cost         NUMERIC(10, 2) DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS programme_modules (
  id                     SERIAL PRIMARY KEY,
  programme_id           INTEGER NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
  position               INTEGER NOT NULL,
  title                  TEXT NOT NULL,
  description            TEXT,
  duration_hours         NUMERIC(5, 2) DEFAULT 2
);

CREATE TABLE IF NOT EXISTS cohorts (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  programme_id           INTEGER NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
  programme_title        TEXT,
  name                   TEXT NOT NULL,
  instructor_id          INTEGER REFERENCES users(id) ON DELETE SET NULL,
  instructor_name        TEXT,
  start_date             DATE,
  end_date               DATE,
  capacity               INTEGER DEFAULT 30,
  trainee_count          INTEGER NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS cohort_waitlists (
  id                     SERIAL PRIMARY KEY,
  cohort_id              INTEGER NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  requested_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institution_enrollments (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  email                  TEXT NOT NULL,
  department             TEXT,
  programme_id           INTEGER REFERENCES programmes(id) ON DELETE SET NULL,
  programme_title        TEXT,
  cohort_id              INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
  cohort_name            TEXT,
  progress               INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  at_risk                BOOLEAN NOT NULL DEFAULT FALSE,
  status                 TEXT NOT NULL DEFAULT 'active',
  lifecycle_status       TEXT NOT NULL DEFAULT 'active',
  enrolled_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institution_sessions (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  cohort_id              INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
  cohort_name            TEXT,
  instructor_id          INTEGER REFERENCES users(id) ON DELETE SET NULL,
  instructor_name        TEXT,
  title                  TEXT NOT NULL,
  description            TEXT,
  scheduled_at           TIMESTAMPTZ NOT NULL,
  duration_minutes       INTEGER NOT NULL DEFAULT 60,
  present_count          INTEGER NOT NULL DEFAULT 0,
  total_count            INTEGER NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE IF NOT EXISTS session_attendance (
  session_id             INTEGER NOT NULL REFERENCES institution_sessions(id) ON DELETE CASCADE,
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status                 TEXT NOT NULL CHECK (status IN ('present', 'late', 'absent', 'excused')),
  excuse_reason          TEXT,
  PRIMARY KEY (session_id, trainee_id)
);

CREATE TABLE IF NOT EXISTS institution_materials (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  cohort_id              INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
  title                  TEXT NOT NULL,
  uploaded_by_name       TEXT,
  file_url               TEXT,
  file_size              INTEGER DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assessments (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  cohort_id              INTEGER REFERENCES cohorts(id) ON DELETE SET NULL,
  cohort_name            TEXT,
  title                  TEXT NOT NULL,
  pass_mark              INTEGER NOT NULL DEFAULT 75,
  due_date               TIMESTAMPTZ,
  status                 TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS assessment_submissions (
  id                     SERIAL PRIMARY KEY,
  assessment_id          INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  score                  NUMERIC(5, 2),
  passed                 BOOLEAN,
  feedback               TEXT,
  submitted_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_bank (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  topic                  TEXT,
  difficulty             TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prompt                 TEXT NOT NULL,
  options                JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  description            TEXT,
  due_date               TIMESTAMPTZ,
  submissions_count      INTEGER NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS project_submissions (
  id                     SERIAL PRIMARY KEY,
  project_id             INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  artifact_url           TEXT,
  score                  NUMERIC(5, 2),
  feedback               TEXT,
  submitted_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proctor_sessions (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  assessment_id          INTEGER REFERENCES assessments(id) ON DELETE SET NULL,
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  integrity_score        INTEGER,
  status                 TEXT NOT NULL DEFAULT 'scheduled',
  scheduled_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS proctor_flags (
  id                     SERIAL PRIMARY KEY,
  proctor_session_id     INTEGER NOT NULL REFERENCES proctor_sessions(id) ON DELETE CASCADE,
  flag_type              TEXT NOT NULL,
  severity               TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  notes                  TEXT,
  flagged_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institution_certificates (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  serial                 TEXT NOT NULL UNIQUE,
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  programme_id           INTEGER REFERENCES programmes(id) ON DELETE SET NULL,
  programme_title        TEXT,
  title                  TEXT NOT NULL,
  awarding_body          TEXT,
  grade                  TEXT,
  cpd_points             INTEGER DEFAULT 0,
  issued_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at             TIMESTAMPTZ,
  revoked                BOOLEAN NOT NULL DEFAULT FALSE,
  revoke_reason          TEXT,
  blockchain_hash        TEXT
);

CREATE TABLE IF NOT EXISTS institution_skills (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  category               TEXT,
  target_level           INTEGER NOT NULL DEFAULT 3 CHECK (target_level BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS skill_assessments (
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_id               INTEGER NOT NULL REFERENCES institution_skills(id) ON DELETE CASCADE,
  level                  INTEGER NOT NULL DEFAULT 0 CHECK (level BETWEEN 0 AND 5),
  assessed_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (trainee_id, skill_id)
);

CREATE TABLE IF NOT EXISTS compliance_rules (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  programme_id           INTEGER REFERENCES programmes(id) ON DELETE CASCADE,
  programme_title        TEXT,
  title                  TEXT NOT NULL,
  renewal_months         INTEGER NOT NULL DEFAULT 12,
  grace_days             INTEGER NOT NULL DEFAULT 14,
  active                 BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS compliance_runs (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  run_name               TEXT NOT NULL,
  findings_count         INTEGER NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL,
  started_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institution_approvals (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  request_type           TEXT NOT NULL,
  requester_name         TEXT NOT NULL,
  details                TEXT,
  status                 TEXT NOT NULL DEFAULT 'pending',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS institution_learning_paths (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  description            TEXT,
  enrolled_count         INTEGER NOT NULL DEFAULT 0,
  completion_rate        NUMERIC(5, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS learning_path_steps (
  id                     SERIAL PRIMARY KEY,
  path_id                INTEGER NOT NULL REFERENCES institution_learning_paths(id) ON DELETE CASCADE,
  position               INTEGER NOT NULL,
  programme_id           INTEGER REFERENCES programmes(id) ON DELETE SET NULL,
  programme_title        TEXT
);

CREATE TABLE IF NOT EXISTS budgets (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  department             TEXT NOT NULL,
  period                 TEXT NOT NULL DEFAULT 'quarterly',
  allocated              NUMERIC(12, 2) NOT NULL DEFAULT 0,
  spent                  NUMERIC(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS budget_transactions (
  id                     SERIAL PRIMARY KEY,
  budget_id              INTEGER NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  department             TEXT NOT NULL,
  description            TEXT NOT NULL,
  amount                 NUMERIC(12, 2) NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS instructor_contracts (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  instructor_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  instructor_name        TEXT NOT NULL,
  programme_id           INTEGER REFERENCES programmes(id) ON DELETE SET NULL,
  programme_title        TEXT,
  rate                   NUMERIC(10, 2) NOT NULL,
  start_date             DATE NOT NULL,
  end_date               DATE NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS wellness_scores (
  trainee_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  score                  INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  risk_level             TEXT NOT NULL CHECK (risk_level IN ('low', 'medium', 'high')),
  login_frequency        INTEGER DEFAULT 0,
  attendance_score       INTEGER DEFAULT 0,
  timeliness_score       INTEGER DEFAULT 0,
  engagement_score       INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS wellness_alerts (
  id                     SERIAL PRIMARY KEY,
  trainee_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  severity               TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  score                  INTEGER NOT NULL,
  reason                 TEXT NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'intervened', 'dismissed')),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS succession_assignments (
  trainee_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  box_code               TEXT NOT NULL,
  performance            TEXT NOT NULL CHECK (performance IN ('low', 'medium', 'high')),
  potential              TEXT NOT NULL CHECK (potential IN ('low', 'medium', 'high'))
);

CREATE TABLE IF NOT EXISTS announcements (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  body                   TEXT NOT NULL,
  scope                  TEXT NOT NULL DEFAULT 'all',
  priority               TEXT NOT NULL DEFAULT 'normal',
  view_count             INTEGER NOT NULL DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS report_definitions (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  data_source            TEXT NOT NULL,
  columns                JSONB NOT NULL DEFAULT '[]'::jsonb,
  filters                JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scheduled_reports (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  template_name          TEXT NOT NULL,
  frequency              TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  next_run_at            TIMESTAMPTZ NOT NULL,
  active                 BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS api_keys (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  prefix                 TEXT NOT NULL,
  scopes                 JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_used_at           TIMESTAMPTZ,
  revoked                BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS webhooks (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  url                    TEXT NOT NULL,
  events                 JSONB NOT NULL DEFAULT '[]'::jsonb,
  secret                 TEXT NOT NULL,
  active                 BOOLEAN NOT NULL DEFAULT TRUE,
  last_fired_at          TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sso_configs (
  institution_id         INTEGER PRIMARY KEY REFERENCES institutions(id) ON DELETE CASCADE,
  provider               TEXT NOT NULL DEFAULT 'okta',
  entity_id              TEXT,
  metadata_url           TEXT,
  certificate            TEXT,
  force_mfa              BOOLEAN NOT NULL DEFAULT FALSE,
  ip_whitelist_enabled   BOOLEAN NOT NULL DEFAULT FALSE,
  session_timeout        BOOLEAN NOT NULL DEFAULT TRUE,
  recent_logins          JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS institution_branding (
  institution_id         INTEGER PRIMARY KEY REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  primary_color          TEXT NOT NULL DEFAULT '#1e3a8a',
  accent_color           TEXT NOT NULL DEFAULT '#059669',
  email_sender_name      TEXT,
  email_sender_address   TEXT,
  welcome_message        TEXT
);

CREATE TABLE IF NOT EXISTS institution_settings (
  institution_id         INTEGER PRIMARY KEY REFERENCES institutions(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  contact_email          TEXT,
  default_capacity       INTEGER DEFAULT 35,
  pass_mark              INTEGER DEFAULT 75,
  seat_allocation        INTEGER DEFAULT 200,
  billing_cycle          TEXT DEFAULT 'quarterly'
);

CREATE TABLE IF NOT EXISTS trainee_imports (
  id                     SERIAL PRIMARY KEY,
  filename               TEXT NOT NULL,
  imported_by_name       TEXT NOT NULL,
  total_rows             INTEGER NOT NULL,
  success_count          INTEGER NOT NULL,
  error_count            INTEGER NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'completed',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. E-SCHOOL, STUDY PLANNER & COMPREHENSIVE LEARNER SUPPORT
CREATE TABLE IF NOT EXISTS courses (
  id                     SERIAL PRIMARY KEY,
  title                  TEXT NOT NULL,
  description            TEXT,
  course_type            TEXT NOT NULL DEFAULT 'self_paced',
  category               TEXT NOT NULL,
  level                  TEXT NOT NULL DEFAULT 'intermediate',
  price                  NUMERIC(10, 2) NOT NULL DEFAULT 0,
  duration_weeks         INTEGER DEFAULT 4,
  duration_hours         INTEGER DEFAULT 12,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expert_name            TEXT NOT NULL,
  enrolled_count         INTEGER NOT NULL DEFAULT 0,
  lesson_count           INTEGER NOT NULL DEFAULT 0,
  average_rating         NUMERIC(3, 2) DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived'))
);
CREATE INDEX IF NOT EXISTS idx_courses_status_category ON courses (status, category);

CREATE TABLE IF NOT EXISTS course_modules (
  id                     SERIAL PRIMARY KEY,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position               INTEGER NOT NULL,
  title                  TEXT NOT NULL,
  description            TEXT,
  duration_hours         NUMERIC(5, 2) DEFAULT 4
);

CREATE TABLE IF NOT EXISTS course_lessons (
  id                     SERIAL PRIMARY KEY,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id              INTEGER NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  lesson_type            TEXT NOT NULL CHECK (lesson_type IN ('video', 'reading', 'quiz', 'assignment')),
  duration_minutes       INTEGER NOT NULL DEFAULT 15,
  is_preview             BOOLEAN NOT NULL DEFAULT FALSE,
  content                TEXT,
  quiz_questions         JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status                 TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
  position_seconds       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS lesson_notes (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  lesson_title           TEXT,
  content                TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lesson_bookmarks (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  label                  TEXT NOT NULL,
  timestamp_sec          INTEGER NOT NULL DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lesson_questions (
  id                     SERIAL PRIMARY KEY,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asker_name             TEXT NOT NULL,
  question               TEXT NOT NULL,
  answer                 TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_discussions (
  id                     SERIAL PRIMARY KEY,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id              INTEGER REFERENCES course_lessons(id) ON DELETE SET NULL,
  author_name            TEXT NOT NULL,
  body                   TEXT NOT NULL,
  upvotes                INTEGER NOT NULL DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_flashcards (
  id                     SERIAL PRIMARY KEY,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  front                  TEXT NOT NULL,
  back                   TEXT NOT NULL,
  mastery                TEXT NOT NULL DEFAULT 'new' CHECK (mastery IN ('new', 'learning', 'mastered')),
  review_count           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS course_diagnostics (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score                  INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  recommendation         TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id                     SERIAL PRIMARY KEY,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  submission_text        TEXT NOT NULL,
  score                  NUMERIC(5, 2),
  feedback               TEXT,
  status                 TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'graded')),
  submitted_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  graded_at              TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS enrollments (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  enrollment_type        TEXT NOT NULL DEFAULT 'self_paced',
  progress               INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  paid_amount            NUMERIC(10, 2) NOT NULL DEFAULT 0,
  enrolled_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at           TIMESTAMPTZ,
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS wishlists (
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS course_paths (
  id                     SERIAL PRIMARY KEY,
  title                  TEXT NOT NULL,
  description            TEXT,
  step_count             INTEGER NOT NULL DEFAULT 0,
  course_ids             JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimated_hours        INTEGER DEFAULT 18
);

CREATE TABLE IF NOT EXISTS course_bundles (
  id                     SERIAL PRIMARY KEY,
  title                  TEXT NOT NULL,
  description            TEXT,
  course_ids             JSONB NOT NULL DEFAULT '[]'::jsonb,
  course_count           INTEGER NOT NULL DEFAULT 0,
  price                  NUMERIC(10, 2) NOT NULL,
  original_price         NUMERIC(10, 2),
  discount_pct           INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS user_xp (
  user_id                INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp                     INTEGER NOT NULL DEFAULT 0,
  current_streak         INTEGER NOT NULL DEFAULT 0,
  longest_streak         INTEGER NOT NULL DEFAULT 0,
  last_active            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_badges (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_code             TEXT NOT NULL,
  awarded_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_certificates (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  course_title           TEXT NOT NULL,
  serial                 TEXT NOT NULL UNIQUE,
  final_score            NUMERIC(5, 2) DEFAULT 90,
  grade                  TEXT DEFAULT 'Distinction',
  issued_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  blockchain_hash        TEXT,
  linkedin_share_url     TEXT
);

CREATE TABLE IF NOT EXISTS study_plans (
  user_id                INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weekly_hours_goal      INTEGER NOT NULL DEFAULT 5,
  preferred_days         JSONB NOT NULL DEFAULT '["Mon","Wed","Sat"]'::jsonb,
  daily_minutes          INTEGER NOT NULL DEFAULT 30,
  learning_style         TEXT DEFAULT 'Mixed video + quizzes',
  reminder_time          TEXT DEFAULT '18:30',
  streak_freeze_available INTEGER NOT NULL DEFAULT 1,
  focus_minutes_logged   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS study_groups (
  id                     SERIAL PRIMARY KEY,
  name                   TEXT NOT NULL,
  course_id              INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  course_title           TEXT,
  member_count           INTEGER NOT NULL DEFAULT 1,
  next_meetup            TIMESTAMPTZ,
  host_name              TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learning_support_requests (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  category               TEXT NOT NULL,
  course_title           TEXT,
  topic                  TEXT NOT NULL,
  preferred_format       TEXT NOT NULL DEFAULT '15m TA Office Hours',
  status                 TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'scheduled', 'resolved')),
  assigned_mentor        TEXT,
  response_note          TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. MULTI-DOMAIN CONSULTATIONS & DECISION ENGINE
CREATE TABLE IF NOT EXISTS consultation_slots (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_time             TIMESTAMPTZ NOT NULL,
  end_time               TIMESTAMPTZ NOT NULL,
  duration_minutes       INTEGER NOT NULL DEFAULT 30,
  price                  NUMERIC(10, 2) NOT NULL DEFAULT 60,
  type                   TEXT NOT NULL DEFAULT 'video',
  status                 TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'booked', 'cancelled'))
);

CREATE TABLE IF NOT EXISTS consultation_tiers (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  duration_minutes       INTEGER NOT NULL,
  price                  NUMERIC(10, 2) NOT NULL,
  description            TEXT
);

CREATE TABLE IF NOT EXISTS consultation_packages (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  sessions_count         INTEGER NOT NULL,
  price                  NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS user_packages (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_id             INTEGER NOT NULL REFERENCES consultation_packages(id) ON DELETE CASCADE,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_name           TEXT NOT NULL,
  expert_name            TEXT NOT NULL,
  sessions_total         INTEGER NOT NULL,
  sessions_remaining     INTEGER NOT NULL,
  expires_at             TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS consultations (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_name            TEXT NOT NULL,
  client_email           TEXT NOT NULL,
  expert_id              INTEGER REFERENCES users(id) ON DELETE SET NULL,
  expert_name            TEXT,
  expert_specialization  TEXT,
  domain_category        TEXT NOT NULL DEFAULT 'Decision Advisory',
  slot_id                INTEGER REFERENCES consultation_slots(id) ON DELETE SET NULL,
  title                  TEXT NOT NULL,
  description            TEXT,
  consultation_type      TEXT NOT NULL DEFAULT 'video' CHECK (consultation_type IN ('video', 'audio', 'async_written')),
  session_type           TEXT NOT NULL DEFAULT 'scheduled' CHECK (session_type IN ('scheduled', 'instant', 'follow_up')),
  duration_minutes       INTEGER NOT NULL DEFAULT 30,
  price                  NUMERIC(10, 2) NOT NULL DEFAULT 0,
  payment_status         TEXT NOT NULL DEFAULT 'held' CHECK (payment_status IN ('held', 'released', 'refunded', 'package_credit')),
  status                 TEXT NOT NULL DEFAULT 'pending_expert_confirmation'
                         CHECK (status IN ('pending_payment', 'pending_expert_confirmation', 'confirmed', 'in_session', 'completed', 'cancelled', 'disputed')),
  intake_brief           JSONB,
  participants           JSONB NOT NULL DEFAULT '[]'::jsonb,
  shared_notes           TEXT,
  ai_summary             TEXT,
  reviewed               BOOLEAN NOT NULL DEFAULT FALSE,
  disputed               BOOLEAN NOT NULL DEFAULT FALSE,
  cancel_reason          TEXT,
  reschedule_count       INTEGER NOT NULL DEFAULT 0,
  scheduled_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_consultations_users ON consultations (user_id, expert_id, domain_category);

CREATE TABLE IF NOT EXISTS consultation_messages (
  id                     SERIAL PRIMARY KEY,
  consultation_id        INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
  sender_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_name            TEXT NOT NULL,
  message                TEXT NOT NULL,
  attachment_url         TEXT,
  read_at                TIMESTAMPTZ,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consultation_action_items (
  id                     SERIAL PRIMARY KEY,
  consultation_id        INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  owner                  TEXT NOT NULL,
  due_date               DATE,
  completed              BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS consultation_matrices (
  consultation_id        INTEGER PRIMARY KEY REFERENCES consultations(id) ON DELETE CASCADE,
  decision_question      TEXT NOT NULL,
  criteria               JSONB NOT NULL DEFAULT '[]'::jsonb,
  options                JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consultation_disputes (
  id                     SERIAL PRIMARY KEY,
  consultation_id        INTEGER NOT NULL,
  consultation_title     TEXT NOT NULL,
  opener_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opener_name            TEXT NOT NULL,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expert_name            TEXT NOT NULL,
  reason                 TEXT NOT NULL,
  description            TEXT,
  status                 TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved_refund', 'resolved_release')),
  opened_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_shortlists (
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, expert_id)
);

CREATE TABLE IF NOT EXISTS expert_availability (
  expert_id              INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  schedule               JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS expert_time_off (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date             DATE NOT NULL,
  end_date               DATE NOT NULL,
  reason                 TEXT
);

CREATE TABLE IF NOT EXISTS expert_portfolio (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  category               TEXT,
  description            TEXT,
  outcome                TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expert_questions (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asker_name             TEXT NOT NULL,
  question               TEXT NOT NULL,
  answer                 TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered_at            TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS events (
  id                     SERIAL PRIMARY KEY,
  title                  TEXT NOT NULL,
  description            TEXT,
  category               TEXT,
  expert_id              INTEGER REFERENCES users(id) ON DELETE SET NULL,
  event_date             TIMESTAMPTZ NOT NULL,
  capacity               INTEGER DEFAULT 100,
  registered_count       INTEGER NOT NULL DEFAULT 0,
  price                  NUMERIC(10, 2) NOT NULL DEFAULT 0,
  expert_payment         NUMERIC(10, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS event_registrations (
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id               INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  registered_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, event_id)
);

-- 5. WALLETS, TRANSACTIONS, PAYOUTS, REFUNDS, TICKETS & REVIEWS
CREATE TABLE IF NOT EXISTS wallets (
  user_id                INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance                NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (balance >= 0)
);

CREATE TABLE IF NOT EXISTS wallet_ledger (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason                 TEXT NOT NULL,
  amount                 NUMERIC(12, 2) NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id                     SERIAL PRIMARY KEY,
  reference              TEXT NOT NULL UNIQUE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  description            TEXT NOT NULL,
  amount                 NUMERIC(12, 2) NOT NULL,
  provider               TEXT NOT NULL,
  status                 TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payouts (
  id                     SERIAL PRIMARY KEY,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expert_name            TEXT NOT NULL,
  amount                 NUMERIC(12, 2) NOT NULL,
  method                 TEXT NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'rejected')),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coupons (
  id                     SERIAL PRIMARY KEY,
  code                   TEXT NOT NULL UNIQUE,
  discount_type          TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value         NUMERIC(10, 2) NOT NULL,
  used_count             INTEGER NOT NULL DEFAULT 0,
  max_uses               INTEGER DEFAULT 100,
  min_spend              NUMERIC(10, 2) DEFAULT 0,
  applies_to             TEXT DEFAULT 'all',
  active                 BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at             TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS user_refunds (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  enrollment_id          INTEGER REFERENCES enrollments(id) ON DELETE SET NULL,
  course_title           TEXT NOT NULL,
  amount                 NUMERIC(10, 2) NOT NULL,
  reason                 TEXT,
  status                 TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected')),
  requested_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS claims (
  id                     SERIAL PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  claim_title            TEXT NOT NULL,
  claim_description      TEXT,
  claim_amount           NUMERIC(10, 2) DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'open',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tickets (
  id                     SERIAL PRIMARY KEY,
  reference              TEXT NOT NULL UNIQUE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  subject                TEXT NOT NULL,
  description            TEXT,
  priority               TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'high')),
  category               TEXT DEFAULT 'general',
  status                 TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  replies                JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id                     SERIAL PRIMARY KEY,
  author_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name            TEXT NOT NULL,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expert_name            TEXT NOT NULL,
  consultation_id        INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
  rating                 INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  clarity_rating         INTEGER CHECK (clarity_rating BETWEEN 1 AND 5),
  actionability_rating   INTEGER CHECK (actionability_rating BETWEEN 1 AND 5),
  comment                TEXT,
  reply                  TEXT,
  status                 TEXT NOT NULL DEFAULT 'published',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. MULTI-SECTOR INSTITUTION TRAINING ACTIVITIES, PERFORMANCE, QUALITY CONTROL & PRODUCTION
CREATE TABLE IF NOT EXISTS training_activities (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  sector                 TEXT NOT NULL,
  training_field         TEXT NOT NULL,
  activity_type          TEXT NOT NULL,
  title                  TEXT NOT NULL,
  facilitator            TEXT NOT NULL,
  location               TEXT,
  participants_count     INTEGER NOT NULL DEFAULT 0,
  completion_pct         INTEGER NOT NULL DEFAULT 0 CHECK (completion_pct BETWEEN 0 AND 100),
  quality_score          INTEGER NOT NULL DEFAULT 95 CHECK (quality_score BETWEEN 0 AND 100),
  scheduled_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status                 TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled'))
);
CREATE INDEX IF NOT EXISTS idx_training_activities_inst ON training_activities (institution_id, sector, training_field);

CREATE TABLE IF NOT EXISTS performance_reviews (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  trainee_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
  trainee_name           TEXT NOT NULL,
  department             TEXT,
  training_field         TEXT,
  reviewer_name          TEXT NOT NULL,
  pre_training_score     NUMERIC(5, 2) NOT NULL DEFAULT 0,
  post_training_score    NUMERIC(5, 2) NOT NULL DEFAULT 0,
  productivity_lift_pct  NUMERIC(6, 2) NOT NULL DEFAULT 0,
  time_to_competency_days INTEGER NOT NULL DEFAULT 21,
  roi_pct                NUMERIC(7, 2) NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'meets_target',
  notes                  TEXT,
  reviewed_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quality_audits (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  standard               TEXT NOT NULL,
  scope                  TEXT NOT NULL,
  inspector              TEXT NOT NULL,
  score                  INTEGER NOT NULL DEFAULT 95 CHECK (score BETWEEN 0 AND 100),
  defects_found          INTEGER NOT NULL DEFAULT 0,
  severity               TEXT NOT NULL DEFAULT 'minor' CHECK (severity IN ('minor', 'major', 'critical')),
  capa_status            TEXT NOT NULL DEFAULT 'open' CHECK (capa_status IN ('open', 'in_progress', 'verified', 'closed')),
  root_cause             TEXT,
  audited_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS production_sops (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  code                   TEXT NOT NULL,
  title                  TEXT NOT NULL,
  version                TEXT NOT NULL DEFAULT 'v1.0',
  field                  TEXT,
  acknowledged_count     INTEGER NOT NULL DEFAULT 0,
  required_count         INTEGER NOT NULL DEFAULT 1,
  status                 TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'review_required', 'archived')),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS operator_certifications (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  asset_name             TEXT NOT NULL,
  permit_code            TEXT NOT NULL UNIQUE,
  safety_level           TEXT NOT NULL,
  expires_at             TIMESTAMPTZ NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'authorized' CHECK (status IN ('authorized', 'supervised', 'expired', 'locked_out'))
);

CREATE TABLE IF NOT EXISTS production_gates (
  id                     SERIAL PRIMARY KEY,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  line_or_service        TEXT NOT NULL,
  shift_or_window        TEXT NOT NULL,
  crew_trained_pct       INTEGER NOT NULL DEFAULT 0 CHECK (crew_trained_pct BETWEEN 0 AND 100),
  qc_score               INTEGER NOT NULL DEFAULT 0 CHECK (qc_score BETWEEN 0 AND 100),
  open_incidents         INTEGER NOT NULL DEFAULT 0,
  gate_status            TEXT NOT NULL DEFAULT 'hold_capa' CHECK (gate_status IN ('cleared', 'hold_capa')),
  signed_off_by          TEXT,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
