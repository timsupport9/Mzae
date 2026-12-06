/* 02-api.js — Harmonized Fetch Wrapper, Auth Refresh & Full Data Loader */
(function (global) {
  'use strict';

  function saveSession(token, refresh, user) {
    S.token = token || '';
    S.refresh = refresh || S.refresh;
    S.user = user || S.user;
    if (token) localStorage.setItem('eh_token', token);
    if (refresh) localStorage.setItem('eh_refresh', refresh);
  }

  function clearSession() {
    S.token = '';
    S.refresh = '';
    S.user = null;
    localStorage.removeItem('eh_token');
    localStorage.removeItem('eh_refresh');
  }

  async function api(path, options) {
    var opts = options || {};
    var headers = Object.assign({}, opts.headers || {});
    if (S.token) headers['Authorization'] = 'Bearer ' + S.token;
    if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    var body = opts.body && !(opts.body instanceof FormData) && typeof opts.body !== 'string'
      ? JSON.stringify(opts.body)
      : opts.body;

    var res = await fetch('/api' + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: body
    });

    if (res.status === 401 && S.refresh && path !== '/auth/refresh') {
      var refRes = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: S.refresh })
      });
      if (refRes.ok) {
        var refData = await refRes.json();
        saveSession(refData.token, S.refresh, S.user);
        headers['Authorization'] = 'Bearer ' + S.token;
        res = await fetch('/api' + path, { method: opts.method || 'GET', headers: headers, body: body });
      }
    }

    var ct = res.headers.get('content-type') || '';
    var data = ct.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
      throw new Error((data && data.error) ? data.error : ('Request failed (' + res.status + ')'));
    }
    return data;
  }

  function arr(res, key) {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (key && Array.isArray(res[key])) return res[key];
    return [];
  }

  async function loadAllData() {
    if (!S.token || !S.user) return;
    var role = S.user.role;
    var safe = function (p) { return api(p).catch(function () { return null; }); };

    var [notifs, courses, events, consults] = await Promise.all([
      safe('/common/notifications'),
      safe('/eschool/courses'),
      safe('/common/events'),
      safe('/common/consultations')
    ]);

    S.notifications = arr(notifs, 'notifications');
    S.courses = arr(courses, 'courses');
    S.events = arr(events, 'events');
    S.consultations = arr(consults, 'consultations');

    if (role === 'admin') {
      var [users, insts, tx, payouts, coupons, claims, tickets, reviews, disputes, logs] = await Promise.all([
        safe('/admin/users'),
        safe('/admin/institutions'),
        safe('/admin/transactions'),
        safe('/admin/payouts'),
        safe('/admin/coupons'),
        safe('/admin/claims'),
        safe('/admin/tickets'),
        safe('/admin/reviews'),
        safe('/admin/disputes'),
        safe('/admin/audit-logs')
      ]);
      S.users = arr(users, 'users');
      S.instData.institutions = arr(insts, 'institutions');
      S.transactions = arr(tx, 'transactions');
      S.payouts = arr(payouts, 'payouts');
      S.coupons = arr(coupons, 'coupons');
      S.claims = arr(claims, 'claims');
      S.tickets = arr(tickets, 'tickets');
      S.reviews = arr(reviews, 'reviews');
      S.disputes = arr(disputes, 'disputes');
      S.auditLogs = arr(logs, 'logs');
    } else if (role === 'expert') {
      var [slots, tiers, avail, timeOff, portfolio, questions, earnings, withdrawals, rev, stats] = await Promise.all([
        safe('/experts/me/slots'),
        safe('/experts/me/tiers'),
        safe('/expert/availability'),
        safe('/expert/time-off'),
        safe('/expert/portfolio'),
        safe('/expert/questions'),
        safe('/expert/earnings'),
        safe('/expert/withdrawals'),
        safe('/expert/reviews'),
        safe('/expert/dashboard-stats')
      ]);
      S.expertSlots = arr(slots, 'slots');
      S.expertTiers = arr(tiers, 'tiers');
      S.expertAvailability = arr(avail, 'availability');
      S.expertTimeOff = arr(timeOff, 'timeOff');
      S.expertPortfolio = arr(portfolio, 'items');
      S.expertQuestions = arr(questions, 'questions');
      S.expertEarnings = earnings || null;
      S.expertWithdrawals = arr(withdrawals, 'payouts');
      S.expertReviews = arr(rev, 'reviews');
      S.expertStats = (stats && stats.stats) || stats || null;
    } else if (role === 'learner') {
      var [experts, enrolls, wallet, txL, claimsL, ticketsL, certs, shortlist, pkgs, wish, xp, badges, paths, bundles, refunds] = await Promise.all([
        safe('/user/experts'),
        safe('/user/enrollments'),
        safe('/user/wallet'),
        safe('/user/transactions'),
        safe('/user/claims'),
        safe('/user/tickets'),
        safe('/user/certificates'),
        safe('/user/shortlist'),
        safe('/user/packages'),
        safe('/user/wishlist'),
        safe('/user/xp'),
        safe('/user/badges'),
        safe('/user/learning-paths'),
        safe('/user/bundles'),
        safe('/user/refunds')
      ]);
      S.experts = arr(experts, 'experts');
      S.enrollments = arr(enrolls, 'enrollments');
      S.wallet = wallet || { balance: 0, ledger: [] };
      S.transactions = arr(txL, 'transactions');
      S.claims = arr(claimsL, 'claims');
      S.tickets = arr(ticketsL, 'tickets');
      S.certificates = arr(certs, 'certificates');
      S.shortlist = arr(shortlist, 'shortlist');
      S.userPackages = arr(pkgs, 'packages');
      S.wishlists = arr(wish, 'items');
      S.xp = xp || { xp: 0, current_streak: 0, longest_streak: 0 };
      S.badges = arr(badges, 'badges');
      S.learningPaths = arr(paths, 'paths');
      S.bundles = arr(bundles, 'bundles');
      S.userRefunds = arr(refunds, 'refunds');
    } else if (role === 'institution') {
      var [instStats, instAnalytics, progs, cohorts, trainees, sessions, assessments, qbank, projects, proctor, certsI, skills, compliance, succession, budgets, campuses, announcements, keys, webhooks, sso, approvals, orgUnits, team, branding] = await Promise.all([
        safe('/institution/stats'),
        safe('/institution/analytics'),
        safe('/institution/programmes'),
        safe('/institution/cohorts'),
        safe('/institution/trainees'),
        safe('/institution/sessions'),
        safe('/institution/assessments'),
        safe('/institution/question-bank'),
        safe('/institution/projects'),
        safe('/institution/exam-proctor-sessions'),
        safe('/institution/certificates'),
        safe('/institution/skills'),
        safe('/institution/compliance-rules'),
        safe('/institution/succession'),
        safe('/institution/budgets'),
        safe('/institution/campuses'),
        safe('/institution/announcements'),
        safe('/institution/api-keys'),
        safe('/institution/webhooks'),
        safe('/institution/sso'),
        safe('/institution/approvals'),
        safe('/institution/org-units'),
        safe('/institution/team'),
        safe('/institution/branding')
      ]);
      S.instData = Object.assign(S.instData || {}, {
        overview: (instStats && instStats.stats) || {},
        analytics: instAnalytics || {},
        programmes: arr(progs, 'programmes'),
        cohorts: arr(cohorts, 'cohorts'),
        trainees: arr(trainees, 'trainees'),
        sessions: arr(sessions, 'sessions'),
        assessments: arr(assessments, 'assessments'),
        questionBank: arr(qbank, 'questions'),
        projects: arr(projects, 'projects'),
        proctorSessions: arr(proctor, 'sessions'),
        certificates: arr(certsI, 'certificates'),
        skills: arr(skills, 'skills'),
        compliance: arr(compliance, 'rules'),
        succession: arr(succession, 'assignments'),
        successionTrainees: arr(succession, 'trainees'),
        budgets: arr(budgets, 'budgets'),
        campuses: arr(campuses, 'campuses'),
        announcements: arr(announcements, 'announcements'),
        apiKeys: arr(keys, 'keys'),
        webhooks: arr(webhooks, 'webhooks'),
        sso: sso || {},
        approvals: arr(approvals, 'approvals'),
        orgUnits: arr(orgUnits, 'units'),
        team: arr(team, 'members'),
        branding: (branding && branding.branding) || {}
      });
    }
  }

  async function loadCourseCurriculum(courseId) {
    if (!courseId) return;
    S.editingCourseId = Number(courseId);
    var data = await api('/eschool/courses/' + courseId + '/curriculum');
    var modules = (data && data.modules) || [];
    var lessons = [];
    modules.forEach(function (m) {
      if (Array.isArray(m.lessons)) lessons = lessons.concat(m.lessons);
    });
    S.editingCurriculum = { modules: modules, lessons: lessons };
  }

  global.api = api;
  global.saveSession = saveSession;
  global.clearSession = clearSession;
  global.loadAllData = loadAllData;
  global.loadCourseCurriculum = loadCourseCurriculum;
})(window);
