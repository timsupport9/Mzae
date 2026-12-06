/* 15-router.js — Harmonized Client Hash Router, Layout Shell & Event Binding */
(function (global) {
  'use strict';

  function getTabsForRole(role) {
    if (role === 'admin') return ADMIN_TABS;
    if (role === 'expert') return EXPERT_TABS;
    if (role === 'institution') return INST_TABS;
    return USER_TABS;
  }

  function renderDashboardShell() {
    var tabs = getTabsForRole(S.user.role);
    var body = S.user.role === 'admin' ? renderAdminDashboard()
      : S.user.role === 'expert' ? renderExpertDashboard()
      : S.user.role === 'institution' ? renderInstDashboard()
      : renderUserDashboard();

    return '<div class="eh-shell">' +
      '<aside class="eh-sidebar">' +
        '<div style="padding:6px 8px 14px;border-bottom:1px solid var(--border);margin-bottom:8px;">' +
          '<strong style="font-size:17px;">ExpertHub</strong>' +
          '<div style="font-size:12px;color:var(--text-muted);">' + esc(S.user.name) + ' · ' + esc(S.user.role) + '</div>' +
        '</div>' +
        tabs.map(function (t) {
          return '<button class="eh-nav-btn ' + (S.tab === t.id ? 'active' : '') + '" data-action="switch-tab" data-tab="' + t.id + '">' + esc(t.label) + '</button>';
        }).join('') +
        '<div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:6px;">' +
          '<button class="eh-btn eh-btn-sm" data-action="toggle-theme">Toggle Theme</button>' +
          '<button class="eh-btn eh-btn-sm" data-action="logout">Sign Out</button>' +
        '</div>' +
      '</aside>' +
      '<div class="eh-main">' +
        '<header class="eh-topbar">' +
          '<strong style="font-size:15px;">' + esc(S.user.role.toUpperCase() + ' / ' + S.tab) + '</strong>' +
          '<a class="eh-btn eh-btn-sm" href="/">Open Modern React App</a>' +
        '</header>' +
        '<main class="eh-content">' + body + '</main>' +
      '</div>' +
    '</div>';
  }

  function bindDynamicEvents() {
    var bindFilter = function (id, key) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () { S.filters[key] = el.value; render(); });
    };
    bindFilter('admin-users-search', 'adminUsersSearch');
    bindFilter('user-course-search', 'courseSearch');
    bindFilter('user-expert-search', 'expertSearch');

    var roleSel = document.getElementById('admin-users-role');
    if (roleSel) roleSel.addEventListener('change', function () { S.filters.adminUsersRole = roleSel.value; render(); });

    var statusSel = document.getElementById('builder-course-status');
    if (statusSel) {
      statusSel.addEventListener('change', async function () {
        await api('/expert/courses/' + statusSel.getAttribute('data-id'), { method: 'PUT', body: { status: statusSel.value } });
        showToast('Course status updated', 'success');
        await loadAllData();
      });
    }

    document.querySelectorAll('.row-select-user').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var id = Number(chk.getAttribute('data-id'));
        if (chk.checked && S.selectedRows.users.indexOf(id) === -1) S.selectedRows.users.push(id);
        if (!chk.checked) S.selectedRows.users = S.selectedRows.users.filter(function (x) { return x !== id; });
      });
    });

    document.querySelectorAll('.row-select-course').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var id = Number(chk.getAttribute('data-id'));
        if (chk.checked && S.selectedRows.courses.indexOf(id) === -1) S.selectedRows.courses.push(id);
        if (!chk.checked) S.selectedRows.courses = S.selectedRows.courses.filter(function (x) { return x !== id; });
      });
    });

    if (S.user && S.user.role === 'institution' && S.tab === 'succession') {
      bindSuccessionDragDrop();
    }
  }

  function render() {
    var root = document.getElementById('app');
    if (!root) return;
    var hash = location.hash || '#/';
    S.route = hash;

    if (hash.startsWith('#/verify/')) {
      var serial = hash.replace('#/verify/', '');
      root.innerHTML = renderVerifyCertPage(serial);
      api('/verify/' + encodeURIComponent(serial)).then(function (data) {
        var box = document.getElementById('verify-result');
        if (box) box.innerHTML = data && data.valid
          ? 'Valid Certificate issued to <strong>' + esc(data.recipient_name || data.trainee_name) + '</strong>.'
          : 'Certificate serial not found.';
      }).catch(function () {});
      return;
    }

    if (!S.user) {
      if (hash === '#/login') root.innerHTML = renderLoginPage();
      else if (hash === '#/register') root.innerHTML = renderRegisterPage();
      else if (hash === '#/forgot') root.innerHTML = renderForgotPage();
      else root.innerHTML = renderLandingPage();
      return;
    }

    root.innerHTML = renderDashboardShell();
    bindDynamicEvents();
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    Promise.resolve(handleInstAction(action, btn)).then(function (handled) {
      if (!handled) return handleCommonAction(action, btn);
    }).catch(function (err) {
      showToast(err.message || 'Action failed', 'error');
    });
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    e.preventDefault();
    var run = async function () {
      if (form.id === 'login-form') {
        var fd = new FormData(form);
        var res = await api('/auth/login', { method: 'POST', body: { email: fd.get('email'), password: fd.get('password') } });
        saveSession(res.token, res.refresh, res.user);
        await loadAllData();
        location.hash = res.user.role === 'institution' ? '#/institution/dashboard' : '#/dashboard';
      } else if (form.id === 'register-form') {
        var fdr = new FormData(form);
        var rr = await api('/auth/register', { method: 'POST', body: { name: fdr.get('name'), email: fdr.get('email'), password: fdr.get('password'), role: fdr.get('role') } });
        showToast(rr.message || 'Registered!', 'success');
        location.hash = '#/login';
      } else if (form.id === 'availability-form') {
        await saveAvailability(form);
      } else if (form.id === 'timeoff-form') {
        await requestTimeOff(form);
      } else if (form.id === 'withdrawal-form') {
        await requestWithdrawal(form);
      } else if (form.id === 'expert-profile-form') {
        await updateExpertProfile(form);
      } else if (form.id === 'add-module-form') {
        var fdm = new FormData(form);
        var cid = form.getAttribute('data-course');
        await api('/expert/courses/' + cid + '/modules', { method: 'POST', body: { title: fdm.get('title'), description: fdm.get('description') } });
        await loadCourseCurriculum(cid);
        closeModal();
        render();
      } else if (form.id === 'add-lesson-form') {
        var fdl = new FormData(form);
        var cidL = form.getAttribute('data-course');
        await api('/expert/courses/' + cidL + '/lessons', { method: 'POST', body: { module_id: Number(form.getAttribute('data-module')), title: fdl.get('title'), type: fdl.get('type'), content: fdl.get('content') } });
        await loadCourseCurriculum(cidL);
        closeModal();
        render();
      } else if (form.id === 'compliance-rule-form') {
        var fdc = new FormData(form);
        await api('/institution/compliance-rules', { method: 'POST', body: { name: fdc.get('name'), target_department: fdc.get('target_department'), deadline_days: Number(fdc.get('deadline_days')) } });
        await loadAllData();
        closeModal();
        render();
      } else if (form.id === 'org-unit-form') {
        var fdo = new FormData(form);
        await api('/institution/org-units', { method: 'POST', body: { name: fdo.get('name'), cost_centre: fdo.get('cost_centre') } });
        await loadAllData();
        closeModal();
        render();
      }
    };
    run().catch(function (err) { showToast(err.message || 'Submit failed', 'error'); });
  });

  window.addEventListener('hashchange', render);

  async function init() {
    document.documentElement.classList.toggle('dark', S.theme === 'dark');
    if (S.token) {
      try {
        var me = await api('/auth/me');
        S.user = me.user;
        await loadAllData();
      } catch (_e) {
        clearSession();
      }
    }
    render();
  }

  global.render = render;
  init();
})(window);
