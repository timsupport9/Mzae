/* 09-dash-user.js — Harmonized Learner Dashboard (Fixed resume-course data-course, filters, quiz & package credits) */
(function (global) {
  'use strict';

  var USER_TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'eschool', label: 'E-School Catalog' },
    { id: 'mylearning', label: 'My Learning' },
    { id: 'paths', label: 'Learning Paths' },
    { id: 'certificates', label: 'Certificates' },
    { id: 'experts', label: 'Find Experts' },
    { id: 'consultations', label: 'My Consultations' },
    { id: 'wallet', label: 'Wallet & Packages' },
    { id: 'profile', label: 'Profile' }
  ];

  function renderUserDashboard() {
    var tab = S.tab || 'overview';
    if (tab === 'overview') {
      return '<div class="eh-grid eh-grid-4">' +
          statCard('XP Points', (S.xp && S.xp.xp) || 0, 'Streak: ' + ((S.xp && S.xp.current_streak) || 0) + ' days') +
          statCard('Enrolled Courses', (S.enrollments || []).length, 'Active E-School') +
          statCard('Wallet Balance', fmtCurrency((S.wallet && S.wallet.balance) || 0), 'Available credit') +
          statCard('Certificates', (S.certificates || []).length, 'Verified credentials') +
        '</div>';
    }

    if (tab === 'eschool') {
      var q = (S.filters.courseSearch || '').toLowerCase();
      var list = (S.courses || []).filter(function (c) {
        return !q || c.title.toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q);
      });
      return '<div class="eh-card">' +
        '<div style="display:flex;gap:10px;margin-bottom:14px;">' +
          '<input class="eh-input" id="user-course-search" placeholder="Search E-School catalog..." value="' + esc(S.filters.courseSearch || '') + '" />' +
        '</div>' +
        '<div class="eh-grid eh-grid-2">' + list.map(function (c) {
          return '<div class="eh-card" style="background:var(--surface-alt);">' +
            '<strong>' + esc(c.title) + '</strong>' +
            '<div style="font-size:12.5px;color:var(--text-muted);margin:4px 0 10px;">' + esc(c.category) + ' · ' + esc(c.level || 'Intermediate') + ' · ' + fmtCurrency(c.price) + '</div>' +
            '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="enroll-course" data-id="' + c.id + '">Enroll Now</button>' +
          '</div>';
        }).join('') + '</div></div>';
    }

    if (tab === 'mylearning') {
      return '<div class="eh-grid eh-grid-2">' + (S.enrollments || []).map(function (e) {
        return '<div class="eh-card">' +
          '<h4>' + esc(e.course_title || 'Course #' + e.course_id) + '</h4>' +
          '<p style="font-size:13px;color:var(--text-muted);margin:6px 0;">Progress: ' + (e.progress_pct || 0) + '%</p>' +
          '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="resume-course" data-course="' + e.course_id + '">Resume Course</button>' +
        '</div>';
      }).join('') + '</div>';
    }

    if (tab === 'certificates') {
      return '<div class="eh-grid eh-grid-2">' + (S.certificates || []).map(function (c) {
        return '<div class="eh-card">' +
          '<strong>' + esc(c.course_title) + '</strong>' +
          '<div class="eh-num" style="font-size:12.5px;color:var(--text-muted);margin:6px 0;">Serial: ' + esc(c.serial_number) + '</div>' +
          '<button class="eh-btn eh-btn-sm" data-action="view-certificate" data-serial="' + esc(c.serial_number) + '">Inspect Certificate</button>' +
        '</div>';
      }).join('') + '</div>';
    }

    if (tab === 'experts') {
      var qE = (S.filters.expertSearch || '').toLowerCase();
      var exps = (S.experts || []).filter(function (ex) {
        return !qE || ex.name.toLowerCase().includes(qE) || (ex.specialization || '').toLowerCase().includes(qE);
      });
      return '<div class="eh-card">' +
        '<input class="eh-input" id="user-expert-search" placeholder="Search experts by name or specialization..." value="' + esc(S.filters.expertSearch || '') + '" style="margin-bottom:14px;" />' +
        '<div class="eh-grid eh-grid-2">' + exps.map(function (ex) {
          return '<div class="eh-card" style="background:var(--surface-alt);">' +
            '<strong>' + esc(ex.name) + '</strong>' +
            '<div style="font-size:12.5px;color:var(--text-muted);margin:4px 0 10px;">' + esc(ex.specialization) + ' · ' + fmtCurrency(ex.hourly_rate) + '/hr</div>' +
            '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="instant-connect" data-id="' + ex.id + '">Book / Instant Connect</button>' +
          '</div>';
        }).join('') + '</div></div>';
    }

    return '<div class="eh-card"><h3>Learner · ' + esc(tab) + '</h3><p style="color:var(--text-muted);margin-top:8px;">Consultations: ' + (S.consultations || []).length + ' · Packages: ' + (S.userPackages || []).length + '</p></div>';
  }

  global.USER_TABS = USER_TABS;
  global.renderUserDashboard = renderUserDashboard;
})(window);
