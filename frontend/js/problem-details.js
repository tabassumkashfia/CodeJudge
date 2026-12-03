
import { ProblemsAPI, Judge0API, SubmissionsAPI, HintsAPI } from './api.js';
import { renderNavbar, showSuccess, showError, showWarning,
         showSpinner, hideSpinner, isLoggedIn, getUser,
         difficultyBadge, formatDate, LANGUAGES } from './utils.js';
import { requireAuthWithRedirect } from './auth.js';

let monacoEditor   = null;
let currentProblem = null;
let currentLangId  = 54; // C++ default
let testCases      = [];
let activeTcIdx    = 0;

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar();

  const slug = new URLSearchParams(window.location.search).get('slug');
  if (!slug) { showError('No problem specified'); return; }

  await loadProblem(slug);
  initMonaco();
  initPanelTabs();
  initBottomTabs();
  initResizer();
  initLangSwitch();
  loadSubmissionHistory(currentProblem?.id);
});

/* ── Load problem ── */
async function loadProblem(slug) {
  try {
    showSpinner();
    const problem = await ProblemsAPI.getBySlug(slug);
    hideSpinner();
    currentProblem = problem;
    testCases = (problem.testCases || []).filter(tc => tc.input !== undefined);
    renderProblemInfo(problem);
    buildTestcasePanel();
    loadHint(problem.id);
  } catch (err) {
    hideSpinner();
    document.getElementById('problemTitle').textContent = 'Problem not found';
    showError(err.message);
  }
}

function renderProblemInfo(p) {
  document.title = `${p.title} — CodeJudge`;
  document.getElementById('problemTitle').textContent = p.title;

  const meta = document.getElementById('problemMeta');
  meta.innerHTML = `
    ${difficultyBadge(p.difficulty)}
    ${(p.topics || []).map(t => `<span class="badge" style="background:var(--blue-dim);color:var(--blue);">${t}</span>`).join('')}
  `;

  document.getElementById('problemStatement').innerHTML = formatStatement(p.statement);

  // Examples from test cases
  const examplesEl = document.getElementById('problemExamples');
  const samples = (p.testCases || []).filter(tc => tc.input !== undefined).slice(0, 3);
  examplesEl.innerHTML = samples.length ? samples.map((tc, i) => `
    <div class="example-block">
      <div class="example-label">Example ${i + 1}</div>
      <div class="example-io">
        <div class="example-row"><strong>Input</strong> <code>${tc.input || '(none)'}</code></div>
        <div class="example-row"><strong>Output</strong> <code>${tc.expectedOutput || '(none)'}</code></div>
      </div>
    </div>
  `).join('') : '';

  // Constraints
  if (p.constraints) {
    document.getElementById('constraintsBlock').innerHTML = `
      <div class="constraints-block">
        <h4>Constraints</h4>
        <ul>${p.constraints.split('\n').filter(Boolean).map(c => `<li>${c}</li>`).join('')}</ul>
      </div>
    `;
  }
}

function formatStatement(text) {
  if (!text) return '<p style="color:var(--text-muted);">No description provided.</p>';
  return text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

/* ── Monaco Editor ── */
function initMonaco() {
  // Load from CDN
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs/loader.js';
  script.onload = () => {
    require.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.44.0/min/vs' } });
    require(['vs/editor/editor.main'], () => {
      monacoEditor = monaco.editor.create(document.getElementById('editorContainer'), {
        value:     LANGUAGES[currentLangId]?.starter || '// Start coding here',
        language:  getMonacoLang(currentLangId),
        theme:     'vs-dark',
        fontSize:  14,
        fontFamily:'JetBrains Mono, Fira Code, monospace',
        lineNumbers:'on',
        minimap:   { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        padding:   { top: 12, bottom: 12 },
        renderLineHighlight: 'gutter',
        scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
        bracketPairColorization: { enabled: true },
        tabSize:   4,
      });

      // Custom dark theme
      monaco.editor.defineTheme('codejudge-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '5c5c72', fontStyle: 'italic' },
          { token: 'keyword', foreground: 'f97316', fontStyle: 'bold' },
          { token: 'string',  foreground: '86efac' },
          { token: 'number',  foreground: 'a78bfa' },
        ],
        colors: {
          'editor.background':           '#0a0a0f',
          'editor.lineHighlightBackground': '#1a1a24',
          'editorLineNumber.foreground':  '#3d3d50',
          'editorLineNumber.activeForeground': '#f97316',
          'editor.selectionBackground':   '#f9731633',
        }
      });
      monaco.editor.setTheme('codejudge-dark');
    });
  };
  document.head.appendChild(script);
}

function getMonacoLang(langId) {
  const map = { 54: 'cpp', 63: 'javascript', 71: 'python', 62: 'java' };
  return map[langId] || 'cpp';
}

/* ── Language switch ── */
function initLangSwitch() {
  const sel = document.getElementById('langSelect');
  Object.entries(LANGUAGES).forEach(([id, lang]) => {
    const opt = document.createElement('option');
    opt.value = id; opt.textContent = lang.name;
    if (+id === currentLangId) opt.selected = true;
    sel.appendChild(opt);
  });

  sel.addEventListener('change', () => {
    currentLangId = +sel.value;
    if (monacoEditor) {
      monacoEditor.setValue(LANGUAGES[currentLangId]?.starter || '');
      monaco.editor.setModelLanguage(monacoEditor.getModel(), getMonacoLang(currentLangId));
    }
  });
}

/* ── Panel tabs (left) ── */
function initPanelTabs() {
  document.querySelectorAll('.panel-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.panel-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.target)?.classList.add('active');
    });
  });
}

/* ── Bottom tabs ── */
function initBottomTabs() {
  document.querySelectorAll('.bottom-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.bottom-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.bottom-pane').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.target)?.classList.add('active');
    });
  });
}

/* ── Resizer ── */
function initResizer() {
  const resizer   = document.getElementById('resizer');
  const container = document.querySelector('.split-container');
  const panelLeft = document.querySelector('.panel-left');
  if (!resizer || !container || !panelLeft) return;

  let dragging = false;
  let startX, startW;

  resizer.addEventListener('mousedown', (e) => {
    dragging = true; startX = e.clientX; startW = panelLeft.offsetWidth;
    resizer.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });

  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx   = e.clientX - startX;
    const newW = Math.min(Math.max(startW + dx, 280), container.offsetWidth - 300);
    panelLeft.style.width = newW + 'px';
  });

  document.addEventListener('mouseup', () => {
    dragging = false;
    resizer.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    monacoEditor?.layout();
  });
}

/* ── Testcase panel ── */
function buildTestcasePanel() {
  const selectorEl = document.getElementById('tcSelector');
  const inputEl    = document.getElementById('tcInput');
  if (!selectorEl || !inputEl) return;

  if (!testCases.length) {
    selectorEl.innerHTML = '<span style="color:var(--text-muted);font-size:0.8rem;">No sample test cases</span>';
    return;
  }

  selectorEl.innerHTML = testCases.map((tc, i) => `
    <button class="tc-btn ${i === 0 ? 'active' : ''}" onclick="selectTc(${i})">Case ${i + 1}</button>
  `).join('');

  inputEl.value = testCases[0]?.input || '';
  activeTcIdx = 0;
}

window.selectTc = (i) => {
  activeTcIdx = i;
  document.querySelectorAll('.tc-btn').forEach((btn, idx) => btn.classList.toggle('active', idx === i));
  document.getElementById('tcInput').value = testCases[i]?.input || '';
};

/* ── Run code ── */
window.runCode = async () => {
  if (!monacoEditor) { showWarning('Editor not ready yet'); return; }

  const code  = monacoEditor.getValue();
  const input = document.getElementById('tcInput')?.value || '';

  if (!code.trim()) { showWarning('Write some code first!'); return; }

  const runBtn = document.getElementById('runBtn');
  runBtn.disabled = true; runBtn.textContent = '⏳ Running…';

  // Switch to output tab
  switchBottomTab('outputPane');
  document.getElementById('outputPane').innerHTML = `
    <div class="output-area output-empty">⏳ Running against test case…</div>
  `;

  try {
    const result = await Judge0API.runCode({
      sourceCode: code,
      languageId: currentLangId,
      input
    });

    const out = result.output || result.stdout || '';
    const err = result.error  || result.stderr || result.compileOutput || '';
    const status = result.status || '';

    document.getElementById('outputPane').innerHTML = `
      ${status ? `<div class="result-badge ${err ? 'error' : 'accepted'}">${status}</div>` : ''}
      ${out ? `<div class="output-area output-success">${escapeHtml(out)}</div>` : ''}
      ${err ? `<div class="output-area output-error">Error:\n${escapeHtml(err)}</div>` : ''}
      ${!out && !err ? `<div class="output-area output-empty">No output</div>` : ''}
    `;
  } catch (err) {
    document.getElementById('outputPane').innerHTML =
      `<div class="output-area output-error">⚠ ${err.message}</div>`;
  } finally {
    runBtn.disabled = false; runBtn.textContent = '▷ Run';
  }
};

/* ── Submit code ── */
window.submitCode = async () => {
  if (!requireAuthWithRedirect()) return;
  if (!monacoEditor) { showWarning('Editor not ready'); return; }

  const code = monacoEditor.getValue();
  if (!code.trim()) { showWarning('Write some code first!'); return; }
  if (!currentProblem) { showError('Problem not loaded'); return; }

  const user = getUser();
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true; submitBtn.textContent = '⏳ Judging…';

  switchBottomTab('outputPane');
  document.getElementById('outputPane').innerHTML =
    `<div class="output-area output-empty">⏳ Submitting to judge…</div>`;

  try {
    const result = await Judge0API.submitCode({
      code,
      languageId: currentLangId,
      problemId:  currentProblem.id,
      userId:     user?.id || 0
    });

    showVerdictModal(result);
    loadSubmissionHistory(currentProblem.id);

  } catch (err) {
    showError(err.message);
    document.getElementById('outputPane').innerHTML =
      `<div class="output-area output-error">⚠ Submission error: ${err.message}</div>`;
  } finally {
    submitBtn.disabled = false; submitBtn.textContent = '✓ Submit';
  }
};

/* ── Verdict modal ── */
function showVerdictModal(result) {
  const verdict = result?.verdict || result?.status || 'Unknown';
  const passed  = result?.passed ?? result?.passedTests ?? '—';
  const total   = result?.total  ?? result?.totalTests  ?? '—';

  const isAccepted = verdict.toLowerCase().includes('accept');
  const icon  = isAccepted ? '🎉' : verdict.toLowerCase().includes('wrong') ? '✗' : '⚠';
  const cls   = isAccepted ? 'accepted' : verdict.toLowerCase().includes('wrong') ? 'wrong' : 'error';
  const color = isAccepted ? 'var(--green)' : 'var(--red)';

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box submit-modal">
      <div class="modal-header">
        <span class="modal-title">Submission Result</span>
        <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">✕</button>
      </div>
      <div class="verdict-display">
        <div class="verdict-icon">${icon}</div>
        <div class="verdict-text" style="color:${color};">${verdict}</div>
        <div class="verdict-sub">${isAccepted ? 'All test cases passed!' : 'Keep trying — you\'re close!'}</div>
      </div>
      <div class="verdict-stats">
        <div class="verdict-stat">
          <div class="val" style="color:${color};">${passed}</div>
          <div class="key">Tests Passed</div>
        </div>
        <div class="verdict-stat">
          <div class="val">${total}</div>
          <div class="key">Total Tests</div>
        </div>
      </div>
      <button class="btn btn-orange" style="width:100%;" onclick="this.closest('.modal-backdrop').remove()">
        ${isAccepted ? 'Continue →' : 'Keep Going →'}
      </button>
    </div>
  `;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

/* ── Load submission history ── */
async function loadSubmissionHistory(problemId) {
  if (!problemId) return;
  const tbody = document.getElementById('historyBody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:16px;">Loading…</td></tr>`;

  try {
    const submissions = await SubmissionsAPI.getByProblem(problemId);
    if (!submissions.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:20px;">No submissions yet</td></tr>`;
      return;
    }

    tbody.innerHTML = submissions.slice(0, 20).reverse().map(s => {
      const vcls = s.status?.toLowerCase().includes('accept') ? 'verdict-accepted'
                 : s.status?.toLowerCase().includes('wrong')  ? 'verdict-wrong'
                 : 'verdict-error';
      return `
        <tr>
          <td class="${vcls}">${s.status}</td>
          <td>${s.language || '—'}</td>
          <td>${s.passedCount ?? s.passedTests ?? '—'}/${s.totalCount ?? s.totalTests ?? '—'}</td>
          <td>${formatDate(s.submittedAt || s.createdAt)}</td>
        </tr>
      `;
    }).join('');
  } catch {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:16px;">Could not load history</td></tr>`;
  }
}

/* ── Hint ── */
async function loadHint(problemId) {
  const hintBody = document.getElementById('hintBody');
  const hintInner = document.getElementById('hintInner');
  if (!hintBody || !hintInner) return;
  try {
    const hint = await HintsAPI.getByProblem(problemId);
    if (hint?.content) {
      hintInner.textContent = hint.content;
      document.getElementById('hintToggle')?.removeAttribute('hidden');
    }
  } catch {}
}

window.toggleHint = () => {
  const toggle = document.getElementById('hintToggle');
  const body   = document.getElementById('hintBody');
  toggle.classList.toggle('open');
  body.classList.toggle('open');
};

/* ── Helpers ── */
function switchBottomTab(targetId) {
  document.querySelectorAll('.bottom-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.target === targetId));
  document.querySelectorAll('.bottom-pane').forEach(p =>
    p.classList.toggle('active', p.id === targetId));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}