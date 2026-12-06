/* 05-pages-public.js — Public Landing, Pricing & Certificate Verification */
(function (global) {
  'use strict';

  function renderLandingPage() {
    return '<div style="max-width:1200px;margin:0 auto;padding:32px 24px;">' +
      '<header style="display:flex;align-items:center;justify-content:space-between;padding-bottom:24px;border-bottom:1px solid var(--border);">' +
        '<strong style="font-size:20px;font-family:var(--font-display);">ExpertHub</strong>' +
        '<div style="display:flex;gap:10px;">' +
          '<button class="eh-btn" data-action="nav" data-route="#/login">Sign In</button>' +
          '<button class="eh-btn eh-btn-primary" data-action="nav" data-route="#/register">Get Started</button>' +
        '</div>' +
      '</header>' +
      '<section style="padding:56px 0;display:grid;grid-template-columns:1.2fr 1fr;gap:32px;align-items:center;">' +
        '<div>' +
          '<h1 style="font-size:40px;line-height:1.15;">Unified E-School, 1-on-1 Advisory & Institutional Academies</h1>' +
          '<p style="color:var(--text-muted);font-size:16px;margin:16px 0 24px;">An integrated knowledge platform uniting accredited E-School education, 1-on-1 decision advisory across 9 life & career domains, and quality-driven institutional academies.</p>' +
          '<div style="display:flex;gap:12px;flex-wrap:wrap;">' +
            '<button class="eh-btn eh-btn-primary" data-action="nav" data-route="#/register">Get Started</button>' +
            '<button class="eh-btn" data-action="nav" data-route="#/login">Sign In</button>' +
          '</div>' +
        '</div>' +
        '<div class="eh-card">' +
          '<h3 style="margin-bottom:10px;">About ExpertHub</h3>' +
          '<p style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">01. E-School curricula, flashcards & spaced-repetition study hub</p>' +
          '<p style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">02. 9-Domain decision advisory with weighted Decision Matrices</p>' +
          '<p style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">03. Institutional operations, CAPA quality audits & SOP readiness</p>' +
          '<p style="font-size:13px;color:var(--text-muted);">Escrow-protected consultations & verifiable credentials</p>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function renderVerifyCertPage(serial) {
    return '<div style="max-width:680px;margin:60px auto;padding:24px;">' +
      '<div class="eh-card">' +
        '<h2>Certificate Verification</h2>' +
        '<p style="color:var(--text-muted);margin:8px 0 16px;">Serial Lookup: <span class="eh-num">' + esc(serial || 'N/A') + '</span></p>' +
        '<div id="verify-result" style="font-size:14px;">Verifying blockchain & registry signature...</div>' +
        '<div style="margin-top:16px;"><button class="eh-btn" data-action="nav" data-route="#/">Back to Home</button></div>' +
      '</div>' +
    '</div>';
  }

  global.renderLandingPage = renderLandingPage;
  global.renderVerifyCertPage = renderVerifyCertPage;
})(window);
