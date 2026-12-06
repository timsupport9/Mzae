import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'expert' | 'learner' | 'institution';
  status: 'active' | 'pending' | 'suspended' | 'rejected';
  phone?: string;
  avatar?: string;
  timezone?: string;
  theme?: 'light' | 'dark';
  intent?: 'learn' | 'consult' | 'both';
  specialization?: string;
  hourly_rate?: number;
  bio?: string;
  average_rating?: number;
  total_earnings?: number;
  verified_badge?: boolean;
  is_online?: boolean;
  instant_available?: boolean;
  response_time_minutes?: number;
  completion_rate?: number;
  institution_id?: number;
  institution_name?: string;
  institution_role?: 'operations_manager' | 'coordinator' | 'instructor' | 'viewer';
  permissions?: Record<string, boolean>;
  department?: string;
  job_title?: string;
  employee_id?: string;
  cost_centre?: string;
  campus_id?: number;
  at_risk?: boolean;
  accessibility_notes?: string;
  internal_notes?: string;
  lifecycle_status?: string;
  domain_category?: string;
  subfields?: string[];
  languages?: string[];
  decision_frameworks?: string[];
  credentials?: string[];
  accommodations?: {
    dyslexia_font?: boolean;
    extended_time_pct?: number;
    captions_required?: boolean;
    high_contrast?: boolean;
    study_reminders?: boolean;
  };
  created_at: string;
  last_login_at?: string;
}

export interface ExpertHubDB {
  nextId: number;
  users: UserRecord[];
  sessions: Record<string, { userId: number; refresh: string; createdAt: number }>;
  resetTokens: Record<string, { email: string; expiresAt: number }>;
  setupTokens: Record<string, { email: string; name: string }>;
  institutions: any[];
  campuses: any[];
  programmes: any[];
  programmeModules: any[];
  cohorts: any[];
  cohortWaitlist: any[];
  institutionEnrollments: any[];
  institutionSessions: any[];
  sessionAttendance: any[];
  institutionMaterials: any[];
  assessments: any[];
  assessmentSubmissions: any[];
  questionBank: any[];
  projects: any[];
  projectSubmissions: any[];
  proctorSessions: any[];
  proctorFlags: any[];
  institutionCertificates: any[];
  institutionSkills: any[];
  skillAssessments: any[];
  complianceRules: any[];
  complianceRuns: any[];
  institutionApprovals: any[];
  institutionLearningPaths: any[];
  learningPathSteps: any[];
  orgUnits: any[];
  budgets: any[];
  budgetTransactions: any[];
  instructorContracts: any[];
  instructorRequests: any[];
  wellnessScores: any[];
  wellnessAlerts: any[];
  successionAssignments: any[];
  announcements: any[];
  reportTemplates: any[];
  scheduledReports: any[];
  reportDefinitions: any[];
  apiKeys: any[];
  webhooks: any[];
  ssoConfigs: Record<number, any>;
  institutionBranding: Record<number, any>;
  institutionSettings: Record<number, any>;
  traineeImports: any[];
  courses: any[];
  courseModules: any[];
  courseLessons: any[];
  lessonProgress: any[];
  lessonNotes: any[];
  lessonQuestions: any[];
  courseDiscussions: any[];
  enrollments: any[];
  courseReviews: any[];
  wishlists: any[];
  coursePaths: any[];
  courseBundles: any[];
  userRefunds: any[];
  userXP: Record<number, { xp: number; current_streak: number; longest_streak: number; last_active: string }>;
  userBadges: any[];
  userCertificates: any[];
  watchHistory: any[];
  consultations: any[];
  consultationMessages: any[];
  consultationSlots: any[];
  consultationTiers: any[];
  consultationPackages: any[];
  userPackages: any[];
  consultationDisputes: any[];
  userShortlists: any[];
  expertAvailability: Record<number, any[]>;
  expertTimeOff: any[];
  expertPortfolio: any[];
  expertQuestions: any[];
  events: any[];
  eventRegistrations: any[];
  wallets: Record<number, { balance: number; ledger: any[] }>;
  transactions: any[];
  payouts: any[];
  coupons: any[];
  claims: any[];
  tickets: any[];
  reviews: any[];
  notifications: any[];
  auditLogs: any[];
  platformSettings: Record<string, string>;
  courseFlashcards: any[];
  assignmentSubmissions: any[];
  courseDiagnostics: any[];
  lessonBookmarks: any[];
  studyPlans: Record<number, any>;
  studyGroups: any[];
  learningSupportRequests: any[];
  consultationActionItems: any[];
  consultationMatrices: Record<number, any>;
  trainingActivities: any[];
  performanceReviews: any[];
  qualityAudits: any[];
  productionSops: any[];
  operatorCertifications: any[];
  productionGates: any[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'experthub-db.json');

export function hashPassword(password: string): string {
  const salt = 'experthub-v2-salt';
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function isoOffset(daysOffset: number, hoursOffset = 0): string {
  const d = new Date(Date.now() + daysOffset * 86400000 + hoursOffset * 3600000);
  return d.toISOString();
}

function createSeedDatabase(): ExpertHubDB {
  const adminPass = hashPassword('admin123');
  const expertPass = hashPassword('expert123');
  const learnerPass = hashPassword('learner123');
  const opsPass = hashPassword('ops123');

  const users: UserRecord[] = [
    {
      id: 1,
      name: 'Elena Vance',
      email: 'admin@platform.com',
      password_hash: adminPass,
      role: 'admin',
      status: 'active',
      phone: '+1 415 555 0100',
      timezone: 'UTC',
      theme: 'light',
      created_at: isoOffset(-180),
      last_login_at: isoOffset(-1),
    },
    {
      id: 2,
      name: 'Dr. Sarah Kimani',
      email: 'expert@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      phone: '+254 712 345 678',
      timezone: 'UTC',
      avatar: '/src/assets/images/expert_portrait_one_1796570631672.jpg',
      specialization: 'Distributed Systems & Applied AI',
      hourly_rate: 120,
      bio: 'Former Principal Systems Architect with 14 years building fault-tolerant fintech infrastructure and mentoring engineering leads.',
      average_rating: 4.9,
      total_earnings: 14850,
      verified_badge: true,
      is_online: true,
      instant_available: true,
      response_time_minutes: 12,
      completion_rate: 98,
      domain_category: 'Technology & AI',
      subfields: ['Distributed Systems', 'Applied AI', 'System Architecture', 'Engineering Leadership'],
      languages: ['English', 'Swahili'],
      decision_frameworks: ['RFC Trade-Off Matrix', 'Build vs Buy Analysis', 'Multi-Region Disaster Recovery'],
      credentials: ['PhD Computer Science', 'Former Principal Architect'],
      created_at: isoOffset(-150),
      last_login_at: isoOffset(0, -2),
    },
    {
      id: 3,
      name: 'Marcus Sterling',
      email: 'marcus.sterling@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      phone: '+44 20 7946 0912',
      timezone: 'Europe/London',
      specialization: 'Enterprise Cloud Security & Risk Governance',
      hourly_rate: 145,
      bio: 'CISSP & CISM advisor guiding regulated enterprises through ISO 27001, SOC2 Type II, and zero-trust migrations.',
      average_rating: 4.8,
      total_earnings: 9640,
      verified_badge: true,
      is_online: true,
      instant_available: false,
      response_time_minutes: 25,
      completion_rate: 96,
      domain_category: 'Legal & Compliance',
      subfields: ['Cybersecurity', 'SOC2 / ISO 27001', 'AI Governance', 'Vendor Risk'],
      languages: ['English'],
      decision_frameworks: ['NIST Risk Scoring', 'Zero-Trust Readiness Audit', 'Incident Command Triage'],
      credentials: ['CISSP', 'CISM', 'ISO Lead Auditor'],
      created_at: isoOffset(-120),
      last_login_at: isoOffset(-1),
    },
    {
      id: 4,
      name: 'Priya Nair',
      email: 'priya.nair@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      phone: '+1 212 555 0194',
      timezone: 'America/New_York',
      specialization: 'Business Strategy, GTM & Executive Decisions',
      hourly_rate: 130,
      bio: 'VP of Product alumnus advising founders and executives on pricing architecture, market expansion, and board decisions.',
      average_rating: 4.95,
      total_earnings: 11200,
      verified_badge: true,
      is_online: false,
      instant_available: true,
      response_time_minutes: 18,
      completion_rate: 99,
      domain_category: 'Business & Entrepreneurship',
      subfields: ['Product Strategy', 'SaaS Pricing', 'Fundraising', 'Org Scaling'],
      languages: ['English', 'Hindi'],
      decision_frameworks: ['Expected Value Scenario Tree', 'RICE Prioritization', 'Pricing Elasticity Model'],
      credentials: ['MBA Wharton', '2x Venture-Backed VP Product'],
      created_at: isoOffset(-110),
      last_login_at: isoOffset(-2),
    },
    {
      id: 5,
      name: 'Alex Rivera',
      email: 'learner@platform.com',
      password_hash: learnerPass,
      role: 'learner',
      status: 'active',
      phone: '+1 312 555 0144',
      timezone: 'UTC',
      intent: 'both',
      department: 'Platform Engineering',
      job_title: 'Senior Software Engineer',
      employee_id: 'EMP-1042',
      cost_centre: 'CC-ENG',
      institution_id: 1,
      campus_id: 1,
      lifecycle_status: 'active',
      created_at: isoOffset(-95),
      last_login_at: isoOffset(0, -1),
    },
    {
      id: 6,
      name: 'Claire Okafor',
      email: 'ops@acme.com',
      password_hash: opsPass,
      role: 'institution',
      status: 'active',
      phone: '+1 650 555 0171',
      timezone: 'UTC',
      institution_id: 1,
      institution_name: 'Acme Corp Academy',
      institution_role: 'operations_manager',
      permissions: {
        manage_programmes: true,
        manage_cohorts: true,
        manage_trainees: true,
        manage_assessments: true,
        issue_certificates: true,
        view_reports: true,
        manage_branding: true,
        manage_team: true,
      },
      created_at: isoOffset(-140),
      last_login_at: isoOffset(0, -3),
    },
    {
      id: 7,
      name: 'David Chen',
      email: 'david.chen@acme.com',
      password_hash: learnerPass,
      role: 'learner',
      status: 'active',
      department: 'Cloud Infrastructure',
      job_title: 'Site Reliability Engineer',
      employee_id: 'EMP-1088',
      cost_centre: 'CC-INFRA',
      institution_id: 1,
      campus_id: 1,
      lifecycle_status: 'active',
      at_risk: false,
      created_at: isoOffset(-80),
      last_login_at: isoOffset(-1),
    },
    {
      id: 8,
      name: 'Fatima Al-Mansoor',
      email: 'fatima@acme.com',
      password_hash: learnerPass,
      role: 'learner',
      status: 'active',
      department: 'Security & Risk',
      job_title: 'Compliance Analyst',
      employee_id: 'EMP-1103',
      cost_centre: 'CC-SEC',
      institution_id: 1,
      campus_id: 2,
      lifecycle_status: 'active',
      at_risk: true,
      accessibility_notes: 'Prefers captioned recorded sessions and +25% exam timer accommodation.',
      internal_notes: 'Missed last 2 live check-ins due to regional audit cycle.',
      created_at: isoOffset(-75),
      last_login_at: isoOffset(-6),
    },
    {
      id: 9,
      name: 'Lucas Meyer',
      email: 'lucas.meyer@acme.com',
      password_hash: learnerPass,
      role: 'learner',
      status: 'active',
      department: 'Data Analytics',
      job_title: 'BI Developer',
      employee_id: 'EMP-1140',
      cost_centre: 'CC-DATA',
      institution_id: 1,
      campus_id: 2,
      lifecycle_status: 'completed',
      created_at: isoOffset(-90),
      last_login_at: isoOffset(-1),
    },
    {
      id: 10,
      name: 'Nadia Lindqvist',
      email: 'nadia.lindqvist@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'pending',
      phone: '+46 8 501 234 55',
      specialization: 'Quantitative Risk & Financial Modeling',
      hourly_rate: 160,
      bio: 'PhD in Financial Mathematics seeking verification to lead executive risk workshops.',
      average_rating: 0,
      total_earnings: 0,
      verified_badge: false,
      created_at: isoOffset(-2),
    },
    {
      id: 11,
      name: 'Jordan Patel',
      email: 'coord@acme.com',
      password_hash: opsPass,
      role: 'institution',
      status: 'active',
      institution_id: 1,
      institution_name: 'Acme Corp Academy',
      institution_role: 'coordinator',
      permissions: {
        manage_programmes: true,
        manage_cohorts: true,
        manage_trainees: true,
        manage_assessments: false,
        issue_certificates: false,
        view_reports: true,
        manage_branding: false,
        manage_team: false,
      },
      created_at: isoOffset(-60),
      last_login_at: isoOffset(-2),
    },
    {
      id: 12,
      name: 'Dr. Amara Osei',
      email: 'amara.osei@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'UTC',
      specialization: 'Career Transitions, Executive Coaching & Compensation Negotiation',
      hourly_rate: 115,
      bio: 'Former VP of Global Talent helping professionals navigate leadership promotions, career pivots, layoff recovery, and equity negotiations.',
      average_rating: 4.94,
      total_earnings: 8400,
      verified_badge: true,
      is_online: true,
      instant_available: true,
      response_time_minutes: 14,
      completion_rate: 99,
      domain_category: 'Career & Leadership',
      subfields: ['Career Pivot', 'Offer Negotiation', 'Executive Presence', 'Promotion Readiness'],
      languages: ['English', 'French'],
      decision_frameworks: ['2-Year Career Horizon Map', 'Total Comp Trade-Off Matrix', '90-Day Role Transition Plan'],
      credentials: ['ICF Master Certified Coach', 'EdD Organizational Leadership'],
      created_at: isoOffset(-55),
    },
    {
      id: 13,
      name: 'Julian Vance, CFA',
      email: 'julian.vance@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'America/New_York',
      specialization: 'Personal Wealth Planning, Retirement & Tax-Efficient Decisions',
      hourly_rate: 150,
      bio: 'Fiduciary financial strategist advising individuals and families on asset allocation, home-buying vs renting, equity liquidity, and retirement.',
      average_rating: 4.91,
      total_earnings: 12300,
      verified_badge: true,
      is_online: true,
      instant_available: false,
      response_time_minutes: 22,
      completion_rate: 97,
      domain_category: 'Finance & Wealth',
      subfields: ['Portfolio Strategy', 'Major Purchase Math', 'Tax Planning', 'Debt Paydown'],
      languages: ['English'],
      decision_frameworks: ['Monte Carlo Runway Stress-Test', 'Liquidity vs Growth Scoring', 'Tax-Bracket Optimization'],
      credentials: ['CFA Charterholder', 'CFP Fiduciary'],
      created_at: isoOffset(-50),
    },
    {
      id: 14,
      name: 'Dr. Mei-Ling Zhou, MD',
      email: 'meiling.zhou@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'America/Los_Angeles',
      specialization: 'Preventive Health, Medical Second Opinions & Sleep/Longevity',
      hourly_rate: 165,
      bio: 'Board-certified internal medicine physician offering structured decision support to understand complex diagnoses, treatment options, and lifestyle habits.',
      average_rating: 4.96,
      total_earnings: 9900,
      verified_badge: true,
      is_online: false,
      instant_available: true,
      response_time_minutes: 20,
      completion_rate: 99,
      domain_category: 'Health & Wellness',
      subfields: ['Care Pathway Clarity', 'Preventive Diagnostics', 'Stress & Burnout Recovery', 'Sleep Architecture'],
      languages: ['English', 'Mandarin'],
      decision_frameworks: ['Benefit-vs-Risk Clinical Matrix', 'Doctor Visit Question Prep', 'Biomarker Action Plan'],
      credentials: ['MD Johns Hopkins', 'MPH Public Health'],
      created_at: isoOffset(-48),
    },
    {
      id: 15,
      name: 'Elena Rostova, JD',
      email: 'elena.rostova@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'Europe/Berlin',
      specialization: 'Contracts, Intellectual Property, Employment & Relocation Law',
      hourly_rate: 175,
      bio: 'Cross-border legal strategist helping individuals and founders evaluate employment agreements, visa pathways, founder equity splits, and commercial leases.',
      average_rating: 4.89,
      total_earnings: 10800,
      verified_badge: true,
      is_online: true,
      instant_available: false,
      response_time_minutes: 30,
      completion_rate: 97,
      domain_category: 'Legal & Compliance',
      subfields: ['Employment Contracts', 'Founder Agreements', 'Visa & Relocation', 'IP Protection'],
      languages: ['English', 'German', 'Spanish'],
      decision_frameworks: ['Clause Risk Heatmap', 'Jurisdiction Comparison Grid', 'Negotiation Redline Brief'],
      credentials: ['JD Columbia Law', 'EU & US Bar Admitted'],
      created_at: isoOffset(-44),
    },
    {
      id: 16,
      name: 'Dr. Mateo Alvarez, PsyD',
      email: 'mateo.alvarez@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'America/Chicago',
      specialization: 'Major Life Decisions, Relationship Dynamics & Mental Resilience',
      hourly_rate: 110,
      bio: 'Behavioral decision psychologist helping adults navigate relocation choices, relationship alignment, caregiver balance, and overcoming decision paralysis.',
      average_rating: 4.97,
      total_earnings: 7650,
      verified_badge: true,
      is_online: true,
      instant_available: true,
      response_time_minutes: 10,
      completion_rate: 99,
      domain_category: 'Life, Mindset & Relationships',
      subfields: ['Decision Paralysis', 'Couples & Family Alignment', 'Work-Life Boundaries', 'Confidence & Clarity'],
      languages: ['English', 'Spanish'],
      decision_frameworks: ['Values-Aligned Choice Compass', 'Regret Minimization Framework', 'Boundary Setting Script'],
      credentials: ['PsyD Clinical Psychology', 'Certified Mediator'],
      created_at: isoOffset(-42),
    },
    {
      id: 17,
      name: 'Prof. Hannah Abbott, PhD',
      email: 'hannah.abbott@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'Europe/London',
      specialization: 'University Admissions, Fellowships, Study Strategy & Learning Coaching',
      hourly_rate: 95,
      bio: 'Academic dean & learning scientist guiding graduate applicants, scholarship finalists, and adult learners overcoming exam anxiety and study blocks.',
      average_rating: 4.92,
      total_earnings: 6420,
      verified_badge: true,
      is_online: true,
      instant_available: true,
      response_time_minutes: 15,
      completion_rate: 98,
      domain_category: 'Education & Admissions',
      subfields: ['Graduate Admissions', 'Scholarship Essays', 'Study Habits & Memory', 'Dissertation Guidance'],
      languages: ['English'],
      decision_frameworks: ['Program ROI & Fit Scorecard', 'Spaced Repetition Study Blueprint', 'Research Proposal Critique'],
      credentials: ['PhD Cognitive Science', 'Former Admissions Chair'],
      created_at: isoOffset(-38),
    },
    {
      id: 18,
      name: 'Devon Brooks',
      email: 'devon.brooks@platform.com',
      password_hash: expertPass,
      role: 'expert',
      status: 'active',
      timezone: 'America/Denver',
      specialization: 'Real Estate Acquisition, City Relocation & Lifestyle Trade-Offs',
      hourly_rate: 105,
      bio: 'Independent real estate & global relocation advisor providing unbiased buy-vs-rent math, neighborhood due diligence, and multi-city move checklists.',
      average_rating: 4.86,
      total_earnings: 5900,
      verified_badge: true,
      is_online: false,
      instant_available: false,
      response_time_minutes: 28,
      completion_rate: 96,
      domain_category: 'Real Estate & Relocation',
      subfields: ['Buy vs Rent Analysis', 'International Relocation', 'Cost-of-Living Modeling', 'Property Inspection Prep'],
      languages: ['English'],
      decision_frameworks: ['5-Year Total Housing Cost Calculator', 'Neighborhood Fit Rubric', 'Relocation Timeline Checklist'],
      credentials: ['Licensed Real Estate Analyst', 'Global Mobility Specialist'],
      created_at: isoOffset(-34),
    },
  ];

  const institutions = [
    {
      id: 1,
      name: 'Acme Corp Academy',
      type: 'corporate',
      sector: 'Corporate & Enterprise',
      training_field: 'Engineering, Cloud & AI',
      industry: 'Enterprise Software & FinTech',
      contact_email: 'academy@acme.com',
      contact_phone: '+1 650 555 0170',
      address: '440 Terry Ave N, Seattle, WA 98109',
      ops_manager_id: 6,
      ops_manager_name: 'Claire Okafor',
      ops_manager_email: 'ops@acme.com',
      programme_count: 3,
      accreditation: 'ISO 21001 · SOC2 Type II',
      status: 'active',
      created_at: isoOffset(-140),
    },
    {
      id: 2,
      name: 'NovaHealth Clinical Institute',
      type: 'hospital',
      sector: 'Hospitals & Healthcare Systems',
      training_field: 'Healthcare & Clinical Safety',
      industry: 'Healthcare & Life Sciences',
      contact_email: 'training@novahealth.org',
      contact_phone: '+1 617 555 0122',
      address: '210 Longwood Ave, Boston, MA 02115',
      ops_manager_name: 'Dr. Samuel Cho',
      ops_manager_email: 'scho@novahealth.org',
      programme_count: 3,
      accreditation: 'ACGME · Joint Commission',
      status: 'active',
      created_at: isoOffset(-95),
    },
    {
      id: 3,
      name: 'Apex Precision Manufacturing Academy',
      type: 'manufacturing',
      sector: 'Manufacturing & Industrial Plants',
      training_field: 'Manufacturing & Production Ops',
      industry: 'Aerospace & Precision Tooling',
      contact_email: 'qa-training@apexplant.io',
      contact_phone: '+1 313 555 0198',
      address: '8900 Industrial Pkwy, Detroit, MI 48201',
      ops_manager_name: 'Henrik Lindqvist',
      ops_manager_email: 'hlindqvist@apexplant.io',
      programme_count: 2,
      accreditation: 'ISO 9001 · OSHA VPP Star',
      status: 'active',
      created_at: isoOffset(-80),
    },
    {
      id: 4,
      name: 'Meridian Polytechnic & Trades',
      type: 'university',
      sector: 'Universities & Colleges',
      training_field: 'Education, Pedagogy & Trades',
      industry: 'Higher Education & Apprenticeships',
      contact_email: 'dean@meridianpoly.edu',
      contact_phone: '+44 20 7946 0442',
      address: '14 Regent Quadrangle, Manchester, UK',
      ops_manager_name: 'Prof. Amara Mensah',
      ops_manager_email: 'amensah@meridianpoly.edu',
      programme_count: 2,
      accreditation: 'QAA · City & Guilds',
      status: 'active',
      created_at: isoOffset(-72),
    },
    {
      id: 5,
      name: 'Metro Civil Service & Emergency Institute',
      type: 'government',
      sector: 'Government & Public Sector',
      training_field: 'Law, Ethics & Regulatory Compliance',
      industry: 'Municipal Governance & Emergency Ops',
      contact_email: 'readiness@metrocivil.gov',
      contact_phone: '+1 202 555 0144',
      address: '300 Constitution Plaza, Washington, DC',
      ops_manager_name: 'Director Evelyn Brooks',
      ops_manager_email: 'ebrooks@metrocivil.gov',
      programme_count: 2,
      accreditation: 'FEMA NIMS · Public Audit Board',
      status: 'active',
      created_at: isoOffset(-60),
    },
    {
      id: 6,
      name: 'CivicHope Life & Community Foundation',
      type: 'ngo',
      sector: 'NGOs & Community Life Institutes',
      training_field: 'Life Skills, Wellness & Community',
      industry: 'Humanitarian, Financial Literacy & Wellness',
      contact_email: 'programs@civichope.org',
      contact_phone: '+254 20 555 0183',
      address: '52 Valley Arcade, Nairobi',
      ops_manager_name: 'Grace Wanjiku',
      ops_manager_email: 'gwanjiku@civichope.org',
      programme_count: 2,
      accreditation: 'Sphere Humanitarian Standard',
      status: 'active',
      created_at: isoOffset(-48),
    },
  ];

  const campuses = [
    {
      id: 1,
      institution_id: 1,
      name: 'Seattle Headquarters',
      type: 'main',
      address: '440 Terry Ave N, Seattle, WA',
      contact_phone: '+1 206 555 0140',
      manager_name: 'Claire Okafor',
      capacity: 120,
      trainee_count: 42,
      programme_count: 3,
      sessions_per_month: 18,
      status: 'active',
      is_main: true,
    },
    {
      id: 2,
      institution_id: 1,
      name: 'London EMEA Hub',
      type: 'branch',
      address: '25 Bishopsgate, London EC2N 4BQ',
      contact_phone: '+44 20 7946 0881',
      manager_name: 'Jordan Patel',
      capacity: 80,
      trainee_count: 29,
      programme_count: 2,
      sessions_per_month: 11,
      status: 'active',
      is_main: false,
    },
  ];

  const programmes = [
    {
      id: 1,
      institution_id: 1,
      title: 'Cloud Security & Zero-Trust Engineering',
      description: 'Twelve-week enterprise architecture programme covering IAM, Kubernetes hardening, and automated compliance auditing.',
      category: 'Security',
      delivery_mode: 'hybrid',
      level: 'advanced',
      status: 'active',
      start_date: isoOffset(-30),
      end_date: isoOffset(60),
      capacity: 40,
      enrolled_count: 28,
      duration_hours: 48,
      cost_per_seat: 850,
      trainer_cost: 6400,
      materials_cost: 1200,
      accreditation_body: 'Cloud Security Alliance',
      cpd_points: 24,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
    {
      id: 2,
      institution_id: 1,
      title: 'Distributed Systems Reliability Bootcamp',
      description: 'Hands-on SRE training covering observability, incident command, chaos engineering, and SLA budgeting.',
      category: 'Engineering',
      delivery_mode: 'online',
      level: 'intermediate',
      status: 'active',
      start_date: isoOffset(-15),
      end_date: isoOffset(45),
      capacity: 35,
      enrolled_count: 31,
      duration_hours: 36,
      cost_per_seat: 650,
      trainer_cost: 4800,
      materials_cost: 800,
      accreditation_body: 'Acme Engineering Guild',
      cpd_points: 18,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
    {
      id: 3,
      institution_id: 1,
      title: 'AI Governance & Regulatory Readiness',
      description: 'Executive compliance curriculum focused on EU AI Act, model auditability, and risk controls.',
      category: 'Governance',
      delivery_mode: 'self_paced',
      level: 'beginner',
      status: 'active',
      start_date: isoOffset(-5),
      end_date: isoOffset(90),
      capacity: 60,
      enrolled_count: 24,
      duration_hours: 16,
      cost_per_seat: 320,
      trainer_cost: 2200,
      materials_cost: 450,
      accreditation_body: 'Global Risk Council',
      cpd_points: 10,
      prerequisite_programme_id: 1,
      prerequisite_title: 'Cloud Security & Zero-Trust Engineering',
    },
    {
      id: 4,
      institution_id: 2,
      title: 'ICU Sepsis Protocol & ACLS Recertification',
      description: 'Simulation ward drills, airway management, triage escalation, and clinical sterile field QC.',
      category: 'Healthcare & Clinical Safety',
      delivery_mode: 'hybrid',
      level: 'advanced',
      status: 'active',
      start_date: isoOffset(-20),
      end_date: isoOffset(50),
      capacity: 30,
      enrolled_count: 26,
      duration_hours: 32,
      cost_per_seat: 540,
      trainer_cost: 4200,
      materials_cost: 900,
      accreditation_body: 'AHA & Joint Commission',
      cpd_points: 20,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
    {
      id: 5,
      institution_id: 3,
      title: 'Six Sigma Black Belt & CNC Line Quality Control',
      description: 'SPC control charts, Zero-Defect tolerance inspection, LOTO machine safety, and lean cell production.',
      category: 'Manufacturing & Production Ops',
      delivery_mode: 'in_person',
      level: 'intermediate',
      status: 'active',
      start_date: isoOffset(-18),
      end_date: isoOffset(42),
      capacity: 24,
      enrolled_count: 21,
      duration_hours: 44,
      cost_per_seat: 720,
      trainer_cost: 5100,
      materials_cost: 1600,
      accreditation_body: 'ASQ & ISO 9001 Board',
      cpd_points: 22,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
    {
      id: 6,
      institution_id: 4,
      title: 'Renewable Solar Microgrid & Electrical Apprenticeship',
      description: 'Vocational practical bench wiring, inverter commissioning, NEC code compliance, and field safety.',
      category: 'Agriculture, Climate & Energy',
      delivery_mode: 'hybrid',
      level: 'intermediate',
      status: 'active',
      start_date: isoOffset(-12),
      end_date: isoOffset(75),
      capacity: 32,
      enrolled_count: 29,
      duration_hours: 60,
      cost_per_seat: 480,
      trainer_cost: 3900,
      materials_cost: 1450,
      accreditation_body: 'NABCEP & City & Guilds',
      cpd_points: 28,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
    {
      id: 7,
      institution_id: 5,
      title: 'Public Procurement Ethics & Crisis Logistics Drill',
      description: 'Municipal emergency dispatch, regulatory procurement transparency, and multi-agency command.',
      category: 'Law, Ethics & Regulatory Compliance',
      delivery_mode: 'hybrid',
      level: 'intermediate',
      status: 'active',
      start_date: isoOffset(-9),
      end_date: isoOffset(60),
      capacity: 45,
      enrolled_count: 37,
      duration_hours: 24,
      cost_per_seat: 290,
      trainer_cost: 2800,
      materials_cost: 500,
      accreditation_body: 'FEMA NIMS',
      cpd_points: 14,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
    {
      id: 8,
      institution_id: 6,
      title: 'Household Financial Resilience, Trauma Support & Youth Mentorship',
      description: 'Community educator certification covering debt literacy, psychological first aid, and family counseling.',
      category: 'Life Skills, Wellness & Community',
      delivery_mode: 'online',
      level: 'beginner',
      status: 'active',
      start_date: isoOffset(-7),
      end_date: isoOffset(80),
      capacity: 80,
      enrolled_count: 64,
      duration_hours: 20,
      cost_per_seat: 140,
      trainer_cost: 1600,
      materials_cost: 350,
      accreditation_body: 'Sphere Humanitarian Standard',
      cpd_points: 12,
      prerequisite_programme_id: null,
      prerequisite_title: null,
    },
  ];

  const programmeModules = [
    { id: 1, programme_id: 1, position: 1, title: 'Identity Boundaries & Federated SSO', duration_hours: 12, description: 'SAML 2.0, OIDC claims, and workload identity.' },
    { id: 2, programme_id: 1, position: 2, title: 'Container & Mesh Isolation', duration_hours: 18, description: 'Network policies, mTLS, and runtime policy enforcement.' },
    { id: 3, programme_id: 2, position: 1, title: 'Telemetry Pipelines & SLO Design', duration_hours: 14, description: 'Error budgets, OpenTelemetry traces, and burn-rate alerts.' },
  ];

  const cohorts = [
    {
      id: 1,
      institution_id: 1,
      programme_id: 1,
      programme_title: 'Cloud Security & Zero-Trust Engineering',
      name: 'Cohort Q4-Alpha',
      instructor_id: 3,
      instructor_name: 'Marcus Sterling',
      substitute_instructor_id: 2,
      start_date: isoOffset(-30),
      end_date: isoOffset(60),
      capacity: 25,
      trainee_count: 22,
      location: 'Seattle HQ / Zoom Room A',
      status: 'active',
    },
    {
      id: 2,
      institution_id: 1,
      programme_id: 2,
      programme_title: 'Distributed Systems Reliability Bootcamp',
      name: 'SRE Winter Wave',
      instructor_id: 2,
      instructor_name: 'Dr. Sarah Kimani',
      start_date: isoOffset(-15),
      end_date: isoOffset(45),
      capacity: 30,
      trainee_count: 27,
      location: 'Remote EMEA + US',
      status: 'active',
    },
  ];

  const cohortWaitlist = [
    { id: 1, cohort_id: 1, user_id: 9, name: 'Lucas Meyer', email: 'lucas.meyer@acme.com', position: 1, created_at: isoOffset(-2) },
  ];

  const institutionEnrollments = [
    {
      id: 1,
      institution_id: 1,
      user_id: 5,
      trainee_name: 'Alex Rivera',
      name: 'Alex Rivera',
      email: 'learner@platform.com',
      department: 'Platform Engineering',
      programme_id: 1,
      programme_title: 'Cloud Security & Zero-Trust Engineering',
      cohort_id: 1,
      cohort_name: 'Cohort Q4-Alpha',
      progress: 78,
      status: 'active',
      lifecycle_status: 'active',
      at_risk: false,
      campus_id: 1,
      enrolled_at: isoOffset(-28),
    },
    {
      id: 2,
      institution_id: 1,
      user_id: 7,
      trainee_name: 'David Chen',
      name: 'David Chen',
      email: 'david.chen@acme.com',
      department: 'Cloud Infrastructure',
      programme_id: 2,
      programme_title: 'Distributed Systems Reliability Bootcamp',
      cohort_id: 2,
      cohort_name: 'SRE Winter Wave',
      progress: 86,
      status: 'active',
      lifecycle_status: 'active',
      at_risk: false,
      campus_id: 1,
      enrolled_at: isoOffset(-15),
    },
    {
      id: 3,
      institution_id: 1,
      user_id: 8,
      trainee_name: 'Fatima Al-Mansoor',
      name: 'Fatima Al-Mansoor',
      email: 'fatima@acme.com',
      department: 'Security & Risk',
      programme_id: 1,
      programme_title: 'Cloud Security & Zero-Trust Engineering',
      cohort_id: 1,
      cohort_name: 'Cohort Q4-Alpha',
      progress: 34,
      status: 'active',
      lifecycle_status: 'active',
      at_risk: true,
      campus_id: 2,
      enrolled_at: isoOffset(-28),
    },
    {
      id: 4,
      institution_id: 1,
      user_id: 9,
      trainee_name: 'Lucas Meyer',
      name: 'Lucas Meyer',
      email: 'lucas.meyer@acme.com',
      department: 'Data Analytics',
      programme_id: 2,
      programme_title: 'Distributed Systems Reliability Bootcamp',
      cohort_id: 2,
      cohort_name: 'SRE Winter Wave',
      progress: 100,
      status: 'completed',
      lifecycle_status: 'certified',
      at_risk: false,
      campus_id: 2,
      enrolled_at: isoOffset(-45),
    },
  ];

  const institutionSessions = [
    {
      id: 1,
      institution_id: 1,
      title: 'Zero-Trust IAM Deep Dive',
      description: 'Hands-on policy design using OPA and federated OIDC providers.',
      cohort_id: 1,
      cohort_name: 'Cohort Q4-Alpha',
      instructor_id: 3,
      instructor_name: 'Marcus Sterling',
      scheduled_at: isoOffset(1, 3),
      duration_minutes: 90,
      mode: 'hybrid',
      location: 'Seattle HQ Room 4B',
      meeting_url: 'https://meet.jit.si/experthub-zero-trust-iam',
      status: 'scheduled',
      present_count: 0,
      total_count: 22,
    },
    {
      id: 2,
      institution_id: 1,
      title: 'Incident Command & Postmortem Lab',
      description: 'Live fire-drill simulation and blameless postmortem drafting.',
      cohort_id: 2,
      cohort_name: 'SRE Winter Wave',
      instructor_id: 2,
      instructor_name: 'Dr. Sarah Kimani',
      scheduled_at: isoOffset(3, 5),
      duration_minutes: 60,
      mode: 'online',
      meeting_url: 'https://meet.jit.si/experthub-sre-incident-lab',
      status: 'scheduled',
      present_count: 0,
      total_count: 27,
    },
    {
      id: 3,
      institution_id: 1,
      title: 'Service Mesh Encryption Foundations',
      description: 'Completed workshop on Istio mTLS certificates and rotation.',
      cohort_id: 1,
      cohort_name: 'Cohort Q4-Alpha',
      instructor_id: 3,
      instructor_name: 'Marcus Sterling',
      scheduled_at: isoOffset(-5),
      duration_minutes: 60,
      mode: 'hybrid',
      status: 'completed',
      present_count: 20,
      total_count: 22,
    },
  ];

  const sessionAttendance = [
    { session_id: 3, trainee_id: 5, status: 'present', excuse_reason: '' },
    { session_id: 3, trainee_id: 8, status: 'late', excuse_reason: 'Timezone overlap with audit call' },
  ];

  const institutionMaterials = [
    {
      id: 1,
      institution_id: 1,
      title: 'Zero-Trust Reference Architecture Blueprint (PDF)',
      cohort_id: 1,
      uploaded_by_name: 'Marcus Sterling',
      file_url: '/api/institution/materials/1/download',
      file_size: 2450120,
      created_at: isoOffset(-10),
    },
    {
      id: 2,
      institution_id: 1,
      title: 'SRE Error Budget Calculator Workbook',
      cohort_id: 2,
      uploaded_by_name: 'Dr. Sarah Kimani',
      file_url: '/api/institution/materials/2/download',
      file_size: 482300,
      created_at: isoOffset(-6),
    },
  ];

  const assessments = [
    {
      id: 1,
      institution_id: 1,
      title: 'IAM Policy & Token Security Exam',
      description: 'Practical evaluation of JWT validation, OAuth2 PKCE, and least-privilege IAM policies.',
      cohort_id: 1,
      cohort_name: 'Cohort Q4-Alpha',
      type: 'exam',
      weight: 40,
      pass_mark: 75,
      max_attempts: 2,
      time_limit_minutes: 60,
      due_date: isoOffset(7),
      status: 'active',
    },
    {
      id: 2,
      institution_id: 1,
      title: 'SLO Alerting & Burn-Rate Lab',
      description: 'Configure multi-window multi-burn-rate alerts for a simulated checkout service.',
      cohort_id: 2,
      cohort_name: 'SRE Winter Wave',
      type: 'practical',
      weight: 30,
      pass_mark: 70,
      max_attempts: 3,
      time_limit_minutes: 0,
      due_date: isoOffset(4),
      status: 'active',
    },
  ];

  const assessmentSubmissions = [
    { id: 1, assessment_id: 1, trainee_id: 5, trainee_name: 'Alex Rivera', submitted_at: isoOffset(-1), score: 88, passed: 1, feedback: 'Strong RBAC separation and clean token rotation flow.' },
    { id: 2, assessment_id: 1, trainee_id: 8, trainee_name: 'Fatima Al-Mansoor', submitted_at: isoOffset(-1), score: null, passed: null, feedback: '' },
  ];

  const questionBank = [
    {
      id: 1,
      institution_id: 1,
      question_text: 'Which OAuth 2.0 flow is recommended for public Single Page Applications without a client secret?',
      question_type: 'mcq',
      difficulty: 'medium',
      category: 'Security',
      points: 5,
      options: JSON.stringify(['Implicit Grant', 'Authorization Code with PKCE', 'Resource Owner Password', 'Client Credentials']),
      correct_answer: 'Authorization Code with PKCE',
      explanation: 'PKCE prevents authorization code interception attacks in public clients.',
      tags: 'oauth,iam,security',
    },
    {
      id: 2,
      institution_id: 1,
      question_text: 'An error budget of 0.1% over a 30-day window allows approximately how much downtime?',
      question_type: 'mcq',
      difficulty: 'easy',
      category: 'SRE',
      points: 3,
      options: JSON.stringify(['4.3 minutes', '43.2 minutes', '4.3 hours', '7.2 hours']),
      correct_answer: '43.2 minutes',
      explanation: '30 days = 43,200 minutes; 0.1% of 43,200 is 43.2 minutes.',
      tags: 'slo,sre,reliability',
    },
  ];

  const projects = [
    {
      id: 1,
      institution_id: 1,
      title: 'Zero-Trust Microservices Gateway Capstone',
      description: 'Architect and deploy an mTLS-authenticated API gateway with automated policy checks in CI.',
      cohort_id: 1,
      category: 'Architecture',
      max_score: 100,
      deadline: isoOffset(21),
      submissions_count: 14,
      status: 'active',
    },
    {
      id: 2,
      institution_id: 1,
      title: 'Multi-Region Failover GameDay',
      description: 'Execute a live database region evacuation under 120 seconds with zero data loss.',
      cohort_id: 2,
      category: 'Reliability',
      max_score: 100,
      deadline: isoOffset(18),
      submissions_count: 19,
      status: 'active',
    },
  ];

  const projectSubmissions = [
    { id: 1, project_id: 1, trainee_id: 5, trainee_name: 'Alex Rivera', repo_url: 'https://github.com/acme-academy/zt-gateway-alex', submitted_at: isoOffset(-2), score: 92, feedback: 'Clean Envoy policy config.' },
    { id: 2, project_id: 2, trainee_id: 7, trainee_name: 'David Chen', repo_url: 'https://github.com/acme-academy/failover-dchen', submitted_at: isoOffset(-1), score: null, feedback: '' },
  ];

  const proctorSessions = [
    {
      id: 1,
      institution_id: 1,
      exam_title: 'IAM Policy & Token Security Exam',
      trainee_id: 5,
      trainee_name: 'Alex Rivera',
      scheduled_at: isoOffset(-1),
      proctor_mode: 'ai',
      integrity_score: 96,
      status: 'completed',
      notes: 'No anomalies detected.',
    },
    {
      id: 2,
      institution_id: 1,
      exam_title: 'IAM Policy & Token Security Exam',
      trainee_id: 8,
      trainee_name: 'Fatima Al-Mansoor',
      scheduled_at: isoOffset(-1),
      proctor_mode: 'webcam',
      integrity_score: 64,
      status: 'completed',
      notes: 'Multiple tab-focus switches flagged for manual review.',
    },
  ];

  const proctorFlags = [
    {
      id: 1,
      session_id: 2,
      trainee_name: 'Fatima Al-Mansoor',
      flag_type: 'Window Focus Lost (x4)',
      flagged_at: isoOffset(-1),
      description: 'Browser focus left the exam window for 18 seconds during question 12.',
      resolved: false,
    },
  ];

  const institutionCertificates = [
    {
      id: 1,
      institution_id: 1,
      serial: 'EH-ACME-2026-8841',
      trainee_id: 9,
      trainee_name: 'Lucas Meyer',
      programme_id: 2,
      programme_title: 'Distributed Systems Reliability Bootcamp',
      title: 'Distributed Systems Reliability Bootcamp',
      awarding_body: 'Acme Engineering Guild',
      grade: 'Distinction',
      cpd_points: 18,
      issued_at: isoOffset(-10),
      expires_at: isoOffset(355),
      revoked: false,
      blockchain_hash: '0x9f3b8c71d204a5e8f1927c44b81a9e0411c8b3f9d2a7e158c0a1b2c3d4e5f601',
    },
    {
      id: 2,
      institution_id: 1,
      serial: 'EH-ACME-2025-4410',
      trainee_id: 5,
      trainee_name: 'Alex Rivera',
      programme_id: 1,
      programme_title: 'Cloud Security & Zero-Trust Engineering',
      title: 'Cloud Security Foundations',
      awarding_body: 'Cloud Security Alliance',
      grade: 'Merit',
      cpd_points: 12,
      issued_at: isoOffset(-320),
      expires_at: isoOffset(28),
      revoked: false,
      blockchain_hash: '0x4d1e2a90c87b12f3a8e945d2c1b098a765f4e3d2c1b0a9f8e7d6c5b4a3928172',
    },
  ];

  const institutionSkills = [
    { id: 1, institution_id: 1, name: 'Zero-Trust IAM', category: 'Security', description: 'Federated identity, RBAC/ABAC, and workload attestation.', target_level: 4 },
    { id: 2, institution_id: 1, name: 'Kubernetes Hardening', category: 'Infrastructure', description: 'Pod security standards, network policies, and runtime defense.', target_level: 4 },
    { id: 3, institution_id: 1, name: 'SLO & Observability', category: 'Reliability', description: 'OpenTelemetry tracing, error budgets, and alerting hygiene.', target_level: 3 },
    { id: 4, institution_id: 1, name: 'Incident Command', category: 'Operations', description: 'Triage leadership, comms, and blameless postmortems.', target_level: 3 },
  ];

  const skillAssessments = [
    { trainee_id: 5, skill_id: 1, level: 4 },
    { trainee_id: 5, skill_id: 2, level: 3 },
    { trainee_id: 5, skill_id: 3, level: 4 },
    { trainee_id: 5, skill_id: 4, level: 3 },
    { trainee_id: 7, skill_id: 1, level: 2 },
    { trainee_id: 7, skill_id: 2, level: 4 },
    { trainee_id: 7, skill_id: 3, level: 5 },
    { trainee_id: 7, skill_id: 4, level: 4 },
    { trainee_id: 8, skill_id: 1, level: 2 },
    { trainee_id: 8, skill_id: 2, level: 1 },
    { trainee_id: 8, skill_id: 3, level: 2 },
    { trainee_id: 8, skill_id: 4, level: 2 },
    { trainee_id: 9, skill_id: 1, level: 3 },
    { trainee_id: 9, skill_id: 2, level: 3 },
    { trainee_id: 9, skill_id: 3, level: 4 },
    { trainee_id: 9, skill_id: 4, level: 4 },
  ];

  const complianceRules = [
    {
      id: 1,
      institution_id: 1,
      title: 'Annual Zero-Trust Security Attestation',
      description: 'Mandatory security recertification for all engineering and platform teams.',
      programme_id: 1,
      programme_title: 'Cloud Security & Zero-Trust Engineering',
      target_department: 'All Engineering',
      recurrence_months: 12,
      mandatory: true,
      active: true,
    },
    {
      id: 2,
      institution_id: 1,
      title: 'AI Governance Orientation',
      description: 'Required orientation for product and risk analysts handling automated decision systems.',
      programme_id: 3,
      programme_title: 'AI Governance & Regulatory Readiness',
      target_department: 'Security & Risk',
      recurrence_months: 12,
      mandatory: true,
      active: true,
    },
  ];

  const complianceRuns = [
    { id: 1, institution_id: 1, run_name: 'Q4 Statutory Audit Check', started_at: isoOffset(-3), findings_count: 1, status: 'action_required' },
    { id: 2, institution_id: 1, run_name: 'Q3 Baseline Audit', started_at: isoOffset(-93), findings_count: 0, status: 'passed' },
  ];

  const institutionApprovals = [
    {
      id: 1,
      institution_id: 1,
      request_type: 'budget_increase',
      requested_by_name: 'Jordan Patel',
      current_step: 1,
      total_steps: 2,
      status: 'pending',
      details: 'Requesting +$4,500 for Q1 Cloud Security certification exam vouchers.',
      created_at: isoOffset(-1),
    },
    {
      id: 2,
      institution_id: 1,
      request_type: 'trainee_enrolment',
      requested_by_name: 'David Chen',
      current_step: 1,
      total_steps: 1,
      status: 'pending',
      details: 'Nomination for AI Governance & Regulatory Readiness track.',
      created_at: isoOffset(0, -5),
    },
  ];

  const institutionLearningPaths = [
    {
      id: 1,
      institution_id: 1,
      title: 'Principal Cloud Architect Track',
      description: 'Sequential credential path combining Zero-Trust Security, Distributed Reliability, and AI Governance.',
      active: true,
      badge_icon: 'fa-shield-halved',
      enrolled_count: 19,
      completion_rate: 68,
    },
  ];

  const learningPathSteps = [
    { id: 1, path_id: 1, position: 1, programme_id: 1, programme_title: 'Cloud Security & Zero-Trust Engineering' },
    { id: 2, path_id: 1, position: 2, programme_id: 2, programme_title: 'Distributed Systems Reliability Bootcamp' },
    { id: 3, path_id: 1, position: 3, programme_id: 3, programme_title: 'AI Governance & Regulatory Readiness' },
  ];

  const orgUnits = [
    { id: 1, institution_id: 1, name: 'Platform Engineering', unit_type: 'department', code: 'ENG-PLT', manager_id: 6, budget_amount: 28000, active: true },
    { id: 2, institution_id: 1, name: 'Security & Risk', unit_type: 'department', code: 'SEC-RSK', manager_id: 11, budget_amount: 22000, active: true },
    { id: 3, institution_id: 1, name: 'EMEA Delivery', unit_type: 'branch', code: 'EMEA-01', manager_id: 11, budget_amount: 15000, active: true },
  ];

  const budgets = [
    { id: 1, institution_id: 1, department: 'Platform Engineering', period: 'quarterly', allocated: 28000, spent: 19400 },
    { id: 2, institution_id: 1, department: 'Security & Risk', period: 'quarterly', allocated: 22000, spent: 18750 },
    { id: 3, institution_id: 1, department: 'Data Analytics', period: 'quarterly', allocated: 14000, spent: 6200 },
  ];

  const budgetTransactions = [
    { id: 1, budget_id: 1, department: 'Platform Engineering', description: 'Cohort SRE Winter Wave tuition seats (20)', amount: -13000, created_at: isoOffset(-15) },
    { id: 2, budget_id: 2, department: 'Security & Risk', description: 'Marcus Sterling advisory retainer', amount: -6400, created_at: isoOffset(-10) },
    { id: 3, budget_id: 1, department: 'Platform Engineering', description: 'Q4 budget allocation top-up', amount: 28000, created_at: isoOffset(-30) },
  ];

  const instructorContracts = [
    {
      id: 1,
      institution_id: 1,
      instructor_id: 3,
      instructor_name: 'Marcus Sterling',
      programme_id: 1,
      programme_title: 'Cloud Security & Zero-Trust Engineering',
      rate: 145,
      start_date: isoOffset(-30),
      end_date: isoOffset(60),
      status: 'active',
    },
    {
      id: 2,
      institution_id: 1,
      instructor_id: 2,
      instructor_name: 'Dr. Sarah Kimani',
      programme_id: 2,
      programme_title: 'Distributed Systems Reliability Bootcamp',
      rate: 120,
      start_date: isoOffset(-15),
      end_date: isoOffset(45),
      status: 'active',
    },
  ];

  const wellnessScores = [
    { trainee_id: 5, trainee_name: 'Alex Rivera', score: 88, risk_level: 'low', login_frequency: 94, attendance_score: 95, timeliness_score: 90, engagement_score: 82 },
    { trainee_id: 7, trainee_name: 'David Chen', score: 91, risk_level: 'low', login_frequency: 96, attendance_score: 92, timeliness_score: 94, engagement_score: 86 },
    { trainee_id: 8, trainee_name: 'Fatima Al-Mansoor', score: 48, risk_level: 'high', login_frequency: 42, attendance_score: 55, timeliness_score: 45, engagement_score: 50 },
    { trainee_id: 9, trainee_name: 'Lucas Meyer', score: 95, risk_level: 'low', login_frequency: 98, attendance_score: 100, timeliness_score: 96, engagement_score: 92 },
  ];

  const wellnessAlerts = [
    {
      id: 1,
      trainee_id: 8,
      trainee_name: 'Fatima Al-Mansoor',
      severity: 'high',
      score: 48,
      reason: '6-day login gap and falling behind Cohort Q4-Alpha pacing by 44%',
      created_at: isoOffset(-1),
      status: 'open',
    },
  ];

  const successionAssignments = [
    { trainee_id: 7, trainee_name: 'David Chen', box_code: 'star', performance: 'high', potential: 'high' },
    { trainee_id: 5, trainee_name: 'Alex Rivera', box_code: 'high_pot', performance: 'medium', potential: 'high' },
    { trainee_id: 9, trainee_name: 'Lucas Meyer', box_code: 'current_star', performance: 'high', potential: 'medium' },
    { trainee_id: 8, trainee_name: 'Fatima Al-Mansoor', box_code: 'inconsistent', performance: 'low', potential: 'medium' },
  ];

  const announcements = [
    {
      id: 1,
      institution_id: 1,
      title: 'Q4 Zero-Trust Practical Exam Window Open',
      body: 'All Cohort Q4-Alpha trainees must schedule their proctored practical assessment before Friday 18:00 UTC.',
      scope: 'cohort',
      priority: 'urgent',
      view_count: 21,
      created_at: isoOffset(-2),
    },
    {
      id: 2,
      institution_id: 1,
      title: 'New AI Governance Learning Track Live',
      body: 'Product and risk leads can now self-nominate for the 16-hour EU AI Act readiness curriculum.',
      scope: 'all',
      priority: 'important',
      view_count: 54,
      created_at: isoOffset(-7),
    },
  ];

  const reportDefinitions = [
    {
      id: 1,
      institution_id: 1,
      name: 'Monthly Executive L&D Scorecard',
      data_source: 'programme',
      columns: ['id', 'title', 'category', 'status', 'enrolled_count', 'capacity', 'avg_progress'],
      filters: { status: 'active' },
      created_at: isoOffset(-20),
    },
    {
      id: 2,
      institution_id: 1,
      name: 'Expiring Compliance Credentials (90d)',
      data_source: 'certificate',
      columns: ['serial', 'trainee_name', 'programme_title', 'issued_at', 'expires_at', 'cpd_points', 'status'],
      filters: {},
      created_at: isoOffset(-12),
    },
  ];

  const scheduledReports = [
    { id: 1, institution_id: 1, template_name: 'Weekly Executive L&D Scorecard', frequency: 'weekly', next_run_at: isoOffset(3), active: true },
  ];

  const apiKeys = [
    {
      id: 1,
      institution_id: 1,
      name: 'Workday HRIS Sync',
      prefix: 'eh_live_wkd92a',
      scopes: ['read:trainees', 'write:trainees', 'read:certificates'],
      last_used_at: isoOffset(0, -1),
      revoked: false,
    },
  ];

  const webhooks = [
    {
      id: 1,
      institution_id: 1,
      url: 'https://hooks.acme.internal/experthub/events',
      events: ['certificate.issued', 'trainee.completed', 'compliance.breach'],
      secret: 'whsec_acme_prod_91c2',
      active: true,
      last_fired_at: isoOffset(-1),
    },
  ];

  const courses = [
    {
      id: 1,
      title: 'Production Distributed Systems & Fault Tolerance',
      description: 'Master consensus protocols, idempotent event pipelines, backpressure, and multi-region resilience in real-world architectures.',
      course_type: 'bootcamp',
      category: 'Systems Engineering',
      level: 'advanced',
      price: 299,
      duration_weeks: 8,
      duration_hours: 32,
      expert_id: 2,
      expert_name: 'Dr. Sarah Kimani',
      enrolled_count: 142,
      lesson_count: 4,
      average_rating: 4.9,
      status: 'published',
    },
    {
      id: 2,
      title: 'Zero-Trust Cloud Security Essentials',
      description: 'Practical IAM boundaries, workload identity, secret rotation, and automated policy-as-code for cloud teams.',
      course_type: 'certification',
      category: 'Cybersecurity',
      level: 'intermediate',
      price: 189,
      duration_weeks: 4,
      duration_hours: 18,
      expert_id: 3,
      expert_name: 'Marcus Sterling',
      enrolled_count: 215,
      lesson_count: 3,
      average_rating: 4.8,
      status: 'published',
    },
    {
      id: 3,
      title: 'B2B SaaS Pricing & Packaging Workshop',
      description: 'Short intensive workshop on value metrics, enterprise tier design, and expansion revenue levers.',
      course_type: 'short_course',
      category: 'Product Strategy',
      level: 'intermediate',
      price: 95,
      duration_weeks: 2,
      duration_hours: 8,
      expert_id: 4,
      expert_name: 'Priya Nair',
      enrolled_count: 184,
      lesson_count: 2,
      average_rating: 4.95,
      status: 'published',
    },
    {
      id: 4,
      title: 'CISSP & Cloud Architect Exam Prep',
      description: 'Timed mock simulations, domain drills, and architectural trade-off reviews for senior certification candidates.',
      course_type: 'exam_prep',
      category: 'Certifications',
      level: 'advanced',
      price: 149,
      duration_weeks: 6,
      duration_hours: 24,
      expert_id: 3,
      expert_name: 'Marcus Sterling',
      enrolled_count: 96,
      lesson_count: 2,
      average_rating: 4.7,
      status: 'published',
    },
    {
      id: 5,
      title: 'Staff Engineer Career Accelerator',
      description: '1-on-1 aligned tuition covering architectural RFC writing, executive alignment, and technical strategy.',
      course_type: 'career',
      category: 'Leadership',
      level: 'advanced',
      price: 220,
      duration_weeks: 6,
      duration_hours: 20,
      expert_id: 2,
      expert_name: 'Dr. Sarah Kimani',
      enrolled_count: 64,
      lesson_count: 2,
      average_rating: 4.9,
      status: 'draft',
    },
  ];

  const courseModules = [
    { id: 1, course_id: 1, position: 1, title: 'Module 1: Consistency & Consensus', duration_hours: 8 },
    { id: 2, course_id: 1, position: 2, title: 'Module 2: Event Streaming & Idempotency', duration_hours: 10 },
    { id: 3, course_id: 2, position: 1, title: 'Module 1: Federated Identity & Tokens', duration_hours: 6 },
    { id: 4, course_id: 3, position: 1, title: 'Module 1: Value Metrics & Packaging', duration_hours: 4 },
    { id: 5, course_id: 4, position: 1, title: 'Module 1: Domain 1–4 Drills', duration_hours: 12 },
  ];

  const courseLessons = [
    {
      id: 1,
      course_id: 1,
      module_id: 1,
      title: 'CAP Theorem Beyond the Buzzwords',
      lesson_type: 'reading',
      duration_minutes: 25,
      is_preview: true,
      content: 'In real distributed systems, network partitions are inevitable—not optional.\n\nKey design choices:\n1. Separate control-plane strong consistency (Raft/Paxos) from data-plane availability.\n2. Bound replication lag explicitly with read-your-writes session tokens.\n3. Design compensating sagas instead of distributed 2PC locks across microservices.',
    },
    {
      id: 2,
      course_id: 1,
      module_id: 1,
      title: 'Consensus & Quorum Verification Quiz',
      lesson_type: 'quiz',
      duration_minutes: 15,
      is_preview: false,
      content: 'Verify your mastery of Raft leader election, split-brain prevention, and quorum math.',
      quiz_questions: [
        {
          id: 'q1',
          question: 'In a 5-node Raft cluster, what is the minimum quorum required to commit a log entry?',
          options: ['2 nodes', '3 nodes', '4 nodes', '5 nodes'],
          correct: '3 nodes',
        },
        {
          id: 'q2',
          question: 'Which mechanism prevents stale leaders from overwriting committed entries after a network partition heals?',
          options: ['Monotonic term numbers', 'Client retries', 'TCP keepalive', 'Round-robin DNS'],
          correct: 'Monotonic term numbers',
        },
      ],
    },
    {
      id: 3,
      course_id: 1,
      module_id: 2,
      title: 'Designing Idempotent Outbox Consumers',
      lesson_type: 'reading',
      duration_minutes: 30,
      is_preview: false,
      content: 'At-least-once delivery requires every downstream mutation to handle duplicates safely.\n\nUse deterministic idempotency keys stored in the same ACID transaction as your business state mutation, or implement a transactional outbox table polled by CDC.',
    },
    {
      id: 4,
      course_id: 1,
      module_id: 2,
      title: 'Architecture Assignment: Multi-Region Checkout',
      lesson_type: 'assignment',
      duration_minutes: 45,
      is_preview: false,
      content: 'Submit a concise architectural note explaining how you prevent double-charging during a regional failover.',
    },
    {
      id: 5,
      course_id: 2,
      module_id: 3,
      title: 'Workload Identity & Short-Lived Credentials',
      lesson_type: 'reading',
      duration_minutes: 20,
      is_preview: true,
      content: 'Eliminate static API keys by exchanging OIDC workload tokens for 15-minute scoped cloud credentials.',
    },
    {
      id: 6,
      course_id: 2,
      module_id: 3,
      title: 'PKCE & Token Binding Check',
      lesson_type: 'quiz',
      duration_minutes: 10,
      is_preview: false,
      content: 'Check your understanding of OAuth2 security controls.',
      quiz_questions: [
        {
          id: 'q3',
          question: 'Why are refresh tokens rotated on every use in browser-adjacent flows?',
          options: ['To detect token replay theft immediately', 'To reduce JWT payload size', 'To bypass CORS', 'To disable TLS'],
          correct: 'To detect token replay theft immediately',
        },
      ],
    },
    {
      id: 7,
      course_id: 3,
      module_id: 4,
      title: 'Choosing Your Primary Value Metric',
      lesson_type: 'reading',
      duration_minutes: 25,
      is_preview: true,
      content: 'Your value metric should scale naturally as your customer receives more economic outcome from your product.',
    },
  ];

  const enrollments = [
    {
      id: 1,
      user_id: 5,
      course_id: 1,
      title: 'Production Distributed Systems & Fault Tolerance',
      enrollment_type: 'bootcamp',
      progress: 50,
      paid_amount: 299,
      enrolled_at: isoOffset(-10),
    },
    {
      id: 2,
      user_id: 5,
      course_id: 3,
      title: 'B2B SaaS Pricing & Packaging Workshop',
      enrollment_type: 'short_course',
      progress: 100,
      paid_amount: 95,
      enrolled_at: isoOffset(-25),
      completed_at: isoOffset(-18),
    },
  ];

  const lessonProgress = [
    { user_id: 5, lesson_id: 1, course_id: 1, status: 'completed', position_seconds: 1500 },
    { user_id: 5, lesson_id: 2, course_id: 1, status: 'completed', position_seconds: 900 },
    { user_id: 5, lesson_id: 7, course_id: 3, status: 'completed', position_seconds: 1500 },
  ];

  const lessonNotes = [
    { id: 1, user_id: 5, lesson_id: 1, lesson_title: 'CAP Theorem Beyond the Buzzwords', content: 'Separate control plane consensus from data plane availability; avoid cross-service 2PC.', created_at: isoOffset(-8) },
  ];

  const coursePaths = [
    {
      id: 1,
      title: 'Principal Systems & Security Architect',
      description: 'Master distributed systems reliability and zero-trust cloud security end-to-end.',
      step_count: 2,
      course_ids: [1, 2],
      progress: 50,
      status: 'in_progress',
    },
  ];

  const courseBundles = [
    {
      id: 1,
      title: 'Senior Architect Complete Bundle',
      description: 'Includes Production Distributed Systems, Zero-Trust Cloud Security, and Exam Prep.',
      course_ids: [1, 2, 4],
      course_count: 3,
      price: 449,
      original_price: 637,
      discount_pct: 30,
    },
  ];

  const userCertificates = [
    {
      id: 1,
      user_id: 5,
      course_id: 3,
      course_title: 'B2B SaaS Pricing & Packaging Workshop',
      serial: 'EH-ESCH-2026-3092',
      final_score: 94,
      grade: 'Distinction',
      issued_at: isoOffset(-18),
      blockchain_hash: '0x71a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f80',
      linkedin_share_url: 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME',
    },
  ];

  const consultations = [
    {
      id: 1,
      user_id: 5,
      client_name: 'Alex Rivera',
      client_email: 'learner@platform.com',
      expert_id: 2,
      expert_name: 'Dr. Sarah Kimani',
      expert_email: 'expert@platform.com',
      expert_specialization: 'Distributed Systems & Applied AI',
      title: 'Multi-Region Kafka Partitioning & Failover Review',
      description: 'Reviewing our order ingestion topology ahead of Q1 peak traffic.',
      consultation_type: 'video',
      session_type: 'scheduled',
      duration_minutes: 60,
      price: 120,
      payment_status: 'held',
      status: 'confirmed',
      scheduled_at: isoOffset(1, 4),
      reschedule_count: 0,
      shared_notes: 'Agenda:\n1. Partition key skew analysis\n2. Active-active vs active-passive failover RTO',
      created_at: isoOffset(-2),
    },
    {
      id: 2,
      user_id: 5,
      client_name: 'Alex Rivera',
      client_email: 'learner@platform.com',
      expert_id: 3,
      expert_name: 'Marcus Sterling',
      expert_email: 'marcus.sterling@platform.com',
      expert_specialization: 'Enterprise Cloud Security & Compliance',
      title: 'SOC2 Type II Control Evidence Automation',
      description: 'Mapping GitHub & AWS Config controls to Trust Services Criteria.',
      consultation_type: 'video',
      session_type: 'scheduled',
      duration_minutes: 45,
      price: 110,
      payment_status: 'released',
      status: 'completed',
      scheduled_at: isoOffset(-7),
      reschedule_count: 0,
      reviewed: false,
      shared_notes: 'Agreed to automate S3 encryption & MFA drift alerts via Terraform.',
      ai_summary: 'Key Decisions: Enable AWS Config managed rules for S3 public access blocks, enforce hardware MFA for root/IAM admins, and export weekly compliance snapshots.',
      created_at: isoOffset(-10),
    },
    {
      id: 3,
      user_id: 7,
      client_name: 'David Chen',
      client_email: 'david.chen@acme.com',
      expert_id: 2,
      expert_name: 'Dr. Sarah Kimani',
      expert_email: 'expert@platform.com',
      expert_specialization: 'Distributed Systems & Applied AI',
      title: 'Kubernetes Ingress Rate-Limiting Architecture',
      description: 'Evaluating Envoy global rate limiting vs Redis-backed edge middleware.',
      consultation_type: 'video',
      session_type: 'scheduled',
      duration_minutes: 30,
      price: 65,
      payment_status: 'held',
      status: 'pending_expert_confirmation',
      scheduled_at: isoOffset(2, 2),
      reschedule_count: 0,
      created_at: isoOffset(0, -1),
    },
  ];

  const consultationMessages = [
    { id: 1, consultation_id: 1, sender_id: 5, sender_name: 'Alex Rivera', message: 'Hi Dr. Kimani, uploaded our partition diagram in the agenda notes.', created_at: isoOffset(-1, -4), read_at: isoOffset(-1, -3) },
    { id: 2, consultation_id: 1, sender_id: 2, sender_name: 'Dr. Sarah Kimani', message: 'Received! Let us focus on consumer lag bounds and DLQ replay guarantees first.', created_at: isoOffset(-1, -2), read_at: isoOffset(-1, -1) },
  ];

  const consultationSlots = [
    { id: 1, expert_id: 2, start_time: isoOffset(2, 10), end_time: isoOffset(2, 10.5), duration_minutes: 30, price: 65, status: 'available', type: 'video' },
    { id: 2, expert_id: 2, start_time: isoOffset(2, 14), end_time: isoOffset(2, 15), duration_minutes: 60, price: 120, status: 'available', type: 'video' },
    { id: 3, expert_id: 2, start_time: isoOffset(3, 11), end_time: isoOffset(3, 11.5), duration_minutes: 30, price: 65, status: 'available', type: 'video' },
    { id: 4, expert_id: 3, start_time: isoOffset(2, 16), end_time: isoOffset(2, 17), duration_minutes: 60, price: 145, status: 'available', type: 'video' },
    { id: 5, expert_id: 4, start_time: isoOffset(3, 15), end_time: isoOffset(3, 15.75), duration_minutes: 45, price: 105, status: 'available', type: 'video' },
  ];

  const consultationTiers = [
    { id: 1, expert_id: 2, name: 'Quick Triage', duration_minutes: 15, price: 40, description: 'Rapid architectural sanity check or blocker resolution.' },
    { id: 2, expert_id: 2, name: 'Standard Advisory', duration_minutes: 30, price: 65, description: 'Focused 30-minute deep dive with written follow-up.' },
    { id: 3, expert_id: 2, name: 'Architecture Workshop', duration_minutes: 60, price: 120, description: 'Full system review, trade-off matrix, and recorded walkthrough.' },
  ];

  const consultationPackages = [
    { id: 1, expert_id: 2, name: '4-Session Architecture Mentorship Pack', sessions_count: 4, price: 420 },
  ];

  const userPackages = [
    { id: 1, user_id: 5, package_id: 1, expert_id: 2, package_name: '4-Session Architecture Mentorship Pack', expert_name: 'Dr. Sarah Kimani', sessions_total: 4, sessions_remaining: 3, expires_at: isoOffset(90) },
  ];

  const consultationDisputes = [
    {
      id: 1,
      consultation_id: 99,
      consultation_title: 'Legacy ERP Migration Review',
      opener_id: 7,
      opener_name: 'David Chen',
      expert_id: 4,
      expert_name: 'Priya Nair',
      reason: 'technical_issues',
      description: 'Audio dropped repeatedly for the final 20 minutes; requesting partial credit.',
      status: 'open',
      opened_at: isoOffset(-2),
    },
  ];

  const expertPortfolio = [
    { id: 1, expert_id: 2, title: 'Global Payment Ledger Sharding (45k TPS)', category: 'Case Study', description: 'Led re-architecture from monolithic Postgres to partitioned event-sourced ledger with sub-15ms p99 latency.', created_at: isoOffset(-60) },
    { id: 2, expert_id: 2, title: 'Zero-Downtime Multi-Region Active-Active Cutover', category: 'Architecture', description: 'Designed CRDT conflict resolution and traffic draining across us-east and eu-central.', created_at: isoOffset(-30) },
  ];

  const expertQuestions = [
    { id: 1, expert_id: 2, asker_name: 'Alex Rivera', question: 'When is transactional outbox preferable over dual-writes with Kafka?', answer: 'Whenever you need guaranteed atomic consistency between your operational DB write and domain event emission without 2PC.', created_at: isoOffset(-12), answered_at: isoOffset(-11) },
    { id: 2, expert_id: 2, asker_name: 'David Chen', question: 'How do you size Kafka partitions for spiky webhook ingestion workloads?', answer: null, created_at: isoOffset(-1) },
  ];

  const events = [
    {
      id: 1,
      title: '2026 Enterprise Architecture & AI Reliability Summit',
      description: 'Full-day virtual symposium with live architecture critiques, zero-trust case studies, and Q&A.',
      category: 'Symposium',
      expert_id: 2,
      date: isoOffset(12),
      capacity: 250,
      registered_count: 148,
      price: 0,
      expert_payment: 500,
    },
    {
      id: 2,
      title: 'SOC2 & ISO 27001 Automation Clinic',
      description: 'Interactive 2-hour workshop for engineering managers automating audit evidence collection.',
      category: 'Workshop',
      expert_id: 3,
      date: isoOffset(19),
      capacity: 80,
      registered_count: 54,
      price: 35,
      expert_payment: 600,
    },
  ];

  const wallets: Record<number, { balance: number; ledger: any[] }> = {
    5: {
      balance: 840,
      ledger: [
        { id: 1, reason: 'Wallet top-up via Stripe', amount: 1200, created_at: isoOffset(-30) },
        { id: 2, reason: 'Course enrollment: Production Distributed Systems', amount: -299, created_at: isoOffset(-10) },
        { id: 3, reason: 'Consultation escrow: Dr. Sarah Kimani', amount: -120, created_at: isoOffset(-2) },
        { id: 4, reason: 'Referral credit bonus', amount: 59, created_at: isoOffset(-1) },
      ],
    },
    2: {
      balance: 2840,
      ledger: [
        { id: 1, reason: 'Consultation payout released (#201)', amount: 96, created_at: isoOffset(-6) },
        { id: 2, reason: 'Course revenue share: Production Distributed Systems', amount: 1420, created_at: isoOffset(-3) },
        { id: 3, reason: 'Withdrawal processed to Bank Transfer', amount: -1200, created_at: isoOffset(-14) },
      ],
    },
  };

  const transactions = [
    { id: 1, reference: 'TXN-99412A', user_id: 5, user_name: 'Alex Rivera', description: 'Production Distributed Systems Bootcamp', amount: 299, provider: 'stripe', status: 'completed', created_at: isoOffset(-10) },
    { id: 2, reference: 'TXN-99489B', user_id: 5, user_name: 'Alex Rivera', description: 'Consultation Escrow — Dr. Sarah Kimani', amount: 120, provider: 'wallet', status: 'held', created_at: isoOffset(-2) },
    { id: 3, reference: 'TXN-99510C', user_id: 7, user_name: 'David Chen', description: 'Consultation Escrow — Dr. Sarah Kimani', amount: 65, provider: 'stripe', status: 'held', created_at: isoOffset(0, -1) },
  ];

  const payouts = [
    { id: 1, expert_id: 2, expert_name: 'Dr. Sarah Kimani', amount: 1200, method: 'bank_transfer', status: 'paid', created_at: isoOffset(-14) },
    { id: 2, expert_id: 3, expert_name: 'Marcus Sterling', amount: 860, method: 'stripe', status: 'pending', created_at: isoOffset(-1) },
  ];

  const coupons = [
    { id: 1, code: 'WELCOME10', discount_type: 'percent', discount_value: 10, used_count: 24, max_uses: 200, min_spend: 50, applies_to: 'all', active: true, expires_at: isoOffset(60) },
    { id: 2, code: 'ARCH25', discount_type: 'fixed', discount_value: 25, used_count: 7, max_uses: 50, min_spend: 150, applies_to: 'bootcamp', active: true, expires_at: isoOffset(30) },
  ];

  const claims = [
    { id: 1, user_id: 5, claim_title: 'Duplicate charge on workshop checkout', claim_description: 'Charged twice due to network retry during checkout.', claim_amount: 95, status: 'open', created_at: isoOffset(-2) },
  ];

  const tickets = [
    { id: 1, reference: 'TKT-4012', user_id: 5, user_name: 'Alex Rivera', subject: 'Invoice billing entity update', description: 'Please update our billing receipt address to Acme Corp EMEA.', priority: 'normal', category: 'billing', status: 'open', replies: [], created_at: isoOffset(-3) },
  ];

  const reviews = [
    { id: 1, author_id: 5, author_name: 'Alex Rivera', expert_id: 2, expert_name: 'Dr. Sarah Kimani', consultation_id: 2, rating: 5, comment: 'Clear architectural trade-offs and concrete metrics to watch in production.', reply: 'Thank you Alex — looking forward to reviewing the failover test results!', status: 'published', created_at: isoOffset(-5) },
    { id: 2, author_id: 7, author_name: 'David Chen', expert_id: 3, expert_name: 'Marcus Sterling', rating: 5, comment: 'Saved our security team weeks of guesswork on SOC2 evidence automation.', reply: null, status: 'published', created_at: isoOffset(-4) },
  ];

  const notifications = [
    { id: 1, user_id: 1, title: 'New expert verification pending', message: 'Nadia Lindqvist submitted credentials for review.', is_read: 0, created_at: isoOffset(-1) },
    { id: 2, user_id: 2, title: 'New booking request', message: 'David Chen requested a 30-min Kubernetes consultation.', is_read: 0, created_at: isoOffset(0, -1) },
    { id: 3, user_id: 5, title: 'Consultation confirmed', message: 'Dr. Sarah Kimani confirmed your Multi-Region Kafka session.', is_read: 0, created_at: isoOffset(-1) },
    { id: 4, user_id: 6, title: 'Wellness alert triggered', message: 'Fatima Al-Mansoor flagged high-risk engagement drop.', is_read: 0, created_at: isoOffset(-1) },
  ];

  const auditLogs = [
    { id: 1, action: 'institution.certificate.issued', target: 'certificate', target_id: 1, actor_name: 'Claire Okafor', created_at: isoOffset(-10) },
    { id: 2, action: 'expert.badge.verified', target: 'user', target_id: 2, actor_name: 'Elena Vance', created_at: isoOffset(-15) },
    { id: 3, action: 'platform.settings.updated', target: 'settings', actor_name: 'Elena Vance', created_at: isoOffset(-20) },
  ];

  return {
    nextId: 500,
    users,
    sessions: {},
    resetTokens: {},
    setupTokens: {},
    institutions,
    campuses,
    programmes,
    programmeModules,
    cohorts,
    cohortWaitlist,
    institutionEnrollments,
    institutionSessions,
    sessionAttendance,
    institutionMaterials,
    assessments,
    assessmentSubmissions,
    questionBank,
    projects,
    projectSubmissions,
    proctorSessions,
    proctorFlags,
    institutionCertificates,
    institutionSkills,
    skillAssessments,
    complianceRules,
    complianceRuns,
    institutionApprovals,
    institutionLearningPaths,
    learningPathSteps,
    orgUnits,
    budgets,
    budgetTransactions,
    instructorContracts,
    instructorRequests: [],
    wellnessScores,
    wellnessAlerts,
    successionAssignments,
    announcements,
    reportTemplates: [],
    scheduledReports,
    reportDefinitions,
    apiKeys,
    webhooks,
    ssoConfigs: {
      1: {
        provider: 'okta',
        entity_id: 'https://sso.acme.com/experthub',
        metadata_url: 'https://acme.okta.com/app/experthub/sso/saml/metadata',
        certificate: '-----BEGIN CERTIFICATE-----\nMIIDpDCCAoygAwIBAgIGAX...\n-----END CERTIFICATE-----',
        force_mfa: true,
        ip_whitelist_enabled: false,
        session_timeout: true,
        recent_logins: [
          { user_name: 'Claire Okafor', ip: '198.51.100.42', timestamp: isoOffset(0, -3), status: 'success' },
          { user_name: 'Jordan Patel', ip: '203.0.113.19', timestamp: isoOffset(-2), status: 'success' },
        ],
      },
    },
    institutionBranding: {
      1: {
        name: 'Acme Corp Academy',
        primary_color: '#1e3a8a',
        accent_color: '#059669',
        email_sender_name: 'Acme Corp Academy',
        email_sender_address: 'academy@acme.com',
        welcome_message: 'Welcome to Acme Corp Academy. Complete your assigned security and reliability tracks to maintain annual compliance.',
      },
    },
    institutionSettings: {
      1: {
        name: 'Acme Corp Academy',
        contact_email: 'academy@acme.com',
        default_capacity: 35,
        pass_mark: 75,
        seat_allocation: 200,
        billing_cycle: 'quarterly',
      },
    },
    traineeImports: [
      { id: 1, filename: 'q4-engineering-onboarding.csv', imported_by_name: 'Claire Okafor', total_rows: 24, success_count: 24, error_count: 0, status: 'completed', created_at: isoOffset(-28) },
    ],
    courses,
    courseModules,
    courseLessons,
    lessonProgress,
    lessonNotes,
    lessonQuestions: [
      { id: 1, lesson_id: 1, user_id: 5, asker_name: 'Alex Rivera', question: 'Does Raft require synchronized clocks for leader leases?', answer: 'Standard Raft uses randomized election timeouts without synchronized clocks; leader lease optimizations rely on bounded clock drift.', created_at: isoOffset(-7) },
    ],
    courseDiscussions: [
      { id: 1, course_id: 1, lesson_id: 1, author_name: 'David Chen', body: 'Comparing Raft vs Paxos made deterministic simulation testing click for me.', upvotes: 6, created_at: isoOffset(-5) },
    ],
    enrollments,
    courseReviews: [],
    wishlists: [{ user_id: 5, course_id: 2 }],
    coursePaths,
    courseBundles,
    userRefunds: [],
    userXP: {
      5: { xp: 480, current_streak: 6, longest_streak: 14, last_active: isoOffset(0) },
    },
    userBadges: [
      { user_id: 5, badge_code: 'first_lesson', awarded_at: isoOffset(-25) },
      { user_id: 5, badge_code: 'first_course', awarded_at: isoOffset(-18) },
      { user_id: 5, badge_code: 'perfect_quiz', awarded_at: isoOffset(-9) },
    ],
    userCertificates,
    watchHistory: [],
    consultations,
    consultationMessages,
    consultationSlots,
    consultationTiers,
    consultationPackages,
    userPackages,
    consultationDisputes,
    userShortlists: [{ user_id: 5, expert_id: 3 }],
    expertAvailability: {
      2: [
        { day: 'Monday', start: '09:00', end: '17:00', active: true },
        { day: 'Tuesday', start: '09:00', end: '17:00', active: true },
        { day: 'Wednesday', start: '10:00', end: '16:00', active: true },
        { day: 'Thursday', start: '09:00', end: '17:00', active: true },
        { day: 'Friday', start: '09:00', end: '13:00', active: true },
      ],
    },
    expertTimeOff: [],
    expertPortfolio,
    expertQuestions,
    events,
    eventRegistrations: [{ user_id: 5, event_id: 1, registered_at: isoOffset(-4) }],
    wallets,
    transactions,
    payouts,
    coupons,
    claims,
    tickets,
    reviews,
    notifications,
    auditLogs,
    platformSettings: {
      platform_name: 'ExpertHub',
      support_email: 'support@experthub.com',
      default_currency: 'KES',
      default_timezone: 'Africa/Nairobi',
      commission_consultation: '20',
      commission_course: '20',
      withdrawal_hold_days: '7',
      min_payout: '50',
    },
    courseFlashcards: [
      { id: 1, course_id: 1, front: 'Why does Raft use randomized election timeouts?', back: 'To break symmetry cleanly during split votes so one candidate wins a majority quickly without central coordination.', mastery: 'learning', review_count: 2 },
      { id: 2, course_id: 1, front: 'What problem does the Transactional Outbox pattern solve?', back: 'Guarantees atomic state mutation + event publication without requiring brittle distributed 2PC transactions.', mastery: 'mastered', review_count: 4 },
      { id: 3, course_id: 1, front: 'What is backpressure in reactive event pipelines?', back: 'Signaling upstream producers to slow emission when downstream consumers approach saturation, protecting bounded queues.', mastery: 'new', review_count: 0 },
      { id: 4, course_id: 2, front: 'Why prefer short-lived OIDC workload credentials over static API keys?', back: 'Automated 15-minute expiration drastically narrows blast radius and removes manual secret rotation overhead.', mastery: 'new', review_count: 0 },
    ],
    assignmentSubmissions: [
      { id: 1, lesson_id: 4, course_id: 1, user_id: 5, user_name: 'Alex Rivera', submission_text: 'Proposed dual-region idempotency key table keyed by (tenant_id, checkout_request_id) with active-passive DNS failover.', score: 92, feedback: 'Strong handling of failover race window. Consider adding lease fencing tokens.', status: 'graded', submitted_at: isoOffset(-5) },
    ],
    courseDiagnostics: [],
    lessonBookmarks: [
      { id: 1, user_id: 5, lesson_id: 1, label: 'Control plane vs data plane split', timestamp_sec: 420, created_at: isoOffset(-8) },
    ],
    studyPlans: {
      5: {
        weekly_hours_goal: 6,
        preferred_days: ['Mon', 'Wed', 'Sat'],
        daily_minutes: 45,
        learning_style: 'Hands-on labs + flashcards',
        reminder_time: '19:00',
        streak_freeze_available: 2,
        focus_minutes_logged: 165,
      },
    },
    studyGroups: [
      { id: 1, name: 'Distributed Systems Reading Circle', course_id: 1, course_title: 'Production Distributed Systems & Fault Tolerance', member_count: 14, next_meetup: isoOffset(3, 18), host_name: 'Alex Rivera', joined: true },
      { id: 2, name: 'Cloud Security & Zero-Trust Study Lab', course_id: 2, course_title: 'Zero-Trust Cloud Security Essentials', member_count: 19, next_meetup: isoOffset(5, 17), host_name: 'David Chen', joined: false },
    ],
    learningSupportRequests: [
      { id: 1, user_id: 5, user_name: 'Alex Rivera', category: 'Concept Tutoring', course_title: 'Production Distributed Systems & Fault Tolerance', topic: 'Clarifying linearizability vs serializability bounds', preferred_format: '15m TA Office Hours', status: 'scheduled', assigned_mentor: 'Dr. Sarah Kimani', response_note: 'Office hours confirmed for Thursday 16:00 UTC.', created_at: isoOffset(-3) },
    ],
    consultationActionItems: [
      { id: 1, consultation_id: 1, title: 'Benchmark p99 Kafka consumer lag with 24 partitions', owner: 'Alex Rivera', due_date: isoOffset(5).slice(0, 10), completed: false },
      { id: 2, consultation_id: 1, title: 'Draft active-passive failover runbook & RTO checklist', owner: 'Dr. Sarah Kimani', due_date: isoOffset(7).slice(0, 10), completed: true },
      { id: 3, consultation_id: 2, title: 'Enable AWS Config managed rule for S3 public access blocks', owner: 'Alex Rivera', due_date: isoOffset(-2).slice(0, 10), completed: true },
    ],
    consultationMatrices: {
      1: {
        decision_question: 'Choose Q1 Multi-Region Event Replication Architecture',
        criteria: [
          { name: 'RPO / Zero Data Loss', weight: 40 },
          { name: 'Operational Simplicity', weight: 30 },
          { name: 'Infrastructure Cost', weight: 30 },
        ],
        options: [
          { name: 'Active-Passive + MirrorMaker2', scores: [8, 9, 8] },
          { name: 'Active-Active Stretch Cluster', scores: [10, 4, 5] },
        ],
      },
    },
    trainingActivities: [
      {
        id: 1,
        institution_id: 1,
        institution_name: 'Acme Corp Academy',
        sector: 'Corporate & Enterprise',
        training_field: 'Engineering, Cloud & AI',
        activity_type: 'Field & Crisis Drill',
        title: 'Multi-Region Production Outage GameDay & Failover Run',
        facilitator: 'Dr. Sarah Kimani',
        location: 'Seattle HQ + Cloud Sandbox',
        participants_count: 28,
        completion_pct: 89,
        quality_score: 96,
        scheduled_at: isoOffset(2, 10),
        status: 'scheduled',
      },
      {
        id: 2,
        institution_id: 2,
        institution_name: 'NovaHealth Clinical Institute',
        sector: 'Hospitals & Healthcare Systems',
        training_field: 'Healthcare & Clinical Safety',
        activity_type: 'Clinical Ward Rotation',
        title: 'Code Blue Triage & Sterile ICU Airway Practicum',
        facilitator: 'Dr. Samuel Cho',
        location: 'Boston Sim Ward B',
        participants_count: 26,
        completion_pct: 94,
        quality_score: 98,
        scheduled_at: isoOffset(1, 14),
        status: 'in_progress',
      },
      {
        id: 3,
        institution_id: 3,
        institution_name: 'Apex Precision Manufacturing Academy',
        sector: 'Manufacturing & Industrial Plants',
        training_field: 'Manufacturing & Production Ops',
        activity_type: 'Production Floor SOP Run',
        title: '5-Axis CNC Cell Lockout-Tagout & First-Article Inspection',
        facilitator: 'Henrik Lindqvist',
        location: 'Detroit Plant Bay 4',
        participants_count: 21,
        completion_pct: 100,
        quality_score: 97,
        scheduled_at: isoOffset(-2, 9),
        status: 'completed',
      },
      {
        id: 4,
        institution_id: 4,
        institution_name: 'Meridian Polytechnic & Trades',
        sector: 'Universities & Colleges',
        training_field: 'Agriculture, Climate & Energy',
        activity_type: 'Equipment & Lab Qualification',
        title: 'Photovoltaic Microgrid Inverter Commissioning Bench Exam',
        facilitator: 'Prof. Amara Mensah',
        location: 'Manchester Energy Lab 2',
        participants_count: 29,
        completion_pct: 76,
        quality_score: 92,
        scheduled_at: isoOffset(4, 11),
        status: 'scheduled',
      },
      {
        id: 5,
        institution_id: 5,
        institution_name: 'Metro Civil Service & Emergency Institute',
        sector: 'Government & Public Sector',
        training_field: 'Law, Ethics & Regulatory Compliance',
        activity_type: 'Safety & Compliance Audit',
        title: 'Municipal Public Procurement & Emergency Supply Chain Audit',
        facilitator: 'Director Evelyn Brooks',
        location: 'DC Civic Command Room',
        participants_count: 37,
        completion_pct: 84,
        quality_score: 93,
        scheduled_at: isoOffset(3, 15),
        status: 'in_progress',
      },
      {
        id: 6,
        institution_id: 6,
        institution_name: 'CivicHope Life & Community Foundation',
        sector: 'NGOs & Community Life Institutes',
        training_field: 'Life Skills, Wellness & Community',
        activity_type: 'Live Workshop & Cohort',
        title: 'Community Financial Literacy & Psychological First-Aid Clinic',
        facilitator: 'Grace Wanjiku',
        location: 'Nairobi Hub + Livestream',
        participants_count: 64,
        completion_pct: 91,
        quality_score: 95,
        scheduled_at: isoOffset(-1, 13),
        status: 'completed',
      },
    ],
    performanceReviews: [
      {
        id: 1,
        institution_id: 1,
        institution_name: 'Acme Corp Academy',
        trainee_id: 5,
        trainee_name: 'Alex Rivera',
        department: 'Platform Engineering',
        training_field: 'Engineering, Cloud & AI',
        reviewer_name: 'Claire Okafor',
        pre_training_score: 68,
        post_training_score: 91,
        productivity_lift_pct: 29,
        time_to_competency_days: 18,
        roi_pct: 240,
        status: 'exceeds_target',
        notes: 'Cut deploy rollback rate by 42% after completing Zero-Trust & SRE tracks.',
        reviewed_at: isoOffset(-3),
      },
      {
        id: 2,
        institution_id: 2,
        institution_name: 'NovaHealth Clinical Institute',
        trainee_id: 7,
        trainee_name: 'David Chen',
        department: 'Clinical Systems & Triage',
        training_field: 'Healthcare & Clinical Safety',
        reviewer_name: 'Dr. Samuel Cho',
        pre_training_score: 74,
        post_training_score: 95,
        productivity_lift_pct: 24,
        time_to_competency_days: 14,
        roi_pct: 215,
        status: 'exceeds_target',
        notes: 'Zero protocol deviations during 3 consecutive ward drills.',
        reviewed_at: isoOffset(-5),
      },
      {
        id: 3,
        institution_id: 3,
        institution_name: 'Apex Precision Manufacturing Academy',
        trainee_id: 9,
        trainee_name: 'Lucas Meyer',
        department: 'Precision Line Bay 4',
        training_field: 'Manufacturing & Production Ops',
        reviewer_name: 'Henrik Lindqvist',
        pre_training_score: 71,
        post_training_score: 93,
        productivity_lift_pct: 31,
        time_to_competency_days: 16,
        roi_pct: 275,
        status: 'exceeds_target',
        notes: 'First-pass yield rose from 93.4% to 99.1% following Six Sigma SOP run.',
        reviewed_at: isoOffset(-4),
      },
      {
        id: 4,
        institution_id: 1,
        institution_name: 'Acme Corp Academy',
        trainee_id: 8,
        trainee_name: 'Fatima Al-Mansoor',
        department: 'Security & Risk',
        training_field: 'Law, Ethics & Regulatory Compliance',
        reviewer_name: 'Marcus Sterling',
        pre_training_score: 62,
        post_training_score: 74,
        productivity_lift_pct: 11,
        time_to_competency_days: 34,
        roi_pct: 118,
        status: 'coaching_plan',
        notes: 'Paired with senior mentor to complete remaining lab milestones.',
        reviewed_at: isoOffset(-2),
      },
    ],
    qualityAudits: [
      {
        id: 1,
        institution_id: 1,
        institution_name: 'Acme Corp Academy',
        standard: 'ISO 21001 · Curriculum & Exam QA',
        scope: 'Cloud Security & Zero-Trust Engineering',
        inspector: 'Elena Vance',
        score: 96,
        defects_found: 0,
        severity: 'minor',
        capa_status: 'closed',
        root_cause: 'All assessment rubrics verified against current OAuth 2.1 controls.',
        audited_at: isoOffset(-6),
      },
      {
        id: 2,
        institution_id: 3,
        institution_name: 'Apex Precision Manufacturing Academy',
        standard: 'ISO 9001 · OSHA 1910.147 LOTO QC',
        scope: 'Detroit Bay 4 CNC Cell Safety & Tool Calibration',
        inspector: 'Henrik Lindqvist',
        score: 88,
        defects_found: 2,
        severity: 'major',
        capa_status: 'in_progress',
        root_cause: 'Missing bilingual torque verification tag on Shift B spare spindle.',
        audited_at: isoOffset(-2),
      },
      {
        id: 3,
        institution_id: 2,
        institution_name: 'NovaHealth Clinical Institute',
        standard: 'Joint Commission · Infection Control QA',
        scope: 'ICU Sepsis Protocol Simulation Lab',
        inspector: 'Dr. Samuel Cho',
        score: 98,
        defects_found: 0,
        severity: 'minor',
        capa_status: 'verified',
        root_cause: 'Automated crash-cart checklist telemetry verified cleanly.',
        audited_at: isoOffset(-4),
      },
      {
        id: 4,
        institution_id: 5,
        institution_name: 'Metro Civil Service & Emergency Institute',
        standard: 'FEMA NIMS Incident Command QA',
        scope: 'Multi-Agency Radio Dispatch Drill',
        inspector: 'Director Evelyn Brooks',
        score: 84,
        defects_found: 1,
        severity: 'critical',
        capa_status: 'open',
        root_cause: 'Backup satellite channel handoff latency exceeded 45s SLA.',
        audited_at: isoOffset(-1),
      },
    ],
    productionSops: [
      {
        id: 1,
        institution_id: 1,
        institution_name: 'Acme Corp Academy',
        code: 'SOP-SRE-014',
        title: 'Zero-Downtime Database Failover & Canary Release Runbook',
        version: 'v3.2',
        field: 'Engineering, Cloud & AI',
        acknowledged_count: 42,
        required_count: 44,
        status: 'published',
        updated_at: isoOffset(-7),
      },
      {
        id: 2,
        institution_id: 3,
        institution_name: 'Apex Precision Manufacturing Academy',
        code: 'SOP-MFG-208',
        title: 'CNC 5-Axis Lockout-Tagout (LOTO) & First-Article QC Gate',
        version: 'v4.0',
        field: 'Manufacturing & Production Ops',
        acknowledged_count: 21,
        required_count: 21,
        status: 'published',
        updated_at: isoOffset(-3),
      },
      {
        id: 3,
        institution_id: 2,
        institution_name: 'NovaHealth Clinical Institute',
        code: 'SOP-CLN-109',
        title: '1-Hour Sepsis Bundle Escalation & Sterile Tray Protocol',
        version: 'v2.4',
        field: 'Healthcare & Clinical Safety',
        acknowledged_count: 25,
        required_count: 26,
        status: 'published',
        updated_at: isoOffset(-5),
      },
      {
        id: 4,
        institution_id: 4,
        institution_name: 'Meridian Polytechnic & Trades',
        code: 'SOP-ENG-077',
        title: 'High-Voltage Solar Microgrid Islanding & Arc-Flash Clearance',
        version: 'v1.9',
        field: 'Agriculture, Climate & Energy',
        acknowledged_count: 27,
        required_count: 29,
        status: 'review_required',
        updated_at: isoOffset(-1),
      },
    ],
    operatorCertifications: [
      {
        id: 1,
        institution_id: 3,
        trainee_name: 'Lucas Meyer',
        asset_name: 'Haas UMC-750 5-Axis CNC Cell #4',
        permit_code: 'OPS-CNC-409',
        safety_level: 'Tier 3 Unrestricted',
        expires_at: isoOffset(180),
        status: 'authorized',
      },
      {
        id: 2,
        institution_id: 1,
        trainee_name: 'Alex Rivera',
        asset_name: 'Production Kubernetes Cluster & Secrets Vault',
        permit_code: 'OPS-K8S-112',
        safety_level: 'Principal Release Approver',
        expires_at: isoOffset(120),
        status: 'authorized',
      },
      {
        id: 3,
        institution_id: 2,
        trainee_name: 'David Chen',
        asset_name: 'ICU Telemetry & Automated Defibrillator Bay',
        permit_code: 'OPS-CLN-882',
        safety_level: 'Clinical Responder Tier 2',
        expires_at: isoOffset(90),
        status: 'authorized',
      },
      {
        id: 4,
        institution_id: 1,
        trainee_name: 'Fatima Al-Mansoor',
        asset_name: 'Production Compliance & Key Rotation Pipeline',
        permit_code: 'OPS-SEC-204',
        safety_level: 'Supervised Only',
        expires_at: isoOffset(14),
        status: 'supervised',
      },
    ],
    productionGates: [
      {
        id: 1,
        institution_id: 1,
        institution_name: 'Acme Corp Academy',
        line_or_service: 'Q1 Payments Core Release v4.12',
        shift_or_window: 'Window A · US-West',
        crew_trained_pct: 96,
        qc_score: 96,
        open_incidents: 0,
        gate_status: 'cleared',
        signed_off_by: 'Claire Okafor',
        updated_at: isoOffset(-1),
      },
      {
        id: 2,
        institution_id: 3,
        institution_name: 'Apex Precision Manufacturing Academy',
        line_or_service: 'Detroit Aerospace Turbine Bay 4 (Shift B)',
        shift_or_window: 'Night Shift 22:00–06:00',
        crew_trained_pct: 91,
        qc_score: 88,
        open_incidents: 1,
        gate_status: 'hold_capa',
        signed_off_by: 'Pending QA Sign-off',
        updated_at: isoOffset(0, -4),
      },
      {
        id: 3,
        institution_id: 2,
        institution_name: 'NovaHealth Clinical Institute',
        line_or_service: 'Boston Surgical Sim Ward Wing C',
        shift_or_window: 'Day Shift 07:00–19:00',
        crew_trained_pct: 100,
        qc_score: 98,
        open_incidents: 0,
        gate_status: 'cleared',
        signed_off_by: 'Dr. Samuel Cho',
        updated_at: isoOffset(-2),
      },
    ],
  };
}

function ensureSeedDefaults(db: ExpertHubDB): boolean {
  let mutated = false;
  const seed = createSeedDatabase();

  if (!db.courseFlashcards) { db.courseFlashcards = seed.courseFlashcards; mutated = true; }
  if (!db.assignmentSubmissions) { db.assignmentSubmissions = seed.assignmentSubmissions; mutated = true; }
  if (!db.courseDiagnostics) { db.courseDiagnostics = []; mutated = true; }
  if (!db.lessonBookmarks) { db.lessonBookmarks = seed.lessonBookmarks; mutated = true; }
  if (!db.studyPlans) { db.studyPlans = seed.studyPlans; mutated = true; }
  if (!db.studyGroups) { db.studyGroups = seed.studyGroups; mutated = true; }
  if (!db.learningSupportRequests) { db.learningSupportRequests = seed.learningSupportRequests; mutated = true; }
  if (!db.consultationActionItems) { db.consultationActionItems = seed.consultationActionItems; mutated = true; }
  if (!db.consultationMatrices) { db.consultationMatrices = seed.consultationMatrices; mutated = true; }
  if (!db.trainingActivities) { db.trainingActivities = seed.trainingActivities; mutated = true; }
  if (!db.performanceReviews) { db.performanceReviews = seed.performanceReviews; mutated = true; }
  if (!db.qualityAudits) { db.qualityAudits = seed.qualityAudits; mutated = true; }
  if (!db.productionSops) { db.productionSops = seed.productionSops; mutated = true; }
  if (!db.operatorCertifications) { db.operatorCertifications = seed.operatorCertifications; mutated = true; }
  if (!db.productionGates) { db.productionGates = seed.productionGates; mutated = true; }

  for (const si of seed.institutions) {
    const existingInst = db.institutions.find((i) => i.id === si.id);
    if (!existingInst) {
      db.institutions.push(si);
      mutated = true;
    } else if (!existingInst.sector) {
      existingInst.sector = si.sector;
      existingInst.training_field = si.training_field;
      existingInst.accreditation = si.accreditation;
      mutated = true;
    }
  }

  for (const sp of seed.programmes) {
    if (!db.programmes.some((p) => p.id === sp.id)) {
      db.programmes.push(sp);
      mutated = true;
    }
  }

  for (const su of seed.users) {
    const existing = db.users.find((u) => u.email === su.email);
    if (!existing) {
      db.users.push(su);
      mutated = true;
    } else if (su.domain_category && !existing.domain_category) {
      existing.domain_category = su.domain_category;
      existing.subfields = su.subfields;
      existing.languages = su.languages;
      existing.decision_frameworks = su.decision_frameworks;
      existing.credentials = su.credentials;
      mutated = true;
    }
  }
  return mutated;
}

let dbCache: ExpertHubDB | null = null;

export function getDB(): ExpertHubDB {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      dbCache = JSON.parse(raw) as ExpertHubDB;
      if (ensureSeedDefaults(dbCache)) {
        saveDB();
      }
      return dbCache;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  dbCache = createSeedDatabase();
  saveDB();
  return dbCache;
}

export function saveDB(): void {
  if (!dbCache) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2), 'utf8');
}

export function genId(db: ExpertHubDB): number {
  db.nextId += 1;
  return db.nextId;
}
