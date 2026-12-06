/* 08-dash-expert.js — Harmonized Expert Dashboard (Fixed Course Builder, Bulk Publish, Q&A & Payouts) */
(function (global) {
  'use strict';

  var EXPERT_TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'consultations', label: 'Consultations' },
    { id: 'slots', label: 'Availability & Slots' },
    { id: 'courses', label: 'My Courses' },
    { id: 'courseBuilder', label: 'Course Builder' },
    { id: 'questions', label: 'Public Q&A' },
    { id: 'earnings', label: 'Earnings & Payouts' },
    { id: 'profile', label: 'Profile' }
  ];

  function renderExpertDashboard() {
    var tab = S.tab || 'overview';
    if (tab === 'overview') {
      var stats = S.expertStats || {};
      return '<div class="eh-grid eh-grid-4">' +
          statCard('Net Earnings', fmtCurrency((S.expertEarnings && S.expertEarnings.net_earnings) || S.user.total_earnings || 0), 'After platform fee') +
          statCard('Sessions', (S.consultations || []).length, 'Booked consultations') +
          statCard('Courses', (S.courses || []).filter(function (c) { return c.expert_id === S.user.id; }).length, 'Authored catalog') +
          statCard('Avg Rating', (stats.average_rating || S.user.average_rating || 4.9) + ' / 5', 'Verified reviews') +
        '</div>';
    }

    if (tab === 'courses') {
      var mine = (S.courses || []).filter(function (c) { return c.expert_id === S.user.id; });
      return '<div class="eh-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<h3>My Authored Courses</h3>' +
          '<div style="display:flex;gap:8px;">' +
            '<button class="eh-btn eh-btn-sm" data-action="bulk-publish-courses">Bulk Publish Selected</button>' +
            '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="new-course">New Course</button>' +
          '</div>' +
        '</div>' +
        '<div class="eh-table-wrap"><table class="eh-table">' +
          '<thead><tr><th>Select</th><th>Title</th><th>Category</th><th>Status</th><th>Price</th><th>Actions</th></tr></thead>' +
          '<tbody>' + mine.map(function (c) {
            var chk = S.selectedRows.courses.indexOf(c.id) !== -1 ? ' checked' : '';
            return '<tr>' +
              '<td><input type="checkbox" class="row-select-course" data-id="' + c.id + '"' + chk + ' /></td>' +
              '<td>' + esc(c.title) + '</td>' +
              '<td>' + esc(c.category) + '</td>' +
              '<td>' + esc(c.status) + '</td>' +
              '<td class="eh-num">' + fmtCurrency(c.price) + '</td>' +
              '<td style="display:flex;gap:6px;">' +
                '<button class="eh-btn eh-btn-sm" data-action="open-course-builder" data-id="' + c.id + '">Builder</button>' +
                '<button class="eh-btn eh-btn-sm" data-action="view-course-analytics" data-id="' + c.id + '">Analytics</button>' +
              '</td></tr>';
          }).join('') + '</tbody></table></div></div>';
    }

    if (tab === 'courseBuilder') {
      var course = (S.courses || []).find(function (c) { return c.id === S.editingCourseId; }) || (S.courses || []).find(function (c) { return c.expert_id === S.user.id; });
      if (!course) return '<div class="eh-card"><p>Create a course first to open the builder.</p></div>';
      var mods = (S.editingCurriculum && S.editingCurriculum.modules) || [];
      var lessons = (S.editingCurriculum && S.editingCurriculum.lessons) || [];
      return '<div class="eh-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">' +
          '<h3>Course Builder · ' + esc(course.title) + '</h3>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<select class="eh-select" id="builder-course-status" data-id="' + course.id + '">' +
              '<option value="draft"' + (course.status === 'draft' ? ' selected' : '') + '>Draft</option>' +
              '<option value="published"' + (course.status === 'published' ? ' selected' : '') + '>Published</option>' +
              '<option value="archived"' + (course.status === 'archived' ? ' selected' : '') + '>Archived</option>' +
            '</select>' +
            '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="add-course-module" data-id="' + course.id + '">+ Module</button>' +
          '</div>' +
        '</div>' +
        mods.map(function (m) {
          var mLessons = lessons.filter(function (l) { return l.module_id === m.id; });
          return '<div class="eh-card" style="margin-bottom:10px;background:var(--surface-alt);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<strong>' + esc(m.title) + '</strong>' +
              '<button class="eh-btn eh-btn-sm" data-action="add-course-lesson" data-course="' + course.id + '" data-module="' + m.id + '">+ Lesson</button>' +
            '</div>' +
            '<ul style="margin:8px 0 0 18px;font-size:13.5px;">' +
              mLessons.map(function (l) { return '<li>' + esc(l.title) + ' (' + esc(l.type || 'video') + ')</li>'; }).join('') +
            '</ul></div>';
        }).join('') +
      '</div>';
    }

    if (tab === 'slots') {
      return '<div class="eh-grid eh-grid-2">' +
        '<div class="eh-card"><h3 style="margin-bottom:10px;">Weekly Availability</h3>' +
          '<form id="availability-form" style="display:flex;flex-direction:column;gap:10px;">' +
            '<input class="eh-input" name="timezone" value="' + esc(S.user.timezone || 'UTC') + '" placeholder="Timezone" />' +
            '<button class="eh-btn eh-btn-primary" type="submit">Save Availability</button>' +
          '</form>' +
        '</div>' +
        '<div class="eh-card"><h3 style="margin-bottom:10px;">Request Time Off</h3>' +
          '<form id="timeoff-form" style="display:flex;flex-direction:column;gap:10px;">' +
            '<input class="eh-input" type="date" name="start_date" required />' +
            '<input class="eh-input" type="date" name="end_date" required />' +
            '<input class="eh-input" name="reason" placeholder="Reason" />' +
            '<button class="eh-btn" type="submit">Block Time Off</button>' +
          '</form>' +
        '</div></div>';
    }

    if (tab === 'earnings') {
      return '<div class="eh-card"><h3 style="margin-bottom:12px;">Request Payout Withdrawal</h3>' +
        '<form id="withdrawal-form" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">' +
          '<input class="eh-input" style="max-width:180px;" type="number" name="amount" min="10" required placeholder="Withdrawal amount" />' +
          '<select class="eh-select" style="max-width:200px;" name="method"><option value="bank_transfer">Bank Transfer</option><option value="mpesa">M-Pesa</option><option value="stripe">Stripe Express</option></select>' +
          '<button class="eh-btn eh-btn-primary" type="submit">Submit Withdrawal</button>' +
        '</form>' +
        '<p style="font-size:13px;color:var(--text-muted);">Recorded withdrawals: ' + (S.expertWithdrawals || []).length + '</p>' +
      '</div>';
    }

    if (tab === 'questions') {
      return '<div class="eh-card"><h3 style="margin-bottom:12px;">Learner Questions</h3>' +
        (S.expertQuestions || []).map(function (q) {
          return '<div class="eh-card" style="margin-bottom:10px;">' +
            '<strong>' + esc(q.question) + '</strong>' +
            '<p style="font-size:13px;color:var(--text-muted);">Answer: ' + esc(q.answer || 'Pending reply') + '</p>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    if (tab === 'profile') {
      return '<div class="eh-card"><h3 style="margin-bottom:12px;">Expert Public Profile</h3>' +
        '<form id="expert-profile-form" style="display:flex;flex-direction:column;gap:10px;max-width:520px;">' +
          '<input class="eh-input" name="specialization" value="' + esc(S.user.specialization || '') + '" placeholder="Specialization" />' +
          '<input class="eh-input" type="number" name="hourly_rate" value="' + esc(S.user.hourly_rate || 100) + '" placeholder="Hourly Rate" />' +
          '<textarea class="eh-textarea" name="bio" rows="3">' + esc(S.user.bio || '') + '</textarea>' +
          '<div style="display:flex;gap:8px;">' +
            '<button class="eh-btn eh-btn-primary" type="submit">Save Profile</button>' +
            '<button class="eh-btn" type="button" data-action="view-public-profile">Preview Public Card</button>' +
          '</div>' +
        '</form></div>';
    }

    return '<div class="eh-card"><h3>Expert · ' + esc(tab) + '</h3><p style="color:var(--text-muted);margin-top:8px;">Active consultations: ' + (S.consultations || []).length + '</p></div>';
  }

  global.EXPERT_TABS = EXPERT_TABS;
  global.renderExpertDashboard = renderExpertDashboard;
})(window);
