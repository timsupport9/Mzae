/* 10-dash-inst.js — Harmonized Institution Dashboard (9-Box DnD, Compliance Rule Button & Org Units UI) */
(function (global) {
  'use strict';

  var INST_TABS = [
    { id: 'overview', label: 'Executive Overview' },
    { id: 'analytics', label: 'Analytics Command' },
    { id: 'programmes', label: 'Programmes' },
    { id: 'cohorts', label: 'Cohorts' },
    { id: 'trainees', label: 'Trainees' },
    { id: 'compliance', label: 'Compliance' },
    { id: 'succession', label: '9-Box Succession' },
    { id: 'operations', label: 'Operations & Org Units' },
    { id: 'reports', label: 'Reports' }
  ];

  function renderInstDashboard() {
    var d = S.instData || {};
    var tab = S.tab || 'overview';
    if (tab === 'overview') {
      var ov = d.overview || {};
      var an = (d.analytics && d.analytics.overview) || {};
      return '<div class="eh-grid eh-grid-4">' +
        statCard('Active Trainees', ov.totalTrainees || (d.trainees || []).length, 'Across campuses') +
        statCard('Programmes', (d.programmes || []).length, 'Corporate tracks') +
        statCard('Completion Rate', (ov.avgCompletionRate || an.completionRate || 74) + '%', 'Target: 80%') +
        statCard('Pending Approvals', ov.pendingApprovals || (d.approvals || []).length, 'Operations queue') +
      '</div>';
    }

    if (tab === 'compliance') {
      return '<div class="eh-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
          '<h3>Compliance Policies</h3>' +
          '<div style="display:flex;gap:8px;">' +
            '<button class="eh-btn eh-btn-sm" data-action="run-compliance-check">Run Compliance Sweep</button>' +
            '<button class="eh-btn eh-btn-primary eh-btn-sm" data-action="create-compliance-rule">+ Create Rule</button>' +
          '</div>' +
        '</div>' +
        '<div class="eh-table-wrap"><table class="eh-table"><thead><tr><th>Rule Name</th><th>Target</th><th>Deadline Days</th></tr></thead>' +
        '<tbody>' + (d.compliance || []).map(function (r) {
          return '<tr><td>' + esc(r.name || r.title) + '</td><td>' + esc(r.target_department || r.scope || 'All') + '</td><td class="eh-num">' + esc(r.deadline_days || r.grace_days || 30) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }

    if (tab === 'succession') {
      var boxes = [
        { box: 'star', label: 'Star / Top Talent' },
        { box: 'high_pot', label: 'High Potential' },
        { box: 'enigma', label: 'Rough Diamond' },
        { box: 'current_star', label: 'High Performer' },
        { box: 'core', label: 'Core Contributor' },
        { box: 'inconsistent', label: 'Emerging Talent' },
        { box: 'trusted', label: 'Trusted Specialist' },
        { box: 'dilemma', label: 'Solid Performer' },
        { box: 'risk', label: 'Action Required' }
      ];
      var items = d.succession || [];
      return '<div class="eh-card"><h3 style="margin-bottom:10px;">9-Box Succession Grid (Drag & Drop)</h3>' +
        '<div class="eh-9box">' + boxes.map(function (b) {
          var cards = items.filter(function (x) { return (x.box_code || 'core') === b.box; });
          return '<div class="eh-9box-cell" data-box="' + b.box + '">' +
            '<div style="font-size:12px;font-weight:600;color:var(--text-muted);">' + esc(b.label) + '</div>' +
            cards.map(function (c) {
              return '<div class="eh-drag-chip" draggable="true" data-trainee-id="' + c.trainee_id + '">' + esc(c.trainee_name || 'Trainee') + '</div>';
            }).join('') +
          '</div>';
        }).join('') + '</div></div>';
    }

    if (tab === 'operations') {
      return '<div class="eh-grid eh-grid-2">' +
        '<div class="eh-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<h3>Org Units</h3><button class="eh-btn eh-btn-sm" data-action="create-org-unit">+ Org Unit</button></div>' +
          '<div class="eh-table-wrap"><table class="eh-table"><thead><tr><th>Unit</th><th>Cost Centre</th></tr></thead><tbody>' +
            (d.orgUnits || []).map(function (o) { return '<tr><td>' + esc(o.name) + '</td><td>' + esc(o.cost_centre || '—') + '</td></tr>'; }).join('') +
          '</tbody></table></div></div>' +
        '<div class="eh-card"><h3>Approvals Queue</h3><p style="font-size:13.5px;color:var(--text-muted);">Pending requests: ' + (d.approvals || []).length + '</p></div>' +
      '</div>';
    }

    return '<div class="eh-card"><h3>Institution · ' + esc(tab) + '</h3><p style="color:var(--text-muted);margin-top:8px;">Synchronized enterprise academy workspace.</p></div>';
  }

  global.INST_TABS = INST_TABS;
  global.renderInstDashboard = renderInstDashboard;
})(window);
