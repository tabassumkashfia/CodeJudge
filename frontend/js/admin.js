/* =========================================================
   ADMIN.JS — no module-scope issues, all globals explicit
   ========================================================= */
import { ProblemsAPI, TopicsAPI, SubmissionsAPI, TestCasesAPI, HintsAPI } from './api.js';
import { renderNavbar, showSuccess, showError, showWarning,
         difficultyBadge, formatDate, isLoggedIn, getUser } from './utils.js';
import { apiFetch } from './api-internal.js';

/* ── State ── */
let allProblems    = [];
let allTopics      = [];
let allUsers       = [];
let allSubmissions = [];
let editingProblem = null;
let tcCounter      = 0;

/* ── Boot ── */
document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar();

  if (!isLoggedIn()) { window.location.href = 'login.html'; return; }

  initSidebar();
  await showSection('dashboard');
});

/* ─────────────────────────────────────────────────────────
   SIDEBAR
   ───────────────────────────────────────────────────────── */
function initSidebar() {
  document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      await showSection(section);
    });
  });
}

async function showSection(name) {
  // Update sidebar active
  document.querySelectorAll('.sidebar-link').forEach(l =>
    l.classList.toggle('active', l.dataset.section === name));

  // Show/hide content sections
  document.querySelectorAll('.admin-section').forEach(s =>
    s.classList.toggle('active', s.id === `section-${name}`));

  // Load data for section
  switch (name) {
    case 'dashboard':   await loadDashboard();   break;
    case 'problems':    await loadProblems();     break;
    case 'create':      await initCreateForm();   break;
    case 'topics':      await loadTopics();       break;
    case 'users':       await loadUsers();        break;
    case 'submissions': await loadSubmissions();  break;
  }
}

/*
   DASHBOARD
    */
async function loadDashboard() {
  try {
    const [problems, topics, submissions] = await Promise.all([
      ProblemsAPI.getAll(),
      TopicsAPI.getAll(),
      SubmissionsAPI.getAll(),
    ]);

    allProblems    = problems    || [];
    allTopics      = topics      || [];
    allSubmissions = submissions || [];

    document.getElementById('statTotalProblems').textContent    = allProblems.length;
    document.getElementById('statTotalTopics').textContent      = allTopics.length;
    document.getElementById('statTotalSubmissions').textContent = allSubmissions.length;

    const accepted = allSubmissions.filter(s =>
      s.status?.toLowerCase().includes('accept')).length;
    document.getElementById('statAccepted').textContent = accepted;

    renderRecentSubmissions(allSubmissions.slice(-8).reverse());

  } catch (err) {
    showError('Dashboard error: ' + err.message);
  }
}

function renderRecentSubmissions(subs) {
  const tbody = document.getElementById('recentSubmissions');
  if (!tbody) return;
  if (!subs.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--text-muted);">No submissions yet</td></tr>`;
    return;
  }
  tbody.innerHTML = subs.map(s => {
    const vcls = s.status?.toLowerCase().includes('accept') ? 'verdict-accepted'
               : s.status?.toLowerCase().includes('wrong')  ? 'verdict-wrong' : 'verdict-error';
    return `
      <tr>
        <td>#${s.submissionId || s.id}</td>
        <td>${s.language || '—'}</td>
        <td class="${vcls}">${s.status}</td>
        <td>${formatDate(s.submittedAt || s.createdAt)}</td>
      </tr>
    `;
  }).join('');
}

/* ─────────────────────────────────────────────────────────
   PROBLEMS
   ───────────────────────────────────────────────────────── */
async function loadProblems() {
  const tbody = document.getElementById('problemsBody');
  tbody.innerHTML = skeletonRows(5, 4);
  try {
    allProblems = await ProblemsAPI.getAll();
    renderProblemsTable(allProblems);
  } catch (err) { showError(err.message); }
}

function renderProblemsTable(problems) {
  const tbody = document.getElementById('problemsBody');
  if (!problems.length) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="admin-empty"><div class="ei">📭</div><p>No problems yet. Create one!</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = problems.map(p => `
    <tr>
      <td>${p.id}</td>
      <td><strong>${p.title}</strong><br>
          <span style="font-size:0.75rem;color:var(--text-muted);">${p.slug}</span></td>
      <td>${difficultyBadge(p.difficulty)}</td>
      <td>
        <div class="table-actions">
          <button class="btn-view" data-action="testcases" data-id="${p.id}" data-title="${escHtml(p.title)}">Testcases</button>
          <button class="btn-del"  data-action="delete"    data-id="${p.id}" data-title="${escHtml(p.title)}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  // Attach events via delegation
  tbody.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id    = +btn.dataset.id;
      const title = btn.dataset.title;
      if (btn.dataset.action === 'testcases') openManageModal(id, title);
      if (btn.dataset.action === 'delete')    confirmDelete(id, title);
    });
  });
}

/* Search */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('problemSearch')?.addEventListener('input', e => {
    const val = e.target.value.toLowerCase();
    const filtered = allProblems.filter(p =>
      p.title.toLowerCase().includes(val) || p.slug.toLowerCase().includes(val));
    renderProblemsTable(filtered);
  });

  document.getElementById('userSearch')?.addEventListener('input', e => {
    const val = e.target.value.toLowerCase();
    const filtered = allUsers.filter(u =>
      (u.userName||'').toLowerCase().includes(val) ||
      (u.userEmail||'').toLowerCase().includes(val));
    renderUsersTable(filtered);
  });

  document.getElementById('submissionSearch')?.addEventListener('input', e => {
    const val = e.target.value.toLowerCase();
    const filtered = allSubmissions.filter(s =>
      String(s.problemId).includes(val) ||
      (s.status||'').toLowerCase().includes(val) ||
      (s.language||'').toLowerCase().includes(val));
    renderSubmissionsTable(filtered);
  });
});

/* ─────────────────────────────────────────────────────────
   CREATE PROBLEM FORM
   ───────────────────────────────────────────────────────── */
async function initCreateForm() {
  editingProblem = null;
  document.getElementById('formHeading').textContent    = 'Create Problem';
  document.getElementById('formSubheading').textContent = 'Fill in all fields to add a new problem';
  document.getElementById('submitProblemBtn').textContent = 'Create Problem';
  document.getElementById('problemForm').reset();
  document.getElementById('tcList').innerHTML = '';
  tcCounter = 0;

  if (!allTopics.length) allTopics = await TopicsAPI.getAll();
  renderTopicCheckboxes([]);
  addTestCase(); // one default row
}

function renderTopicCheckboxes(selectedIds = []) {
  const wrap = document.getElementById('topicChecks');
  if (!allTopics.length) {
    wrap.innerHTML = `<span style="color:var(--text-muted);font-size:0.82rem;">No topics yet — create one first</span>`;
    return;
  }
  wrap.innerHTML = allTopics.map(t => `
    <label class="topic-check-item">
      <input type="checkbox" value="${t.id}" ${selectedIds.includes(t.id) ? 'checked' : ''}>
      ${t.name}
    </label>
  `).join('');
}

/* Auto slug */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('fTitle')?.addEventListener('input', e => {
    document.getElementById('fSlug').value = e.target.value
      .toLowerCase().replace(/[^a-z0-9\s-]/g,'').trim().replace(/\s+/g,'-');
  });

  document.getElementById('submitProblemBtn')?.addEventListener('click', submitProblemForm);
  document.getElementById('addTcBtn')?.addEventListener('click', addTestCase);
  document.getElementById('clearFormBtn')?.addEventListener('click', () => {
    document.getElementById('problemForm').reset();
    document.getElementById('tcList').innerHTML = '';
    tcCounter = 0;
  });

  document.getElementById('createTopicBtn')?.addEventListener('click', createTopic);
  document.getElementById('viewAllSubmissions')?.addEventListener('click', () => showSection('submissions'));
});

function addTestCase() {
  const id  = ++tcCounter;
  const row = document.createElement('div');
  row.className = 'testcase-item';
  row.id = `tc-${id}`;
  row.innerHTML = `
    <div class="form-field">
      <label>Input</label>
      <textarea rows="3" placeholder="e.g. [2,7,11,15]" data-tc-input></textarea>
    </div>
    <div class="form-field">
      <label>Expected Output</label>
      <input type="text" placeholder="e.g. [0,1]" data-tc-output>
    </div>
    <div class="tc-sample-toggle">
      <input type="checkbox" data-tc-sample id="sample-${id}">
      <label for="sample-${id}" style="cursor:pointer;font-size:0.75rem;">Sample</label>
    </div>
    <button class="btn-remove-tc" data-remove="tc-${id}">✕</button>
  `;
  row.querySelector('[data-remove]').addEventListener('click', () => row.remove());
  document.getElementById('tcList').appendChild(row);
}

async function submitProblemForm() {
  const title       = document.getElementById('fTitle').value.trim();
  const slug        = document.getElementById('fSlug').value.trim();
  const difficulty  = document.getElementById('fDifficulty').value;
  const statement   = document.getElementById('fStatement').value.trim();
  const constraints = document.getElementById('fConstraints').value.trim();

  if (!title || !slug || !statement) {
    showWarning('Title, slug and statement are required'); return;
  }

  const topicIds = [...document.querySelectorAll('#topicChecks input:checked')]
    .map(cb => +cb.value);

  const dto = { title, slug, difficulty, statement, constraints, topicIds };

  const tcRows  = [...document.querySelectorAll('#tcList .testcase-item')];
  const testCases = tcRows.map(row => ({
    input:          row.querySelector('[data-tc-input]').value.trim(),
    expectedOutput: row.querySelector('[data-tc-output]').value.trim(),
    isSample:       row.querySelector('[data-tc-sample]').checked
  })).filter(tc => tc.input || tc.expectedOutput);

  const btn = document.getElementById('submitProblemBtn');
  btn.disabled = true; btn.textContent = 'Creating…';

  try {
    const created = await ProblemsAPI.create(dto);

    if (testCases.length && created?.id) {
      await Promise.all(testCases.map(tc =>
        apiFetch(`/problems/${created.id}/testcases`, {
          method: 'POST', body: JSON.stringify(tc)
        })
      ));
    }

    showSuccess('Problem created successfully!');
    document.getElementById('problemForm').reset();
    document.getElementById('tcList').innerHTML = '';
    tcCounter = 0;
    await showSection('problems');

  } catch (err) {
    showError(err.message);
  } finally {
    btn.disabled = false; btn.textContent = 'Create Problem';
  }
}

function confirmDelete(id, title) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box confirm-modal">
      <div class="modal-header">
        <span class="modal-title">⚠ Delete Problem</span>
        <button class="modal-close">✕</button>
      </div>
      <p>Delete "<strong>${title}</strong>"? This removes the problem, all test cases and hints. Cannot be undone.</p>
      <div class="confirm-actions">
        <button class="btn btn-outline" id="cancelDel">Cancel</button>
        <button class="btn-del btn" id="confirmDel">Yes, delete</button>
      </div>
    </div>
  `;
  modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
  modal.querySelector('#cancelDel').addEventListener('click', () => modal.remove());
  modal.querySelector('#confirmDel').addEventListener('click', async () => {
    modal.remove();
    try {
      await ProblemsAPI.delete(id);
      showSuccess('Problem deleted');
      await loadProblems();
    } catch (err) { showError(err.message); }
  });
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

/* ─────────────────────────────────────────────────────────
   MANAGE TESTCASES + HINT MODAL
   ───────────────────────────────────────────────────────── */
async function openManageModal(problemId, title) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box" style="max-width:680px;">
      <div class="modal-header">
        <span class="modal-title">Manage: ${title}</span>
        <button class="modal-close">✕</button>
      </div>
      <div style="display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:20px;">
        <button class="panel-tab active" id="tabTcBtn" style="padding:10px 16px;border-bottom:2px solid var(--accent);color:var(--text-primary);background:none;border-top:none;border-left:none;border-right:none;cursor:pointer;font-family:inherit;">Test Cases</button>
        <button class="panel-tab" id="tabHintBtn" style="padding:10px 16px;border-bottom:2px solid transparent;color:var(--text-muted);background:none;border-top:none;border-left:none;border-right:none;cursor:pointer;font-family:inherit;">Hint</button>
      </div>

      <div id="tabTc">
        <div id="existingTcs"><div style="color:var(--text-muted);font-size:0.85rem;">Loading…</div></div>
        <div style="border-top:1px solid var(--border);padding-top:16px;margin-top:16px;">
          <div style="font-size:0.85rem;font-weight:600;margin-bottom:10px;">Add New Test Case</div>
          <div style="display:grid;grid-template-columns:1fr 1fr auto auto;gap:10px;align-items:end;">
            <div class="form-field"><label>Input</label><input type="text" id="newTcInput" placeholder="Input"></div>
            <div class="form-field"><label>Expected Output</label><input type="text" id="newTcOutput" placeholder="Output"></div>
            <div class="tc-sample-toggle"><input type="checkbox" id="newTcSample"><label for="newTcSample" style="cursor:pointer;">Sample</label></div>
            <button class="btn btn-green" id="addTcBtn2" style="align-self:flex-end;padding:8px 14px;">+ Add</button>
          </div>
        </div>
      </div>

      <div id="tabHint" style="display:none;">
        <div class="form-field" style="margin-bottom:16px;">
          <label>Hint Content</label>
          <textarea id="hintContent" rows="4" placeholder="Write a helpful hint…"></textarea>
        </div>
        <button class="btn btn-orange" id="saveHintBtn">Save Hint</button>
      </div>
    </div>
  `;

  // Tab switching
  modal.querySelector('#tabTcBtn').addEventListener('click', () => {
    modal.querySelector('#tabTc').style.display   = 'block';
    modal.querySelector('#tabHint').style.display = 'none';
    modal.querySelector('#tabTcBtn').style.borderBottomColor   = 'var(--accent)';
    modal.querySelector('#tabTcBtn').style.color               = 'var(--text-primary)';
    modal.querySelector('#tabHintBtn').style.borderBottomColor = 'transparent';
    modal.querySelector('#tabHintBtn').style.color             = 'var(--text-muted)';
  });
  modal.querySelector('#tabHintBtn').addEventListener('click', () => {
    modal.querySelector('#tabTc').style.display   = 'none';
    modal.querySelector('#tabHint').style.display = 'block';
    modal.querySelector('#tabHintBtn').style.borderBottomColor = 'var(--accent)';
    modal.querySelector('#tabHintBtn').style.color             = 'var(--text-primary)';
    modal.querySelector('#tabTcBtn').style.borderBottomColor   = 'transparent';
    modal.querySelector('#tabTcBtn').style.color               = 'var(--text-muted)';
  });

  modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);

  // Load test cases
  try {
    const tcs = await TestCasesAPI.getByProblem(problemId);
    renderExistingTcs(tcs);
  } catch { document.getElementById('existingTcs').innerHTML = '<span style="color:var(--red);">Failed to load</span>'; }

  // Load hint
  try {
    const hint = await HintsAPI.getByProblem(problemId);
    if (hint?.content) document.getElementById('hintContent').value = hint.content;
  } catch {}

  // Add test case button
  modal.querySelector('#addTcBtn2').addEventListener('click', async () => {
    const input  = document.getElementById('newTcInput').value.trim();
    const output = document.getElementById('newTcOutput').value.trim();
    const sample = document.getElementById('newTcSample').checked;
    if (!input || !output) { showWarning('Both input and output are required'); return; }
    try {
      await apiFetch(`/problems/${problemId}/testcases`, {
        method: 'POST',
        body: JSON.stringify({ input, expectedOutput: output, isSample: sample })
      });
      showSuccess('Test case added');
      document.getElementById('newTcInput').value  = '';
      document.getElementById('newTcOutput').value = '';
      document.getElementById('newTcSample').checked = false;
      const tcs = await TestCasesAPI.getByProblem(problemId);
      renderExistingTcs(tcs);
    } catch (err) { showError(err.message); }
  });

  // Save hint button
  modal.querySelector('#saveHintBtn').addEventListener('click', async () => {
    const content = document.getElementById('hintContent').value.trim();
    if (!content) { showWarning('Hint cannot be empty'); return; }
    try {
      await apiFetch('/hint', {
        method: 'POST',
        body: JSON.stringify({ problemId, content })
      });
      showSuccess('Hint saved');
    } catch (err) { showError(err.message); }
  });
}

function renderExistingTcs(tcs) {
  const el = document.getElementById('existingTcs');
  if (!el) return;
  if (!tcs.length) {
    el.innerHTML = '<div style="color:var(--text-muted);font-size:0.85rem;margin-bottom:12px;">No test cases yet.</div>';
    return;
  }
  el.innerHTML = `
    <div style="font-size:0.85rem;font-weight:600;margin-bottom:8px;">Existing (${tcs.length})</div>
    <div style="display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto;margin-bottom:8px;">
      ${tcs.map((tc,i) => `
        <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;padding:10px;background:var(--bg-elevated);border:1px solid var(--border);border-radius:var(--radius-sm);font-family:var(--font-mono);font-size:0.8rem;align-items:center;">
          <span><strong style="font-family:var(--font-sans);color:var(--text-muted);">In:</strong> ${escHtml(tc.input)}</span>
          <span><strong style="font-family:var(--font-sans);color:var(--text-muted);">Out:</strong> ${escHtml(tc.expectedOutput)}</span>
          <span style="color:var(--green);font-size:0.72rem;">${tc.isSample ? 'Sample' : ''}</span>
        </div>
      `).join('')}
    </div>
  `;
}

/* ─────────────────────────────────────────────────────────
   TOPICS
   ───────────────────────────────────────────────────────── */
async function loadTopics() {
  const tbody = document.getElementById('topicsBody');
  tbody.innerHTML = skeletonRows(4, 4);
  try {
    allTopics = await TopicsAPI.getAll();
    if (!allTopics.length) {
      tbody.innerHTML = `<tr><td colspan="4"><div class="admin-empty"><div class="ei">🏷️</div><p>No topics yet.</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = allTopics.map(t => `
      <tr>
        <td>${t.id}</td>
        <td><strong>${t.name}</strong></td>
        <td>${t.problemCount || 0}</td>
        <td>${t.description || '—'}</td>
      </tr>
    `).join('');
  } catch (err) { showError(err.message); }
}

async function createTopic() {
  const name = document.getElementById('newTopicName').value.trim();
  const desc = document.getElementById('newTopicDesc').value.trim();
  if (!name) { showWarning('Topic name is required'); return; }
  try {
    await apiFetch('/topics', {
      method: 'POST',
      body: JSON.stringify({ name, description: desc })
    });
    showSuccess('Topic created');
    document.getElementById('newTopicName').value = '';
    document.getElementById('newTopicDesc').value = '';
    await loadTopics();
  } catch (err) { showError(err.message); }
}

/* ─────────────────────────────────────────────────────────
   USERS
   ───────────────────────────────────────────────────────── */
async function loadUsers() {
  const tbody = document.getElementById('usersBody');
  tbody.innerHTML = skeletonRows(5, 4);
  try {
    const data = await apiFetch('/user');
    allUsers = Array.isArray(data) ? data : [];
    renderUsersTable(allUsers);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-muted);">${err.message}</td></tr>`;
  }
}

function renderUsersTable(users) {
  const tbody = document.getElementById('usersBody');
  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="admin-empty"><div class="ei">👥</div><p>No users found.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${u.userId || u.id}</td>
      <td><strong>${u.userName || u.username}</strong></td>
      <td>${u.userEmail || u.email}</td>
      <td>
        <button class="btn-del" data-uid="${u.userId||u.id}" data-uname="${escHtml(u.userName||u.username)}">Delete</button>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-del[data-uid]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id   = +btn.dataset.uid;
      const name = btn.dataset.uname;
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-box confirm-modal">
          <div class="modal-header"><span class="modal-title">⚠ Delete User</span><button class="modal-close">✕</button></div>
          <p>Delete user "<strong>${name}</strong>"? This cannot be undone.</p>
          <div class="confirm-actions">
            <button class="btn btn-outline" id="cancelU">Cancel</button>
            <button class="btn-del btn" id="confirmU">Yes, delete</button>
          </div>
        </div>
      `;
      modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
      modal.querySelector('#cancelU').addEventListener('click', () => modal.remove());
      modal.querySelector('#confirmU').addEventListener('click', async () => {
        modal.remove();
        try {
          await apiFetch(`/user/${id}`, { method: 'DELETE' });
          showSuccess('User deleted');
          await loadUsers();
        } catch (err) { showError(err.message); }
      });
      modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
      document.body.appendChild(modal);
    });
  });
}

/* ─────────────────────────────────────────────────────────
   SUBMISSIONS
   ───────────────────────────────────────────────────────── */
async function loadSubmissions() {
  const tbody = document.getElementById('submissionsBody');
  tbody.innerHTML = skeletonRows(8, 5);
  try {
    allSubmissions = await SubmissionsAPI.getAll();
    renderSubmissionsTable(allSubmissions.slice().reverse());
  } catch (err) { showError(err.message); }
}

function renderSubmissionsTable(subs) {
  const tbody = document.getElementById('submissionsBody');
  if (!subs.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="admin-empty"><div class="ei">📋</div><p>No submissions yet.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = subs.map(s => {
    const vcls = s.status?.toLowerCase().includes('accept') ? 'verdict-accepted'
               : s.status?.toLowerCase().includes('wrong')  ? 'verdict-wrong' : 'verdict-error';
    return `
      <tr>
        <td>#${s.submissionId || s.id}</td>
        <td>${s.problemId || '—'}</td>
        <td>${s.language || '—'}</td>
        <td class="${vcls}">${s.status}</td>
        <td>${formatDate(s.submittedAt || s.createdAt)}</td>
      </tr>
    `;
  }).join('');
}

/* ─────────────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────────────── */
function skeletonRows(rows, cols) {
  return Array.from({ length: rows }, () =>
    `<tr>${Array.from({ length: cols }, () =>
      `<td><div class="skeleton" style="height:16px;border-radius:4px;"></div></td>`
    ).join('')}</tr>`
  ).join('');
}

function escHtml(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}