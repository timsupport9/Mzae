/* 13-actions-common.js — Harmonized Action Dispatcher & Missing Expert/Admin/Learner Handlers */
(function (global) {
  'use strict';

  async function saveAvailability(form) {
    var fd = new FormData(form);
    await api('/expert/availability', { method: 'PUT', body: { timezone: fd.get('timezone') } });
    showToast('Availability schedule saved', 'success');
  }

  async function requestTimeOff(form) {
    var fd = new FormData(form);
    await api('/experts/me/block-time', {
      method: 'POST',
      body: { start_date: fd.get('start_date'), end_date: fd.get('end_date'), reason: fd.get('reason') }
    });
    showToast('Time off blocked', 'success');
    await loadAllData();
    render();
  }

  async function requestWithdrawal(form) {
    var fd = new FormData(form);
    await api('/expert/withdrawals', {
      method: 'POST',
      body: { amount: Number(fd.get('amount')), method: fd.get('method') }
    });
    showToast('Withdrawal request submitted', 'success');
    await loadAllData();
    render();
  }

  async function updateExpertProfile(form) {
    var fd = new FormData(form);
    await api('/expert/profile', {
      method: 'PUT',
      body: { specialization: fd.get('specialization'), hourly_rate: Number(fd.get('hourly_rate')), bio: fd.get('bio') }
    });
    showToast('Expert profile updated', 'success');
    await loadAllData();
    render();
  }

  function exportAnalyticsSnapshot() {
    var rows = ['metric,value', 'users,' + (S.users || []).length, 'courses,' + (S.courses || []).length, 'consultations,' + (S.consultations || []).length];
    downloadFile('experthub-analytics-snapshot.csv', rows.join('\n'), 'text/csv');
    showToast('Analytics snapshot exported', 'success');
  }

  function exportCourseAnalytics(courseId) {
    var c = (S.courses || []).find(function (x) { return x.id === Number(courseId); });
    if (!c) return;
    downloadFile('course-' + c.id + '-analytics.csv', 'id,title,status,price\n' + c.id + ',"' + c.title + '",' + c.status + ',' + c.price, 'text/csv');
    showToast('Course analytics exported', 'success');
  }

  async function handleCommonAction(action, el) {
    if (action === 'close-modal' || action === 'close-modal-backdrop') {
      if (action === 'close-modal-backdrop' && el !== event.target) return;
      closeModal();
      return;
    }
    if (action === 'nav') {
      location.hash = el.getAttribute('data-route') || '#/';
      return;
    }
    if (action === 'demo-login') {
      var res = await api('/auth/login', {
        method: 'POST',
        body: { email: el.getAttribute('data-email'), password: el.getAttribute('data-pass') }
      });
      saveSession(res.token, res.refresh, res.user);
      location.hash = res.user.role === 'institution' ? '#/institution/dashboard' : '#/dashboard';
      return;
    }
    if (action === 'switch-tab') {
      S.tab = el.getAttribute('data-tab') || 'overview';
      localStorage.setItem('eh_tab', S.tab);
      render();
      return;
    }
    if (action === 'toggle-theme') {
      S.theme = S.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('eh_theme', S.theme);
      document.documentElement.classList.toggle('dark', S.theme === 'dark');
      return;
    }
    if (action === 'logout') {
      await api('/auth/logout', { method: 'POST' }).catch(function () {});
      clearSession();
      location.hash = '#/login';
      return;
    }
    if (action === 'new-institution' || action === 'edit-institution') {
      openInstitutionModal(el.getAttribute('data-id'));
      return;
    }
    if (action === 'open-course-builder') {
      var cid = el.getAttribute('data-id');
      await loadCourseCurriculum(cid);
      S.tab = 'courseBuilder';
      render();
      return;
    }
    if (action === 'add-course-module') {
      openAddModuleModal(el.getAttribute('data-id'));
      return;
    }
    if (action === 'add-course-lesson') {
      openAddLessonModal(el.getAttribute('data-course'), el.getAttribute('data-module'));
      return;
    }
    if (action === 'bulk-publish-courses') {
      if (!S.selectedRows.courses.length) return showToast('Select at least one course', 'error');
      await Promise.all(S.selectedRows.courses.map(function (id) {
        return api('/expert/courses/' + id, { method: 'PUT', body: { status: 'published' } });
      }));
      S.selectedRows.courses = [];
      showToast('Selected courses published', 'success');
      await loadAllData();
      render();
      return;
    }
    if (action === 'resume-course') {
      await openCoursePlayer(el.getAttribute('data-course'));
      return;
    }
    if (action === 'complete-lesson') {
      await api('/eschool/lessons/' + el.getAttribute('data-lesson') + '/progress', { method: 'POST', body: { completed: true } });
      showToast('Lesson marked completed', 'success');
      await loadAllData();
      closeModal();
      render();
      return;
    }
    if (action === 'view-course-analytics') {
      openCourseAnalyticsModal(el.getAttribute('data-id'));
      return;
    }
    if (action === 'export-analytics-snapshot') {
      exportAnalyticsSnapshot();
      return;
    }
    if (action === 'export-course-analytics') {
      exportCourseAnalytics(el.getAttribute('data-id'));
      return;
    }
    if (action === 'open-dispute-detail') {
      openDisputeDetailModal(el.getAttribute('data-id'));
      return;
    }
    if (action === 'view-public-profile') {
      openModal('Public Expert Card', '<p><strong>' + esc(S.user.name) + '</strong></p><p>' + esc(S.user.specialization || 'Expert') + '</p><p>' + esc(S.user.bio || '') + '</p>');
      return;
    }
    if (action === 'view-certificate') {
      location.hash = '#/verify/' + (el.getAttribute('data-serial') || '');
      return;
    }
    if (action === 'enroll-course') {
      await api('/eschool/enroll', { method: 'POST', body: { course_id: Number(el.getAttribute('data-id')) } });
      showToast('Enrolled in course', 'success');
      await loadAllData();
      render();
    }
  }

  global.saveAvailability = saveAvailability;
  global.requestTimeOff = requestTimeOff;
  global.requestWithdrawal = requestWithdrawal;
  global.updateExpertProfile = updateExpertProfile;
  global.handleCommonAction = handleCommonAction;
})(window);
