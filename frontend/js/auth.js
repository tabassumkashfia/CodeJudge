/* =========================================================
   AUTH.JS — Login & Register form handling
   ========================================================= */
import { AuthAPI } from './api.js';
import { saveAuth, showSuccess, showError, isLoggedIn } from './utils.js';

/* ─────────────────────────────────────────────────────────
   REDIRECT HELPERS
   Strategy: pass the return URL as a ?redirect= query param
   in the login URL. No sessionStorage timing issues.
   ───────────────────────────────────────────────────────── */

/* Call this from any protected page before redirecting to login */
function redirectToLogin() {
  const returnTo = encodeURIComponent(window.location.href);
  window.location.href = `login.html?redirect=${returnTo}`;
}

/* After login, read ?redirect= from the URL */
function getRedirectTarget(fallback = 'index.html') {
  const params   = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');
  // Safety check — only allow same-origin redirects
  if (redirect) {
    try {
      const url = decodeURIComponent(redirect);
      if (url.startsWith(window.location.origin) || url.startsWith('/') || !url.startsWith('http')) {
        return url;
      }
    } catch {}
  }
  return fallback;
}

/* ─────────────────────────────────────────────────────────
   AUTH GUARD — use this on any page that needs login
   ───────────────────────────────────────────────────────── */
function requireAuthWithRedirect() {
  if (!isLoggedIn()) {
    redirectToLogin();
    return false;
  }
  return true;
}

/* ─────────────────────────────────────────────────────────
   LOGIN PAGE
   ───────────────────────────────────────────────────────── */
function initLoginPage() {
  // Already logged in — go straight to redirect target
  if (isLoggedIn()) {
    window.location.href = getRedirectTarget('index.html');
    return;
  }

  const form      = document.getElementById('loginForm');
  const submitBtn = document.getElementById('loginBtn');
  const togglePw  = document.getElementById('togglePassword');
  const pwInput   = document.getElementById('password');

  togglePw?.addEventListener('click', () => {
    const type = pwInput.type === 'password' ? 'text' : 'password';
    pwInput.type = type;
    togglePw.textContent = type === 'password' ? '👁' : '🙈';
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const username = document.getElementById('username').value.trim();
    const password = pwInput.value;
    let valid = true;

    if (!username) { setError('usernameError', 'Username is required'); valid = false; }
    if (!password) { setError('passwordError', 'Password is required'); valid = false; }
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in…';

    try {
      const data = await AuthAPI.login({ username, password });
saveAuth(data.token, data.user);
showSuccess('Welcome back, ' + (data.user?.username || username) + '!');

// ← ADD: redirect admin to admin panel
const isAdmin = data.user?.roles?.includes('Admin');
const destination = isAdmin ? 'admin.html' : getRedirectTarget('index.html');

setTimeout(() => {
  window.location.href = destination;
}, 600);

    } catch (err) {
      showError(err.message || 'Login failed. Check your credentials.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });
}

/* ─────────────────────────────────────────────────────────
   REGISTER PAGE
   ───────────────────────────────────────────────────────── */
function initRegisterPage() {
  if (isLoggedIn()) {
    window.location.href = getRedirectTarget('index.html');
    return;
  }

  const form      = document.getElementById('registerForm');
  const submitBtn = document.getElementById('registerBtn');
  const togglePw  = document.getElementById('togglePassword');
  const pwInput   = document.getElementById('password');
  const cpwInput  = document.getElementById('confirmPassword');

  pwInput?.addEventListener('input', () => updateStrength(pwInput.value));

  togglePw?.addEventListener('click', () => {
    const type = pwInput.type === 'password' ? 'text' : 'password';
    pwInput.type = type;
    cpwInput.type = type;
    togglePw.textContent = type === 'password' ? '👁' : '🙈';
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const userName        = document.getElementById('username').value.trim();
    const userEmail       = document.getElementById('email').value.trim();
    const password        = pwInput.value;
    const confirmPassword = cpwInput.value;
    let valid = true;

    if (!userName)   { setError('usernameError', 'Username is required'); valid = false; }
    if (!userEmail || !userEmail.includes('@')) { setError('emailError', 'Valid email required'); valid = false; }
    if (password.length < 8) { setError('passwordError', 'Min 8 characters'); valid = false; }
    if (password !== confirmPassword) { setError('confirmError', 'Passwords do not match'); valid = false; }
    if (!valid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account…';

    try {
      const data = await AuthAPI.register({ userName, userEmail, password, confirmPassword });
      saveAuth(data.token, data.user);
      showSuccess('Account created! Welcome aboard 🎉');

      const destination = getRedirectTarget('index.html');
      setTimeout(() => {
        window.location.href = destination;
      }, 700);

    } catch (err) {
      showError(err.message || 'Registration failed');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });
}

/* ─────────────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────────────── */
function setError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function clearErrors() {
  document.querySelectorAll('.field-error').forEach(el => {
    el.textContent = '';
    el.style.display = 'none';
  });
}

function updateStrength(pw) {
  const bar  = document.getElementById('strengthBar');
  const text = document.getElementById('strengthText');
  if (!bar || !text) return;

  let score = 0;
  if (pw.length >= 8)           score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  const levels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#ef4444', '#f97316', '#eab308', '#22c55e'];

  bar.style.width      = `${score * 25}%`;
  bar.style.background = colors[score] || 'transparent';
  text.textContent     = levels[score] || '';
  text.style.color     = colors[score] || '';
}

export { initLoginPage, initRegisterPage, requireAuthWithRedirect, redirectToLogin };
