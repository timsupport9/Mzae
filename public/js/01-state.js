/* 01-state.js — Harmonized Application State & Configuration */
(function (global) {
  'use strict';

  var CONFIG = {
    POLL_INTERVAL_MS: 30000,
    PLATFORM_FEE_RATE: 0.15,
    CURRENCY: localStorage.getItem('eh_currency') || 'KES',
    CURRENCY_RATES: { KES: 129, UGX: 3700, TZS: 2680, RWF: 1350, ETB: 124, USD: 1 },
    CATEGORIES: [
      'Distributed Systems',
      'Applied AI & ML',
      'Cloud Security',
      'Product Strategy',
      'Enterprise Leadership',
      'Compliance & Risk'
    ],
    BADGES: [
      { id: 'first-lesson', name: 'First Steps', desc: 'Completed your first lesson' },
      { id: 'streak-7', name: '7-Day Streak', desc: 'Maintained a 7-day learning streak' },
      { id: 'quiz-ace', name: 'Quiz Ace', desc: 'Scored 85%+ on an interactive quiz' },
      { id: 'certified', name: 'Verified Graduate', desc: 'Earned a verified ExpertHub certificate' }
    ]
  };

  var S = {
    token: localStorage.getItem('eh_token') || '',
    refresh: localStorage.getItem('eh_refresh') || '',
    user: null,
    theme: localStorage.getItem('eh_theme') || 'light',
    tab: localStorage.getItem('eh_tab') || 'overview',
    route: location.hash || '#/',
    selectedRows: { users: [], courses: [], trainees: [], certs: [] },
    filters: {
      adminUsersSearch: '',
      adminUsersRole: 'all',
      adminConsultStatus: 'all',
      expertConsultStatus: 'all',
      courseSearch: '',
      courseType: 'all',
      courseLevel: 'all',
      expertSearch: '',
      instProgSearch: '',
      instQBankSearch: '',
      instMarketSearch: '',
      campusId: 'all'
    },
    editingCourseId: null,
    editingCurriculum: { modules: [], lessons: [] },
    activeQuiz: null,
    users: [],
    experts: [],
    courses: [],
    enrollments: [],
    wishlists: [],
    learningPaths: [],
    bundles: [],
    consultations: [],
    notifications: [],
    transactions: [],
    payouts: [],
    coupons: [],
    claims: [],
    tickets: [],
    reviews: [],
    events: [],
    disputes: [],
    auditLogs: [],
    broadcasts: [],
    settings: {},
    wallet: { balance: 0, ledger: [] },
    xp: { xp: 0, current_streak: 0, longest_streak: 0 },
    badges: [],
    certificates: [],
    shortlist: [],
    userPackages: [],
    userRefunds: [],
    watchHistory: [],
    expertSlots: [],
    expertTiers: [],
    expertAvailability: [],
    expertTimeOff: [],
    expertPortfolio: [],
    expertQuestions: [],
    expertEarnings: null,
    expertWithdrawals: [],
    expertReviews: [],
    expertStats: null,
    instData: {},
    pollTimer: null
  };

  global.EH_CONFIG = CONFIG;
  global.S = S;
})(window);
