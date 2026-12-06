/* 04-ui.js — UI Utilities, Toast, Modal Shell, CSV & ICS Download Helpers */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtCurrency(n) {
    var code = (global.EH_CONFIG && global.EH_CONFIG.CURRENCY) || 'KES';
    var rates = (global.EH_CONFIG && global.EH_CONFIG.CURRENCY_RATES) || { KES: 129, UGX: 3700, TZS: 2680, RWF: 1350, ETB: 124, USD: 1 };
    var rate = rates[code] || 129;
    var val = Number(n || 0) * rate;
    var decimals = code === 'USD' ? 2 : 0;
    var absFormatted = Math.abs(code === 'USD' ? Math.round(val * 100) / 100 : Math.round(val)).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: decimals });
    var sign = val < 0 ? '-' : '';
    return code === 'USD' ? sign + '$' + absFormatted : sign + code + ' ' + absFormatted;
  }

  function fmtDate(d) {
    if (!d) return '—';
    var dt = new Date(d);
    return isNaN(dt.getTime()) ? String(d) : dt.toLocaleDateString();
  }

  function showToast(msg, type) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'eh-toast';
    if (type === 'error') el.style.background = 'var(--danger)';
    if (type === 'success') el.style.background = 'var(--success)';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
  }

  function openModal(title, bodyHtml) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML =
      '<div class="eh-modal-backdrop" data-action="close-modal-backdrop">' +
        '<div class="eh-modal">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">' +
            '<h3>' + esc(title) + '</h3>' +
            '<button class="eh-btn eh-btn-sm" data-action="close-modal">Close</button>' +
          '</div>' +
          '<div>' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function closeModal() {
    var root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function statCard(label, value, hint) {
    return '<div class="eh-card">' +
      '<div style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;">' + esc(label) + '</div>' +
      '<div class="eh-num" style="font-size:26px;font-weight:700;margin-top:4px;">' + esc(value) + '</div>' +
      (hint ? '<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">' + esc(hint) + '</div>' : '') +
      '</div>';
  }

  global.esc = esc;
  global.fmtCurrency = fmtCurrency;
  global.fmtDate = fmtDate;
  global.showToast = showToast;
  global.openModal = openModal;
  global.closeModal = closeModal;
  global.downloadFile = downloadFile;
  global.statCard = statCard;
})(window);
