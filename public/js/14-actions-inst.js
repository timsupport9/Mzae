/* 14-actions-inst.js — Harmonized Institution Action Dispatcher & 9-Box Drag-and-Drop */
(function (global) {
  'use strict';

  async function handleInstAction(action) {
    if (action === 'create-compliance-rule') {
      openComplianceRuleModal();
      return true;
    }
    if (action === 'create-org-unit') {
      openOrgUnitModal();
      return true;
    }
    if (action === 'run-compliance-check') {
      await api('/institution/compliance/run', { method: 'POST' });
      showToast('Compliance sweep completed', 'success');
      await loadAllData();
      render();
      return true;
    }
    return false;
  }

  function bindSuccessionDragDrop() {
    var draggedId = null;
    document.querySelectorAll('.eh-drag-chip[draggable="true"]').forEach(function (chip) {
      chip.addEventListener('dragstart', function () {
        draggedId = chip.getAttribute('data-trainee-id');
      });
    });
    document.querySelectorAll('.eh-9box-cell[data-box]').forEach(function (cell) {
      cell.addEventListener('dragover', function (e) {
        e.preventDefault();
        cell.classList.add('drag-over');
      });
      cell.addEventListener('dragleave', function () {
        cell.classList.remove('drag-over');
      });
      cell.addEventListener('drop', async function (e) {
        e.preventDefault();
        cell.classList.remove('drag-over');
        if (!draggedId) return;
        var boxCode = cell.getAttribute('data-box');
        await api('/institution/succession/assign', {
          method: 'POST',
          body: { trainee_id: Number(draggedId), box_code: boxCode }
        });
        showToast('Moved trainee to ' + boxCode, 'success');
        await loadAllData();
        render();
      });
    });
  }

  global.handleInstAction = handleInstAction;
  global.bindSuccessionDragDrop = bindSuccessionDragDrop;
})(window);
