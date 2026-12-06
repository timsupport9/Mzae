/* 11-inst-modals.js — Harmonized Institution Modals */
(function (global) {
  'use strict';

  function openInstitutionModal(instId) {
    var inst = instId ? (S.instData.institutions || []).find(function (i) { return i.id === Number(instId); }) : null;
    openModal(inst ? 'Manage Institution' : 'Add Institution',
      '<form id="institution-modal-form" data-id="' + (inst ? inst.id : '') + '" style="display:flex;flex-direction:column;gap:10px;">' +
        '<input class="eh-input" name="name" required value="' + esc(inst ? inst.name : '') + '" placeholder="Institution Name" />' +
        '<select class="eh-select" name="type">' +
          '<option value="corporate"' + (inst && inst.type === 'corporate' ? ' selected' : '') + '>Corporate Academy</option>' +
          '<option value="university"' + (inst && inst.type === 'university' ? ' selected' : '') + '>University / Higher Ed</option>' +
          '<option value="bootcamp"' + (inst && inst.type === 'bootcamp' ? ' selected' : '') + '>Bootcamp / Training Partner</option>' +
        '</select>' +
        '<input class="eh-input" name="contact_email" type="email" required value="' + esc(inst ? inst.contact_email : '') + '" placeholder="Operations Contact Email" />' +
        '<select class="eh-select" name="status">' +
          '<option value="active"' + (!inst || inst.status === 'active' ? ' selected' : '') + '>Active</option>' +
          '<option value="pending"' + (inst && inst.status === 'pending' ? ' selected' : '') + '>Pending</option>' +
          '<option value="suspended"' + (inst && inst.status === 'suspended' ? ' selected' : '') + '>Suspended</option>' +
        '</select>' +
        '<button class="eh-btn eh-btn-primary" type="submit">Save Institution</button>' +
      '</form>'
    );
  }

  function openComplianceRuleModal() {
    openModal('Create Compliance Rule',
      '<form id="compliance-rule-form" style="display:flex;flex-direction:column;gap:10px;">' +
        '<input class="eh-input" name="name" required placeholder="Rule Name (e.g. Annual Security Training)" />' +
        '<input class="eh-input" name="target_department" placeholder="Target Department (or All)" />' +
        '<input class="eh-input" type="number" name="deadline_days" value="30" required placeholder="Deadline Days" />' +
        '<button class="eh-btn eh-btn-primary" type="submit">Save Rule</button>' +
      '</form>'
    );
  }

  function openOrgUnitModal() {
    openModal('Create Organizational Unit',
      '<form id="org-unit-form" style="display:flex;flex-direction:column;gap:10px;">' +
        '<input class="eh-input" name="name" required placeholder="Department / Unit Name" />' +
        '<input class="eh-input" name="cost_centre" placeholder="Cost Centre Code" />' +
        '<button class="eh-btn eh-btn-primary" type="submit">Create Org Unit</button>' +
      '</form>'
    );
  }

  global.openInstitutionModal = openInstitutionModal;
  global.openComplianceRuleModal = openComplianceRuleModal;
  global.openOrgUnitModal = openOrgUnitModal;
})(window);
