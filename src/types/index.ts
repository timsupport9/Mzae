export type UserRole = 'admin' | 'expert' | 'learner' | 'institution';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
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
  institution_role?: string;
  department?: string;
  job_title?: string;
  employee_id?: string;
  cost_centre?: string;
  at_risk?: boolean;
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
}

export interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export interface ChartPoint {
  label: string;
  value: number;
  secondary?: number;
}

export const CONSULTATION_DOMAINS = [
  'Career & Leadership',
  'Finance & Wealth',
  'Health & Wellness',
  'Legal & Compliance',
  'Life, Mindset & Relationships',
  'Technology & AI',
  'Education & Admissions',
  'Business & Entrepreneurship',
  'Real Estate & Relocation',
] as const;

export const INSTITUTION_SECTORS = [
  'Corporate & Enterprise',
  'Universities & Colleges',
  'K-12 & Vocational Institutes',
  'Hospitals & Healthcare Systems',
  'Manufacturing & Industrial Plants',
  'Government & Public Sector',
  'Finance, Banking & Legal',
  'NGOs & Community Life Institutes',
] as const;

export const INSTITUTION_TRAINING_FIELDS = [
  'Engineering, Cloud & AI',
  'Healthcare & Clinical Safety',
  'Manufacturing & Production Ops',
  'Finance, AML & Wealth Governance',
  'Law, Ethics & Regulatory Compliance',
  'Leadership & Career Readiness',
  'Education, Pedagogy & Trades',
  'Agriculture, Climate & Energy',
  'Life Skills, Wellness & Community',
] as const;

export const TRAINING_ACTIVITY_TYPES = [
  'Production Floor SOP Run',
  'Clinical Ward Rotation',
  'Field & Crisis Drill',
  'Live Workshop & Cohort',
  'Apprenticeship & Shadowing',
  'Equipment & Lab Qualification',
  'Safety & Compliance Audit',
  'Self-Paced Digital Curriculum',
] as const;

export type CurrencyCode = 'KES' | 'UGX' | 'TZS' | 'RWF' | 'ETB' | 'USD';

export interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  symbol: string;
  rateFromUsd: number;
  decimals: number;
}

export const DEFAULT_CURRENCY: CurrencyCode = 'KES';

export const CURRENCY_OPTIONS: CurrencyMeta[] = [
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES', rateFromUsd: 129, decimals: 0 },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'UGX', rateFromUsd: 3700, decimals: 0 },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TZS', rateFromUsd: 2680, decimals: 0 },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RWF', rateFromUsd: 1350, decimals: 0 },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'ETB', rateFromUsd: 124, decimals: 0 },
  { code: 'USD', name: 'US Dollar', symbol: '$', rateFromUsd: 1, decimals: 2 },
];

export const EH_CONFIG = {
  PLATFORM_NAME: 'ExpertHub',
  DEFAULT_CURRENCY: 'KES' as CurrencyCode,
  POLL_INTERVAL_MS: 30000,
  CATEGORIES: [
    'Distributed Systems',
    'Applied AI & ML',
    'Cloud Security',
    'Product Strategy',
    'Enterprise Leadership',
    'Compliance & Risk',
    'Career Growth',
    'Personal Finance',
  ],
  DEMO_ACCOUNTS: [
    { role: 'admin' as const, label: 'Platform Admin', email: 'admin@platform.com', pass: 'admin123', hint: 'Elena Vance · Full Governance' },
    { role: 'expert' as const, label: 'Lead Expert', email: 'expert@platform.com', pass: 'expert123', hint: 'Dr. Sarah Kimani · Advisory & Courses' },
    { role: 'learner' as const, label: 'Learner', email: 'learner@platform.com', pass: 'learner123', hint: 'Alex Rivera · E-School & Sessions' },
    { role: 'institution' as const, label: 'Institution Ops', email: 'ops@acme.com', pass: 'ops123', hint: 'Acme Corp Academy · Enterprise B2B' },
  ],
};
