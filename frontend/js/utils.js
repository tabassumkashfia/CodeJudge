
let toastContainer = null;

function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

function toast(message, type = 'info', duration = 3500) {
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const container = getToastContainer();

  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ'}</span>
    <span class="toast-msg">${message}</span>
  `;

  container.appendChild(el);

  setTimeout(() => {
    el.classList.add('removing');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, duration);
}

const showSuccess = (msg) => toast(msg, 'success');
const showError   = (msg) => toast(msg, 'error');
const showInfo    = (msg) => toast(msg, 'info');
const showWarning = (msg) => toast(msg, 'warning');

/* ── SPINNER ── */
let spinnerEl = null;

function showSpinner() {
  if (spinnerEl) return;
  spinnerEl = document.createElement('div');
  spinnerEl.className = 'spinner-overlay';
  spinnerEl.innerHTML = '<div class="spinner"></div>';
  document.body.appendChild(spinnerEl);
}

function hideSpinner() {
  if (spinnerEl) { spinnerEl.remove(); spinnerEl = null; }
}

/* ── AUTH STATE ── */
function getToken()   { return localStorage.getItem('token'); }
function getUser()    {
  try { return JSON.parse(localStorage.getItem('user')); }
  catch { return null; }
}
function isLoggedIn() { return !!getToken(); }

function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function requireAuth() {
  if (!isLoggedIn()) {
    // Save current page so login can redirect back
    const current = window.location.href;
    if (!current.includes('login.html') && !current.includes('signup.html')) {
      sessionStorage.setItem('loginRedirect', current);
    }
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

/* ── NAVBAR RENDERER ── */
function renderNavbar(activePage = '') {
  console.log("renderNavbar called");
  const user = getUser();
  const loggedIn = isLoggedIn();

  const isAdmin = user?.roles?.includes('Admin') || user?.role === 'Admin';

  const pages = [
    { href: 'index.html',   label: 'Home'     },
    { href: 'topics.html',  label: 'Topics'   },
    { href: 'problems.html',label: 'Problems' },
    ...(isAdmin ? [{ href: 'admin.html', label: 'Admin' }] : []),
  ];

  const links = pages.map(p => `
    <a href="${p.href}" class="${activePage === p.label ? 'active' : ''}">${p.label}</a>
  `).join('');

  const actions = loggedIn ? `
    <div class="nav-user">
      <div class="nav-avatar">${(user?.username || 'U')[0].toUpperCase()}</div>
      <span class="nav-username">${user?.username || ''}</span>
      <button class="btn-logout" onclick="logoutUser()">Logout</button>
    </div>
  ` : `
    <a href="login.html" class="btn-ghost">Login</a>
    <a href="signup.html" class="btn-primary-nav">Sign Up</a>
  `;

  // Mobile menu
  const mobileLinks = pages.map(p => `
    <a href="${p.href}" class="${activePage === p.label ? 'active' : ''}">${p.label}</a>
  `).join('');

  const mobileActions = loggedIn ? `
    <span style="padding:10px 14px;color:var(--text-secondary);font-size:0.875rem;">👤 ${user?.username || ''}</span>
    <button class="btn-logout" onclick="logoutUser()" style="margin:4px 0;text-align:left;">Logout</button>
  ` : `
    <a href="login.html" style="padding:10px 14px;color:var(--text-secondary);">Login</a>
    <a href="signup.html" style="padding:10px 14px;color:var(--accent);font-weight:600;">Sign Up</a>
  `;

  const navbar = document.createElement('nav');
  navbar.className = 'navbar';
  navbar.innerHTML = `
    <a href="index.html" class="nav-logo">
      <div class="logo-icon">⚡</div>
      <span>Code<span>Judge</span></span>
    </a>
    <div class="nav-links">${links}</div>
    <div class="nav-actions">${actions}</div>
    <button class="nav-toggle" id="navToggle" aria-label="Toggle menu">
      <span></span><span></span><span></span>
    </button>
    <div class="mobile-menu" id="mobileMenu">
      ${mobileLinks}
      <div style="height:1px;background:var(--border);margin:8px 0;"></div>
      ${mobileActions}
    </div>
  `;

  document.body.prepend(navbar);

  // Mobile toggle
  const toggle = navbar.querySelector('#navToggle');
  const menu   = navbar.querySelector('#mobileMenu');
  toggle?.addEventListener('click', () => menu?.classList.toggle('open'));

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!navbar.contains(e.target)) menu?.classList.remove('open');
  });

}

function logoutUser() {
  clearAuth();
  showSuccess('Logged out successfully');
  setTimeout(() => window.location.href = 'index.html', 800);
}

/* ── FOOTER RENDERER ── */
function renderFooter() {
  const footer = document.createElement('footer');
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <div class="nav-logo" style="margin:0 0 10px;">
            <div class="logo-icon" style="width:28px;height:28px;font-size:0.8rem;">⚡</div>
            <span>Code<span style="color:var(--accent);">Judge</span></span>
          </div>
          <p>Practice coding problems, improve your skills, and prepare for technical interviews — all in one place.</p>
        </div>
        <div class="footer-col">
          <h4>Platform</h4>
          <ul>
            <li><a href="problems.html">Problems</a></li>
            <li><a href="topics.html">Topics</a></li>
            <li><a href="index.html#stats">Statistics</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Account</h4>
          <ul>
            <li><a href="login.html">Login</a></li>
            <li><a href="signup.html">Sign Up</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Languages</h4>
          <ul>
            <li><a href="#">C++</a></li>
            <li><a href="#">Python</a></li>
            <li><a href="#">JavaScript</a></li>
            <li><a href="#">Java</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2025 CodeJudge. Built with ❤️</span>
        <span>Powered by ASP.NET Core + Judge0</span>
      </div>
    </div>
  `;
  document.body.appendChild(footer);
}

/* ── DIFFICULTY BADGE ── */
function difficultyBadge(difficulty) {
  const d = (difficulty || '').toLowerCase();
  const cls = d === 'easy' ? 'badge-easy' : d === 'medium' ? 'badge-medium' : 'badge-hard';
  return `<span class="badge ${cls}">${difficulty}</span>`;
}

/* ── SKELETON ROW GENERATOR ── */
function skeletonRows(count, cols) {
  return Array.from({ length: count }, () => `
    <tr>${Array.from({ length: cols }, () => `
      <td><div class="skeleton" style="height:18px;border-radius:4px;"></div></td>
    `).join('')}</tr>
  `).join('');
}

/* ── FORMAT DATE ── */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

/* ── LANGUAGE MAP (id -> name) ── */
const LANGUAGES = {
  54:  { name: 'C++',        starter: '// C++ solution\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // your code here\n    return 0;\n}' },
  63:  { name: 'JavaScript', starter: '// JavaScript solution\nconst readline = require("readline");\nconst rl = readline.createInterface({ input: process.stdin });\n\nrl.on("line", (line) => {\n    // your code here\n    console.log(line);\n    rl.close();\n});' },
  71:  { name: 'Python',     starter: '# Python solution\nimport sys\ninput = sys.stdin.readline\n\ndef solve():\n    # your code here\n    pass\n\nsolve()' },
  62:  { name: 'Java',       starter: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // your code here\n    }\n}' },
};

/* Expose globally for non-module scripts */
window.toast        = toast;
window.showSuccess  = showSuccess;
window.showError    = showError;
window.showInfo     = showInfo;
window.showWarning  = showWarning;
window.showSpinner  = showSpinner;
window.hideSpinner  = hideSpinner;
window.isLoggedIn   = isLoggedIn;
window.getUser      = getUser;
window.getToken     = getToken;
window.saveAuth     = saveAuth;
window.clearAuth    = clearAuth;
window.requireAuth  = requireAuth;
window.logoutUser   = logoutUser;
window.renderNavbar = renderNavbar;
window.renderFooter = renderFooter;
window.difficultyBadge = difficultyBadge;
window.skeletonRows    = skeletonRows;
window.formatDate      = formatDate;
window.LANGUAGES       = LANGUAGES;

export {
  toast, showSuccess, showError, showInfo, showWarning,
  showSpinner, hideSpinner,
  isLoggedIn, getUser, getToken, saveAuth, clearAuth, requireAuth,
  logoutUser, renderNavbar, renderFooter,
  difficultyBadge, skeletonRows, formatDate, LANGUAGES
};