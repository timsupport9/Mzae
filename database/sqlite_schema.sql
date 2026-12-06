-- ============================================================================
-- ExpertHub 2.0 — Complete SQLite 3 Relational Schema
-- Drop-in standalone SQLite DDL aligned 1:1 with PostgreSQL schema.sql
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  name                   TEXT NOT NULL,
  email                  TEXT NOT NULL UNIQUE,
  password_hash          TEXT NOT NULL,
  role                   TEXT NOT NULL CHECK (role IN ('admin', 'expert', 'learner', 'institution')),
  status                 TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended', 'rejected')),
  phone                  TEXT,
  avatar                 TEXT,
  timezone               TEXT NOT NULL DEFAULT 'UTC',
  theme                  TEXT NOT NULL DEFAULT 'light',
  intent                 TEXT DEFAULT 'both',
  specialization         TEXT,
  hourly_rate            REAL DEFAULT 0,
  bio                    TEXT,
  average_rating         REAL DEFAULT 0,
  total_earnings         REAL DEFAULT 0,
  verified_badge         INTEGER NOT NULL DEFAULT 0,
  is_online              INTEGER NOT NULL DEFAULT 0,
  instant_available      INTEGER NOT NULL DEFAULT 0,
  response_time_minutes  INTEGER DEFAULT 15,
  completion_rate        REAL DEFAULT 100,
  domain_category        TEXT,
  subfields              TEXT NOT NULL DEFAULT '[]',
  languages              TEXT NOT NULL DEFAULT '["English"]',
  decision_frameworks    TEXT NOT NULL DEFAULT '[]',
  credentials            TEXT NOT NULL DEFAULT '[]',
  institution_id         INTEGER,
  institution_name       TEXT,
  institution_role       TEXT,
  permissions            TEXT NOT NULL DEFAULT '{}',
  department             TEXT,
  job_title              TEXT,
  employee_id            TEXT,
  cost_centre            TEXT,
  campus_id              INTEGER,
  at_risk                INTEGER NOT NULL DEFAULT 0,
  accessibility_notes    TEXT,
  internal_notes         TEXT,
  lifecycle_status       TEXT DEFAULT 'active',
  accommodations         TEXT NOT NULL DEFAULT '{"dyslexia_font":false,"extended_time_pct":0,"captions_required":true,"high_contrast":false,"study_reminders":true}',
  created_at             TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at          TEXT
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token                  TEXT PRIMARY KEY,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token          TEXT NOT NULL UNIQUE,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS courses (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  title                  TEXT NOT NULL,
  description            TEXT,
  course_type            TEXT NOT NULL DEFAULT 'self_paced',
  category               TEXT NOT NULL,
  level                  TEXT NOT NULL DEFAULT 'intermediate',
  price                  REAL NOT NULL DEFAULT 0,
  duration_weeks         INTEGER DEFAULT 4,
  duration_hours         INTEGER DEFAULT 12,
  expert_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expert_name            TEXT NOT NULL,
  enrolled_count         INTEGER NOT NULL DEFAULT 0,
  lesson_count           INTEGER NOT NULL DEFAULT 0,
  average_rating         REAL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'draft'
);

CREATE TABLE IF NOT EXISTS course_modules (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position               INTEGER NOT NULL,
  title                  TEXT NOT NULL,
  description            TEXT,
  duration_hours         REAL DEFAULT 4
);

CREATE TABLE IF NOT EXISTS course_lessons (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id              INTEGER NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  lesson_type            TEXT NOT NULL,
  duration_minutes       INTEGER NOT NULL DEFAULT 15,
  is_preview             INTEGER NOT NULL DEFAULT 0,
  content                TEXT,
  quiz_questions         TEXT DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status                 TEXT NOT NULL,
  position_seconds       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS lesson_notes (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  lesson_title           TEXT,
  content                TEXT NOT NULL,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lesson_bookmarks (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  label                  TEXT NOT NULL,
  timestamp_sec          INTEGER NOT NULL DEFAULT 0,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS course_flashcards (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  front                  TEXT NOT NULL,
  back                   TEXT NOT NULL,
  mastery                TEXT NOT NULL DEFAULT 'new',
  review_count           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS course_diagnostics (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score                  INTEGER NOT NULL,
  recommendation         TEXT NOT NULL,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id              INTEGER NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  submission_text        TEXT NOT NULL,
  score                  REAL,
  feedback               TEXT,
  status                 TEXT NOT NULL DEFAULT 'submitted',
  submitted_at           TEXT NOT NULL DEFAULT (datetime('now')),
  graded_at              TEXT
);

CREATE TABLE IF NOT EXISTS enrollments (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id              INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  enrollment_type        TEXT NOT NULL DEFAULT 'self_paced',
  progress               INTEGER NOT NULL DEFAULT 0,
  paid_amount            REAL NOT NULL DEFAULT 0,
  enrolled_at            TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at           TEXT,
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS study_plans (
  user_id                INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weekly_hours_goal      INTEGER NOT NULL DEFAULT 5,
  preferred_days         TEXT NOT NULL DEFAULT '["Mon","Wed","Sat"]',
  daily_minutes          INTEGER NOT NULL DEFAULT 30,
  learning_style         TEXT DEFAULT 'Mixed video + quizzes',
  reminder_time          TEXT DEFAULT '18:30',
  streak_freeze_available INTEGER NOT NULL DEFAULT 1,
  focus_minutes_logged   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS study_groups (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  name                   TEXT NOT NULL,
  course_id              INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  course_title           TEXT,
  member_count           INTEGER NOT NULL DEFAULT 1,
  next_meetup            TEXT,
  host_name              TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learning_support_requests (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name              TEXT NOT NULL,
  category               TEXT NOT NULL,
  course_title           TEXT,
  topic                  TEXT NOT NULL,
  preferred_format       TEXT NOT NULL DEFAULT '15m TA Office Hours',
  status                 TEXT NOT NULL DEFAULT 'open',
  assigned_mentor        TEXT,
  response_note          TEXT,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS consultations (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_name            TEXT NOT NULL,
  client_email           TEXT NOT NULL,
  expert_id              INTEGER REFERENCES users(id) ON DELETE SET NULL,
  expert_name            TEXT,
  expert_specialization  TEXT,
  domain_category        TEXT NOT NULL DEFAULT 'Decision Advisory',
  slot_id                INTEGER,
  title                  TEXT NOT NULL,
  description            TEXT,
  consultation_type      TEXT NOT NULL DEFAULT 'video',
  session_type           TEXT NOT NULL DEFAULT 'scheduled',
  duration_minutes       INTEGER NOT NULL DEFAULT 30,
  price                  REAL NOT NULL DEFAULT 0,
  payment_status         TEXT NOT NULL DEFAULT 'held',
  status                 TEXT NOT NULL DEFAULT 'pending_expert_confirmation',
  intake_brief           TEXT,
  participants           TEXT NOT NULL DEFAULT '[]',
  shared_notes           TEXT,
  ai_summary             TEXT,
  reviewed               INTEGER NOT NULL DEFAULT 0,
  disputed               INTEGER NOT NULL DEFAULT 0,
  cancel_reason          TEXT,
  reschedule_count       INTEGER NOT NULL DEFAULT 0,
  scheduled_at           TEXT NOT NULL DEFAULT (datetime('now')),
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS consultation_messages (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  consultation_id        INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
  sender_id              INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_name            TEXT NOT NULL,
  message                TEXT NOT NULL,
  attachment_url         TEXT,
  read_at                TEXT,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS consultation_action_items (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  consultation_id        INTEGER NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
  title                  TEXT NOT NULL,
  owner                  TEXT NOT NULL,
  due_date               TEXT,
  completed              INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS consultation_matrices (
  consultation_id        INTEGER PRIMARY KEY REFERENCES consultations(id) ON DELETE CASCADE,
  decision_question      TEXT NOT NULL,
  criteria               TEXT NOT NULL DEFAULT '[]',
  options                TEXT NOT NULL DEFAULT '[]',
  updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wallets (
  user_id                INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance                REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS wallet_ledger (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason                 TEXT NOT NULL,
  amount                 REAL NOT NULL,
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS institutions (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  name                   TEXT NOT NULL,
  slug                   TEXT NOT NULL UNIQUE,
  sector                 TEXT NOT NULL DEFAULT 'Corporate & Enterprise',
  training_field         TEXT NOT NULL DEFAULT 'Engineering, Cloud & AI',
  accreditation          TEXT,
  contact_email          TEXT,
  status                 TEXT NOT NULL DEFAULT 'active',
  created_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS succession_assignments (
  trainee_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  box_code               TEXT NOT NULL,
  performance            TEXT NOT NULL,
  potential              TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS training_activities (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  sector                 TEXT NOT NULL,
  training_field         TEXT NOT NULL,
  activity_type          TEXT NOT NULL,
  title                  TEXT NOT NULL,
  facilitator            TEXT NOT NULL,
  location               TEXT,
  participants_count     INTEGER NOT NULL DEFAULT 0,
  completion_pct         INTEGER NOT NULL DEFAULT 0,
  quality_score          INTEGER NOT NULL DEFAULT 95,
  scheduled_at           TEXT NOT NULL DEFAULT (datetime('now')),
  status                 TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE IF NOT EXISTS performance_reviews (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  trainee_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
  trainee_name           TEXT NOT NULL,
  department             TEXT,
  training_field         TEXT,
  reviewer_name          TEXT NOT NULL,
  pre_training_score     REAL NOT NULL DEFAULT 0,
  post_training_score    REAL NOT NULL DEFAULT 0,
  productivity_lift_pct  REAL NOT NULL DEFAULT 0,
  time_to_competency_days INTEGER NOT NULL DEFAULT 21,
  roi_pct                REAL NOT NULL DEFAULT 0,
  status                 TEXT NOT NULL DEFAULT 'meets_target',
  notes                  TEXT,
  reviewed_at            TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quality_audits (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  standard               TEXT NOT NULL,
  scope                  TEXT NOT NULL,
  inspector              TEXT NOT NULL,
  score                  INTEGER NOT NULL DEFAULT 95,
  defects_found          INTEGER NOT NULL DEFAULT 0,
  severity               TEXT NOT NULL DEFAULT 'minor',
  capa_status            TEXT NOT NULL DEFAULT 'open',
  root_cause             TEXT,
  audited_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS production_sops (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  code                   TEXT NOT NULL,
  title                  TEXT NOT NULL,
  version                TEXT NOT NULL DEFAULT 'v1.0',
  field                  TEXT,
  acknowledged_count     INTEGER NOT NULL DEFAULT 0,
  required_count         INTEGER NOT NULL DEFAULT 1,
  status                 TEXT NOT NULL DEFAULT 'published',
  updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS operator_certifications (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  trainee_name           TEXT NOT NULL,
  asset_name             TEXT NOT NULL,
  permit_code            TEXT NOT NULL UNIQUE,
  safety_level           TEXT NOT NULL,
  expires_at             TEXT NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'authorized'
);

CREATE TABLE IF NOT EXISTS production_gates (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  institution_id         INTEGER NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  line_or_service        TEXT NOT NULL,
  shift_or_window        TEXT NOT NULL,
  crew_trained_pct       INTEGER NOT NULL DEFAULT 0,
  qc_score               INTEGER NOT NULL DEFAULT 0,
  open_incidents         INTEGER NOT NULL DEFAULT 0,
  gate_status            TEXT NOT NULL DEFAULT 'hold_capa',
  signed_off_by          TEXT,
  updated_at             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sq_users_domain ON users (domain_category, role, status);
CREATE INDEX IF NOT EXISTS idx_sq_consultations_domain ON consultations (domain_category, status);
CREATE INDEX IF NOT EXISTS idx_sq_enrollments_user ON enrollments (user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_sq_training_activities ON training_activities (institution_id, sector, training_field);
