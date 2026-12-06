/* 06-pages-auth.js — Login, Register, Forgot/Reset Password & Account Setup */
(function (global) {
  'use strict';

  function renderLoginPage() {
    return '<div style="max-width:460px;margin:64px auto;padding:20px;">' +
      '<div class="eh-card">' +
        '<h2 style="margin-bottom:6px;">Sign in to ExpertHub</h2>' +
        '<p style="color:var(--text-muted);font-size:13.5px;margin-bottom:18px;">Access Admin, Expert, Learner, or Institution Ops consoles.</p>' +
        '<form id="login-form" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div><label style="font-size:12.5px;">Email</label><input class="eh-input" type="email" name="email" required placeholder="you@company.com" /></div>' +
          '<div><label style="font-size:12.5px;">Password</label><input class="eh-input" type="password" name="password" required placeholder="••••••••" /></div>' +
          '<button class="eh-btn eh-btn-primary" type="submit">Sign In</button>' +
        '</form>' +
        '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">' +
          '<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">One-Click Demo Access</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
            '<button class="eh-btn eh-btn-sm" data-action="demo-login" data-email="admin@platform.com" data-pass="admin123">Admin</button>' +
            '<button class="eh-btn eh-btn-sm" data-action="demo-login" data-email="expert@platform.com" data-pass="expert123">Expert</button>' +
            '<button class="eh-btn eh-btn-sm" data-action="demo-login" data-email="learner@platform.com" data-pass="learner123">Learner</button>' +
            '<button class="eh-btn eh-btn-sm" data-action="demo-login" data-email="ops@acme.com" data-pass="ops123">Institution Ops</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:14px;font-size:13px;">' +
          '<a href="#/register">Create account</a>' +
          '<a href="#/forgot">Forgot password?</a>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderRegisterPage() {
    return '<div style="max-width:480px;margin:48px auto;padding:20px;">' +
      '<div class="eh-card">' +
        '<h2 style="margin-bottom:6px;">Create ExpertHub Account</h2>' +
        '<form id="register-form" style="display:flex;flex-direction:column;gap:10px;margin-top:14px;">' +
          '<input class="eh-input" name="name" required placeholder="Full name" />' +
          '<input class="eh-input" name="email" type="email" required placeholder="Work or personal email" />' +
          '<input class="eh-input" name="password" type="password" required placeholder="Password (min 6 chars)" />' +
          '<select class="eh-select" name="role">' +
            '<option value="learner">Learner</option>' +
            '<option value="expert">Subject-Matter Expert</option>' +
            '<option value="institution">Institution / Enterprise Academy</option>' +
          '</select>' +
          '<button class="eh-btn eh-btn-primary" type="submit">Create Account</button>' +
        '</form>' +
        '<p style="margin-top:12px;font-size:13px;"><a href="#/login">Already registered? Sign in</a></p>' +
      '</div>' +
    '</div>';
  }

  function renderForgotPage() {
    return '<div style="max-width:440px;margin:64px auto;padding:20px;">' +
      '<div class="eh-card">' +
        '<h2>Reset Password</h2>' +
        '<form id="forgot-form" style="display:flex;flex-direction:column;gap:10px;margin-top:14px;">' +
          '<input class="eh-input" name="email" type="email" required placeholder="Account email" />' +
          '<button class="eh-btn eh-btn-primary" type="submit">Send Reset Link</button>' +
        '</form>' +
        '<p style="margin-top:12px;font-size:13px;"><a href="#/login">Back to login</a></p>' +
      '</div>' +
    '</div>';
  }

  global.renderLoginPage = renderLoginPage;
  global.renderRegisterPage = renderRegisterPage;
  global.renderForgotPage = renderForgotPage;
})(window);
