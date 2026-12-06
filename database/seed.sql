-- ============================================================================
-- ExpertHub 2.0 — Comprehensive Idempotent PostgreSQL Seed Dataset
-- Seeds core demo accounts, 10 multi-domain experts (9 life/career domains),
-- courses, modules, lessons, flashcards, study plans, study groups,
-- consultations, weighted decision matrices, action items, and institutions.
-- ============================================================================

BEGIN;

-- Institution
INSERT INTO institutions (id, name, slug, contact_email, status)
VALUES (1, 'Acme Corp Academy', 'acme-corp', 'academy@acme.com', 'active')
ON CONFLICT (id) DO NOTHING;

-- Demo Users & 10 Multi-Domain Specialists
INSERT INTO users (
  id, name, email, password_hash, role, status, timezone, specialization,
  hourly_rate, bio, average_rating, verified_badge, is_online, instant_available,
  domain_category, subfields, languages, decision_frameworks, credentials, institution_id, institution_name
) VALUES
  (1, 'Elena Vance', 'admin@platform.com', 'seed_scrypt_hash', 'admin', 'active', 'UTC', 'Platform Governance', 0, 'Full platform governance administrator.', 5.0, TRUE, TRUE, FALSE, NULL, '[]', '["English"]', '[]', '[]', NULL, NULL),
  (2, 'Dr. Sarah Kimani', 'expert@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'UTC', 'Distributed Systems & Applied AI', 120, 'Former Principal Systems Architect with 14 years building fault-tolerant fintech infrastructure.', 4.9, TRUE, TRUE, TRUE, 'Technology & AI', '["Distributed Systems","Applied AI","System Architecture"]', '["English","Swahili"]', '["RFC Trade-Off Matrix","Build vs Buy Analysis"]', '["PhD Computer Science","Principal Architect"]', NULL, NULL),
  (3, 'Marcus Sterling', 'marcus.sterling@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'Europe/London', 'Enterprise Cloud Security & Risk Governance', 145, 'CISSP & CISM advisor guiding regulated enterprises through ISO 27001 and SOC2.', 4.8, TRUE, TRUE, FALSE, 'Legal & Compliance', '["Cybersecurity","SOC2 / ISO 27001","AI Governance"]', '["English"]', '["NIST Risk Scoring","Zero-Trust Readiness Audit"]', '["CISSP","CISM","ISO Lead Auditor"]', NULL, NULL),
  (4, 'Priya Nair', 'priya.nair@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'America/New_York', 'B2B Product Strategy & Pricing', 135, 'Former VP Product advising SaaS leaders on monetization and GTM alignment.', 4.95, TRUE, TRUE, TRUE, 'Business & Entrepreneurship', '["SaaS Pricing","Go-To-Market","Product Strategy"]', '["English","Hindi"]', '["Value Metric Matrix","Pricing Elasticity Model"]', '["MBA Wharton","Former VP Product"]', NULL, NULL),
  (5, 'Alex Rivera', 'learner@platform.com', 'seed_scrypt_hash', 'learner', 'active', 'UTC', NULL, 0, NULL, 0, FALSE, TRUE, FALSE, NULL, '[]', '["English"]', '[]', '[]', 1, 'Acme Corp Academy'),
  (6, 'Claire Okafor', 'ops@acme.com', 'seed_scrypt_hash', 'institution', 'active', 'UTC', NULL, 0, NULL, 0, FALSE, TRUE, FALSE, NULL, '[]', '["English"]', '[]', '[]', 1, 'Acme Corp Academy'),
  (12, 'Dr. Amara Osei', 'amara.osei@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'UTC', 'Executive Career Transitions & Compensation Negotiation', 140, 'Executive career strategist helping directors navigate promotions and equity packages.', 4.94, TRUE, TRUE, TRUE, 'Career & Leadership', '["Executive Promotions","Equity Negotiation","Role Pivots"]', '["English","French"]', '["Total Comp Modeler","90-Day Executive Alignment Plan"]', '["EdD Organizational Leadership","ICF PCC"]', NULL, NULL),
  (13, 'Julian Vance, CFA', 'julian.vance@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'America/New_York', 'Wealth Allocation, Tax Strategy & Equity Liquidity', 165, 'Fiduciary strategist advising founders and families on ISOs, QSBS, and retirement allocation.', 4.91, TRUE, TRUE, FALSE, 'Finance & Wealth', '["Equity Liquidity","Retirement Planning","Tax Optimization"]', '["English"]', '["Monte Carlo Sensitivity Check","After-Tax IRR Matrix"]', '["CFA Charterholder","CFP"]', NULL, NULL),
  (14, 'Dr. Mei-Ling Zhou, MD', 'meiling.zhou@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'America/Los_Angeles', 'Preventive Longevity, Sleep & Burnout Recovery', 150, 'Board-certified preventive physician translating biomarker data into sustainable routines.', 4.96, TRUE, TRUE, TRUE, 'Health & Wellness', '["Sleep Architecture","Metabolic Longevity","Burnout Recovery"]', '["English","Mandarin"]', '["Biomarker Intervention Ladder","Habit Feasibility Matrix"]', '["MD Preventive Medicine","MPH"]', NULL, NULL),
  (15, 'Elena Rostova, JD', 'elena.rostova@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'Europe/Berlin', 'Employment Contracts, IP Ownership & Cross-Border Visas', 175, 'Corporate counsel demystifying non-competes, founder agreements, and global mobility.', 4.89, TRUE, FALSE, FALSE, 'Legal & Compliance', '["Employment Contracts","IP Ownership","Work Visas"]', '["English","German","Russian"]', '["Contract Redline Risk Triage","Jurisdiction Trade-Off Table"]', '["JD Harvard Law","Cross-Border Counsel"]', NULL, NULL),
  (16, 'Dr. Mateo Alvarez, PsyD', 'mateo.alvarez@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'America/Chicago', 'High-Stakes Life Crossroads & Relationship Dynamics', 130, 'Clinical decision psychologist supporting major life transitions and co-founder dynamics.', 4.97, TRUE, TRUE, TRUE, 'Life, Mindset & Relationships', '["Major Life Decisions","Relationship Mediation","Stress Resilience"]', '["English","Spanish"]', '["Values-Aligned Decision Canvas","Regret Minimization Framework"]', '["PsyD Clinical Psychology","Certified Mediator"]', NULL, NULL),
  (17, 'Prof. Hannah Abbott, PhD', 'hannah.abbott@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'Europe/London', 'Graduate Admissions, Fellowships & Study Architecture', 110, 'Former admissions committee chair guiding MBA/PhD applications and study skill mastery.', 4.92, TRUE, TRUE, TRUE, 'Education & Admissions', '["Graduate Admissions","Scholarship Strategy","Cognitive Study Design"]', '["English"]', '["Admissions Portfolio Rubric","Spaced-Repetition Study Blueprint"]', '["PhD Cognitive Science","Admissions Chair"]', NULL, NULL),
  (18, 'Devon Brooks', 'devon.brooks@platform.com', 'seed_scrypt_hash', 'expert', 'active', 'America/Denver', 'Residential Buying, Relocation & Rental Yield Analysis', 125, 'Independent property analyst advising households on rent-vs-buy math and international moves.', 4.88, TRUE, TRUE, FALSE, 'Real Estate & Relocation', '["Rent vs Buy Math","Relocation Planning","Rental Cash Flow"]', '["English"]', '["10-Year Total Cost of Ownership","Neighborhood Livability Scorecard"]', '["Licensed Real Estate Analyst","CCIM Candidate"]', NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- Courses, Modules & Lessons
INSERT INTO courses (id, title, description, course_type, category, level, price, duration_weeks, duration_hours, expert_id, expert_name, enrolled_count, lesson_count, average_rating, status)
VALUES
  (1, 'Production Distributed Systems & Fault Tolerance', 'Master consensus protocols, idempotent pipelines, and multi-region resilience.', 'bootcamp', 'Systems Engineering', 'advanced', 299, 8, 32, 2, 'Dr. Sarah Kimani', 142, 4, 4.90, 'published'),
  (2, 'Zero-Trust Cloud Security Essentials', 'Practical IAM boundaries, workload identity, and policy-as-code.', 'certification', 'Cybersecurity', 'intermediate', 189, 4, 18, 3, 'Marcus Sterling', 215, 2, 4.80, 'published'),
  (3, 'B2B SaaS Pricing & Packaging Workshop', 'Value metrics, enterprise tier architecture, and expansion levers.', 'short_course', 'Product Strategy', 'intermediate', 95, 2, 8, 4, 'Priya Nair', 184, 1, 4.95, 'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO course_modules (id, course_id, position, title, duration_hours)
VALUES
  (1, 1, 1, 'Module 1: Consistency & Consensus', 8),
  (2, 1, 2, 'Module 2: Event Streaming & Idempotency', 10),
  (3, 2, 1, 'Module 1: Federated Identity & Tokens', 6),
  (4, 3, 1, 'Module 1: Value Metrics & Packaging', 4)
ON CONFLICT (id) DO NOTHING;

INSERT INTO course_lessons (id, course_id, module_id, title, lesson_type, duration_minutes, is_preview, content, quiz_questions)
VALUES
  (1, 1, 1, 'CAP Theorem Beyond the Buzzwords', 'reading', 25, TRUE, 'Separate control-plane strong consistency from data-plane availability and use compensating sagas.', '[]'),
  (2, 1, 1, 'Consensus & Quorum Verification Quiz', 'quiz', 15, FALSE, 'Verify Raft leader election and quorum math.', '[{"id":"q1","question":"In a 5-node Raft cluster, what is the minimum quorum?","options":["2 nodes","3 nodes","4 nodes","5 nodes"],"correct":"3 nodes"}]'),
  (3, 1, 2, 'Designing Idempotent Outbox Consumers', 'reading', 30, FALSE, 'Use deterministic idempotency keys stored in ACID transactions with a transactional outbox table.', '[]'),
  (4, 1, 2, 'Architecture Assignment: Multi-Region Checkout', 'assignment', 45, FALSE, 'Submit a concise architectural note explaining how you prevent double-charging during failover.', '[]'),
  (5, 2, 3, 'Workload Identity & Short-Lived Credentials', 'reading', 20, TRUE, 'Exchange OIDC workload tokens for 15-minute scoped credentials.', '[]'),
  (7, 3, 4, 'Choosing Your Primary Value Metric', 'reading', 25, TRUE, 'Align your primary value metric directly to customer economic outcomes.', '[]')
ON CONFLICT (id) DO NOTHING;

-- Learning Support: Flashcards, Study Plan, Study Groups, Support Requests
INSERT INTO course_flashcards (id, course_id, front, back, mastery, review_count)
VALUES
  (1, 1, 'Why does Raft use randomized election timeouts?', 'Breaks symmetry cleanly during split votes so one candidate wins a majority quickly.', 'learning', 2),
  (2, 1, 'What problem does the Transactional Outbox pattern solve?', 'Guarantees atomic state mutation and event publication without brittle 2PC.', 'mastered', 4),
  (3, 1, 'What is backpressure in reactive event pipelines?', 'Signaling upstream producers to slow emission when consumers approach saturation.', 'new', 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO study_plans (user_id, weekly_hours_goal, preferred_days, daily_minutes, learning_style, reminder_time, streak_freeze_available, focus_minutes_logged)
VALUES (5, 6, '["Mon","Wed","Sat"]', 45, 'Hands-on labs + flashcards', '19:00', 2, 165)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO study_groups (id, name, course_id, course_title, member_count, next_meetup, host_name)
VALUES
  (1, 'Distributed Systems Reading Circle', 1, 'Production Distributed Systems & Fault Tolerance', 14, NOW() + INTERVAL '3 days', 'Alex Rivera'),
  (2, 'Cloud Security & Zero-Trust Study Lab', 2, 'Zero-Trust Cloud Security Essentials', 19, NOW() + INTERVAL '5 days', 'David Chen')
ON CONFLICT (id) DO NOTHING;

INSERT INTO learning_support_requests (id, user_id, user_name, category, course_title, topic, preferred_format, status, assigned_mentor, response_note)
VALUES
  (1, 5, 'Alex Rivera', 'Concept Tutoring', 'Production Distributed Systems & Fault Tolerance', 'Clarifying linearizability vs serializability bounds', '15m TA Office Hours', 'scheduled', 'Dr. Sarah Kimani', 'Office hours confirmed for Thursday 16:00 UTC.')
ON CONFLICT (id) DO NOTHING;

-- Multi-Domain Consultations, Weighted Decision Matrix & Action Items
INSERT INTO consultations (id, user_id, client_name, client_email, expert_id, expert_name, expert_specialization, domain_category, title, description, consultation_type, session_type, duration_minutes, price, payment_status, status, shared_notes)
VALUES
  (1, 5, 'Alex Rivera', 'learner@platform.com', 2, 'Dr. Sarah Kimani', 'Distributed Systems & Applied AI', 'Technology & AI', 'Multi-Region Kafka Partitioning & Failover Review', 'Reviewing order ingestion topology ahead of Q1 peak traffic.', 'video', 'scheduled', 60, 120, 'held', 'confirmed', '1. Partition key skew analysis\n2. Active-active vs active-passive failover RTO'),
  (2, 5, 'Alex Rivera', 'learner@platform.com', 3, 'Marcus Sterling', 'Enterprise Cloud Security & Risk Governance', 'Legal & Compliance', 'SOC2 Type II Control Evidence Automation', 'Mapping GitHub & AWS Config controls to Trust Services Criteria.', 'video', 'scheduled', 45, 110, 'released', 'completed', 'Agreed to automate S3 encryption drift alerts via Terraform.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO consultation_matrices (consultation_id, decision_question, criteria, options)
VALUES
  (1, 'Choose Q1 Multi-Region Event Replication Architecture', '[{"name":"RPO / Zero Data Loss","weight":40},{"name":"Operational Simplicity","weight":30},{"name":"Infrastructure Cost","weight":30}]', '[{"name":"Active-Passive + MirrorMaker2","scores":[8,9,8]},{"name":"Active-Active Stretch Cluster","scores":[10,4,5]}]')
ON CONFLICT (consultation_id) DO NOTHING;

INSERT INTO consultation_action_items (id, consultation_id, title, owner, due_date, completed)
VALUES
  (1, 1, 'Benchmark p99 Kafka consumer lag with 24 partitions', 'Alex Rivera', CURRENT_DATE + 5, FALSE),
  (2, 1, 'Draft active-passive failover runbook & RTO checklist', 'Dr. Sarah Kimani', CURRENT_DATE + 7, TRUE),
  (3, 2, 'Enable AWS Config managed rule for S3 public access blocks', 'Alex Rivera', CURRENT_DATE - 2, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Wallets, Certificates & Coupons
INSERT INTO wallets (user_id, balance) VALUES (5, 840.00), (2, 2840.00) ON CONFLICT (user_id) DO NOTHING;

INSERT INTO coupons (id, code, discount_type, discount_value, max_uses, min_spend, applies_to, active)
VALUES
  (1, 'WELCOME10', 'percent', 10, 200, 50, 'all', TRUE),
  (2, 'ARCH25', 'fixed', 25, 50, 150, 'bootcamp', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Multi-Sector Institutions & Life-Field Training Operations
INSERT INTO institutions (id, name, slug, sector, training_field, accreditation, contact_email, status)
VALUES
  (1, 'Acme Corp Academy', 'acme-corp-academy', 'Corporate & Enterprise', 'Engineering, Cloud & AI', 'ISO 21001 · SOC2 Type II', 'academy@acme.com', 'active'),
  (2, 'NovaHealth Clinical Institute', 'novahealth-clinical', 'Hospitals & Healthcare Systems', 'Healthcare & Clinical Safety', 'ACGME · Joint Commission', 'training@novahealth.org', 'active'),
  (3, 'Apex Precision Manufacturing Academy', 'apex-precision-mfg', 'Manufacturing & Industrial Plants', 'Manufacturing & Production Ops', 'ISO 9001 · OSHA VPP Star', 'qa-training@apexplant.io', 'active'),
  (4, 'Meridian Polytechnic & Trades', 'meridian-polytechnic', 'Universities & Colleges', 'Education, Pedagogy & Trades', 'QAA · City & Guilds', 'dean@meridianpoly.edu', 'active'),
  (5, 'Metro Civil Service & Emergency Institute', 'metro-civil-service', 'Government & Public Sector', 'Law, Ethics & Regulatory Compliance', 'FEMA NIMS · Public Audit Board', 'readiness@metrocivil.gov', 'active'),
  (6, 'CivicHope Life & Community Foundation', 'civichope-foundation', 'NGOs & Community Life Institutes', 'Life Skills, Wellness & Community', 'Sphere Humanitarian Standard', 'programs@civichope.org', 'active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO training_activities (id, institution_id, sector, training_field, activity_type, title, facilitator, location, participants_count, completion_pct, quality_score, status)
VALUES
  (1, 1, 'Corporate & Enterprise', 'Engineering, Cloud & AI', 'Field & Crisis Drill', 'Multi-Region Production Outage GameDay & Failover Run', 'Dr. Sarah Kimani', 'Seattle HQ + Cloud Sandbox', 28, 89, 96, 'scheduled'),
  (2, 2, 'Hospitals & Healthcare Systems', 'Healthcare & Clinical Safety', 'Clinical Ward Rotation', 'Code Blue Triage & Sterile ICU Airway Practicum', 'Dr. Samuel Cho', 'Boston Sim Ward B', 26, 94, 98, 'in_progress'),
  (3, 3, 'Manufacturing & Industrial Plants', 'Manufacturing & Production Ops', 'Production Floor SOP Run', '5-Axis CNC Cell Lockout-Tagout & First-Article Inspection', 'Henrik Lindqvist', 'Detroit Plant Bay 4', 21, 100, 97, 'completed'),
  (4, 4, 'Universities & Colleges', 'Agriculture, Climate & Energy', 'Equipment & Lab Qualification', 'Photovoltaic Microgrid Inverter Commissioning Bench Exam', 'Prof. Amara Mensah', 'Manchester Energy Lab 2', 29, 76, 92, 'scheduled'),
  (5, 5, 'Government & Public Sector', 'Law, Ethics & Regulatory Compliance', 'Safety & Compliance Audit', 'Municipal Public Procurement & Emergency Supply Chain Audit', 'Director Evelyn Brooks', 'DC Civic Command Room', 37, 84, 93, 'in_progress'),
  (6, 6, 'NGOs & Community Life Institutes', 'Life Skills, Wellness & Community', 'Live Workshop & Cohort', 'Community Financial Literacy & Psychological First-Aid Clinic', 'Grace Wanjiku', 'Nairobi Hub + Livestream', 64, 91, 95, 'completed')
ON CONFLICT (id) DO NOTHING;

INSERT INTO performance_reviews (id, institution_id, trainee_id, trainee_name, department, training_field, reviewer_name, pre_training_score, post_training_score, productivity_lift_pct, time_to_competency_days, roi_pct, status, notes)
VALUES
  (1, 1, 5, 'Alex Rivera', 'Platform Engineering', 'Engineering, Cloud & AI', 'Claire Okafor', 68, 91, 29, 18, 240, 'exceeds_target', 'Cut deploy rollback rate by 42% after completing Zero-Trust & SRE tracks.'),
  (2, 2, 7, 'David Chen', 'Clinical Systems & Triage', 'Healthcare & Clinical Safety', 'Dr. Samuel Cho', 74, 95, 24, 14, 215, 'exceeds_target', 'Zero protocol deviations during 3 consecutive ward drills.'),
  (3, 3, 9, 'Lucas Meyer', 'Precision Line Bay 4', 'Manufacturing & Production Ops', 'Henrik Lindqvist', 71, 93, 31, 16, 275, 'exceeds_target', 'First-pass yield rose from 93.4% to 99.1% following Six Sigma SOP run.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO quality_audits (id, institution_id, standard, scope, inspector, score, defects_found, severity, capa_status, root_cause)
VALUES
  (1, 1, 'ISO 21001 · Curriculum & Exam QA', 'Cloud Security & Zero-Trust Engineering', 'Elena Vance', 96, 0, 'minor', 'closed', 'All assessment rubrics verified against current OAuth 2.1 controls.'),
  (2, 3, 'ISO 9001 · OSHA 1910.147 LOTO QC', 'Detroit Bay 4 CNC Cell Safety & Tool Calibration', 'Henrik Lindqvist', 88, 2, 'major', 'in_progress', 'Missing bilingual torque verification tag on Shift B spare spindle.'),
  (3, 2, 'Joint Commission · Infection Control QA', 'ICU Sepsis Protocol Simulation Lab', 'Dr. Samuel Cho', 98, 0, 'minor', 'verified', 'Automated crash-cart checklist telemetry verified cleanly.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO production_sops (id, institution_id, code, title, version, field, acknowledged_count, required_count, status)
VALUES
  (1, 1, 'SOP-SRE-014', 'Zero-Downtime Database Failover & Canary Release Runbook', 'v3.2', 'Engineering, Cloud & AI', 42, 44, 'published'),
  (2, 3, 'SOP-MFG-208', 'CNC 5-Axis Lockout-Tagout (LOTO) & First-Article QC Gate', 'v4.0', 'Manufacturing & Production Ops', 21, 21, 'published'),
  (3, 2, 'SOP-CLN-109', '1-Hour Sepsis Bundle Escalation & Sterile Tray Protocol', 'v2.4', 'Healthcare & Clinical Safety', 25, 26, 'published')
ON CONFLICT (id) DO NOTHING;

INSERT INTO operator_certifications (id, institution_id, trainee_name, asset_name, permit_code, safety_level, expires_at, status)
VALUES
  (1, 3, 'Lucas Meyer', 'Haas UMC-750 5-Axis CNC Cell #4', 'OPS-CNC-409', 'Tier 3 Unrestricted', NOW() + INTERVAL '180 days', 'authorized'),
  (2, 1, 'Alex Rivera', 'Production Kubernetes Cluster & Secrets Vault', 'OPS-K8S-112', 'Principal Release Approver', NOW() + INTERVAL '120 days', 'authorized'),
  (3, 2, 'David Chen', 'ICU Telemetry & Automated Defibrillator Bay', 'OPS-CLN-882', 'Clinical Responder Tier 2', NOW() + INTERVAL '90 days', 'authorized')
ON CONFLICT (id) DO NOTHING;

INSERT INTO production_gates (id, institution_id, line_or_service, shift_or_window, crew_trained_pct, qc_score, open_incidents, gate_status, signed_off_by)
VALUES
  (1, 1, 'Q1 Payments Core Release v4.12', 'Window A · US-West', 96, 96, 0, 'cleared', 'Claire Okafor'),
  (2, 3, 'Detroit Aerospace Turbine Bay 4 (Shift B)', 'Night Shift 22:00-06:00', 91, 88, 1, 'hold_capa', 'Pending QA Sign-off'),
  (3, 2, 'Boston Surgical Sim Ward Wing C', 'Day Shift 07:00-19:00', 100, 98, 0, 'cleared', 'Dr. Samuel Cho')
ON CONFLICT (id) DO NOTHING;

SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 1));
SELECT setval('institutions_id_seq', COALESCE((SELECT MAX(id) FROM institutions), 1));
SELECT setval('courses_id_seq', COALESCE((SELECT MAX(id) FROM courses), 1));
SELECT setval('course_modules_id_seq', COALESCE((SELECT MAX(id) FROM course_modules), 1));
SELECT setval('course_lessons_id_seq', COALESCE((SELECT MAX(id) FROM course_lessons), 1));
SELECT setval('consultations_id_seq', COALESCE((SELECT MAX(id) FROM consultations), 1));
SELECT setval('training_activities_id_seq', COALESCE((SELECT MAX(id) FROM training_activities), 1));
SELECT setval('quality_audits_id_seq', COALESCE((SELECT MAX(id) FROM quality_audits), 1));

COMMIT;
