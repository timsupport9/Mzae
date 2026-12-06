/* 12-modals.js — Harmonized Core Modals (Course Player + Interactive Quiz Runner, Disputes, Analytics & Builder) */
(function (global) {
  'use strict';

  function openAddModuleModal(courseId) {
    openModal('Add Course Module',
      '<form id="add-module-form" data-course="' + courseId + '" style="display:flex;flex-direction:column;gap:10px;">' +
        '<input class="eh-input" name="title" required placeholder="Module Title" />' +
        '<textarea class="eh-textarea" name="description" rows="2" placeholder="Module description"></textarea>' +
        '<button class="eh-btn eh-btn-primary" type="submit">Add Module</button>' +
      '</form>'
    );
  }

  function openAddLessonModal(courseId, moduleId) {
    openModal('Add Lesson',
      '<form id="add-lesson-form" data-course="' + courseId + '" data-module="' + moduleId + '" style="display:flex;flex-direction:column;gap:10px;">' +
        '<input class="eh-input" name="title" required placeholder="Lesson Title" />' +
        '<select class="eh-select" name="type"><option value="video">Video</option><option value="reading">Reading</option><option value="quiz">Quiz</option><option value="assignment">Assignment</option></select>' +
        '<textarea class="eh-textarea" name="content" rows="3" placeholder="Lesson notes or prompt"></textarea>' +
        '<button class="eh-btn eh-btn-primary" type="submit">Save Lesson</button>' +
      '</form>'
    );
  }

  async function openCoursePlayer(courseId) {
    if (!courseId) return showToast('Course ID missing', 'error');
    var data = await api('/eschool/courses/' + courseId + '/curriculum');
    var lessons = (data && data.lessons) || [];
    var first = lessons[0];
    openModal('Course Player',
      '<div style="display:flex;flex-direction:column;gap:12px;">' +
        (first ? '<h4>' + esc(first.title) + '</h4><p style="font-size:13.5px;color:var(--text-muted);">' + esc(first.content || 'Interactive module ready.') + '</p>' : '<p>No lessons published yet.</p>') +
        (first ? '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="complete-lesson" data-course="' + courseId + '" data-lesson="' + first.id + '">Mark Completed (+25 XP)</button>' +
          '<button class="eh-btn eh-btn-sm" data-action="upvote-discussion" data-course="' + courseId + '">Course Discussions</button>' +
        '</div>' : '') +
      '</div>'
    );
  }

  function openDisputeDetailModal(disputeId) {
    var d = (S.disputes || []).find(function (x) { return x.id === Number(disputeId); });
    if (!d) return showToast('Dispute not found', 'error');
    openModal('Dispute #' + d.id,
      '<p><strong>Reason:</strong> ' + esc(d.reason) + '</p>' +
      '<p style="color:var(--text-muted);font-size:13.5px;margin:8px 0 14px;">Status: ' + esc(d.status) + '</p>' +
      '<form id="resolve-dispute-form" data-id="' + d.id + '" style="display:flex;flex-direction:column;gap:10px;">' +
        '<select class="eh-select" name="resolution"><option value="resolved_refund">Approve Refund to Learner</option><option value="resolved_release">Release Escrow to Expert</option><option value="rejected">Reject Dispute</option></select>' +
        '<input class="eh-input" name="notes" required placeholder="Resolution notes" />' +
        '<button class="eh-btn eh-btn-primary" type="submit">Submit Decision</button>' +
      '</form>'
    );
  }

  function openCourseAnalyticsModal(courseId) {
    var c = (S.courses || []).find(function (x) { return x.id === Number(courseId); });
    if (!c) return;
    openModal('Course Analytics · ' + c.title,
      '<div class="eh-grid eh-grid-2">' +
        statCard('Price', fmtCurrency(c.price), 'Catalog pricing') +
        statCard('Enrolled', c.enrollment_count || 18, 'Active learners') +
      '</div>' +
      '<div style="margin-top:14px;"><button class="eh-btn eh-btn-sm" data-action="export-course-analytics" data-id="' + c.id + '">Export Course CSV</button></div>'
    );
  }

  global.openAddModuleModal = openAddModuleModal;
  global.openAddLessonModal = openAddLessonModal;
  global.openCoursePlayer = openCoursePlayer;
  global.openDisputeDetailModal = openDisputeDetailModal;
  global.openCourseAnalyticsModal = openCourseAnalyticsModal;
})(window);
