/* =========================================================
   TOPICS.JS
   ========================================================= */
import { TopicsAPI, ProblemsAPI } from './api.js';
import { renderNavbar, renderFooter, difficultyBadge, isLoggedIn, showError } from './utils.js';

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar('Topics');

  await loadTopics();

  renderFooter();
});

async function loadTopics() {
  const list = document.getElementById('topicsList');
  const summaryEl = document.getElementById('progressSummary');

  // skeletons
  list.innerHTML = Array.from({ length: 5 }, () => `
    <div class="topic-row">
      <div class="topic-row-header" style="cursor:default;">
        <div class="skeleton" style="height:20px;width:200px;border-radius:4px;"></div>
        <div class="skeleton" style="height:20px;width:60px;border-radius:4px;"></div>
      </div>
    </div>
  `).join('');

  try {
    const [topics, allProblems] = await Promise.all([
      TopicsAPI.getAll(),
      ProblemsAPI.getAll()
    ]);

    let solvedIds = [];
    if (isLoggedIn()) {
      try { solvedIds = await ProblemsAPI.getSolved(); } catch {}
    }

    const totalProblems = allProblems.length;
    const totalSolved   = solvedIds.length;

    // Update progress summary
    updateSummary(totalSolved, totalProblems);

    if (!topics.length) {
      list.innerHTML = `<div style="text-align:center;padding:60px;color:var(--text-muted);">No topics yet.</div>`;
      return;
    }

    list.innerHTML = topics.map((topic, idx) => buildTopicRow(topic, solvedIds)).join('');

    // Attach toggle events
    list.querySelectorAll('.topic-row-header').forEach(header => {
      header.addEventListener('click', () => toggleTopic(header.closest('.topic-row')));
    });

  } catch (err) {
    list.innerHTML = `<div style="text-align:center;padding:60px;color:var(--red);">Failed to load topics: ${err.message}</div>`;
  }
}

function buildTopicRow(topic, solvedIds) {
  const solved = topic.solvedCount || 0;
  const total  = topic.problemCount || 0;
  const pct    = total > 0 ? Math.round((solved / total) * 100) : 0;

  return `
    <div class="topic-row" data-topic-id="${topic.id}" data-loaded="false">
      <div class="topic-row-header">
        <div class="topic-meta">
          <span class="topic-name">${topic.name}</span>
          <div class="topic-progress-bar-wrap">
            <div class="topic-progress-bar-fill" style="width:${pct}%"></div>
          </div>
          <span class="topic-counts">
            <span>${solved}</span>/${total} solved
          </span>
        </div>
        <div class="topic-toggle">▼</div>
      </div>
      <div class="topic-problems">
        <div class="topic-problems-inner">
          <div class="topic-empty">Loading problems…</div>
        </div>
      </div>
    </div>
  `;
}

async function toggleTopic(row) {
  const problemsPanel = row.querySelector('.topic-problems');
  const isOpen  = row.classList.contains('open');

  // Close all others
  document.querySelectorAll('.topic-row.open').forEach(r => {
    if (r !== row) { r.classList.remove('open'); r.querySelector('.topic-problems').classList.remove('open'); }
  });

  if (isOpen) {
    row.classList.remove('open');
    problemsPanel.classList.remove('open');
    return;
  }

  row.classList.add('open');
  problemsPanel.classList.add('open');

  // Lazy load problems
  if (row.dataset.loaded === 'false') {
    row.dataset.loaded = 'true';
    const topicId = row.dataset.topicId;
    const inner   = row.querySelector('.topic-problems-inner');

    try {
      const problems = await TopicsAPI.getProblemsByTopic(topicId);
      if (!problems.length) {
        inner.innerHTML = `<div class="topic-empty">No problems in this topic yet.</div>`;
        return;
      }
      inner.innerHTML = problems.map(p => buildProblemRow(p)).join('');
    } catch (err) {
      inner.innerHTML = `<div class="topic-empty" style="color:var(--red);">Failed to load problems.</div>`;
    }
  }
}

function buildProblemRow(problem) {
  const badge = difficultyBadge(problem.difficulty);
  return `
    <div class="problem-row" onclick="window.location.href='problem-details.html?slug=${problem.slug}'">
      <div class="status-icon" title="Not solved">○</div>
      <span class="title-link">${problem.title}</span>
      <div class="difficulty">${badge}</div>
      <div class="actions">
        <span class="action-btn">Solve →</span>
      </div>
    </div>
  `;
}

function updateSummary(solved, total) {
  const el = document.getElementById('progressSummary');
  if (!el) return;

  const pct = total > 0 ? solved / total : 0;
  const radius = 30, circ = 2 * Math.PI * radius;
  const dash   = circ * pct;

  el.innerHTML = `
    <div class="progress-ring-wrap">
      <svg class="ring" width="72" height="72" viewBox="0 0 72 72">
        <circle class="ring-bg"   cx="36" cy="36" r="${radius}" stroke-width="5"/>
        <circle class="ring-fill" cx="36" cy="36" r="${radius}" stroke-width="5"
          stroke-dasharray="${dash} ${circ}"
          stroke-dashoffset="0"/>
      </svg>
    </div>
    <div>
      <div class="big-num">${solved}<span style="font-size:1rem;color:var(--text-muted)">/${total}</span></div>
      <div class="label">Problems Solved</div>
    </div>
  `;
}
