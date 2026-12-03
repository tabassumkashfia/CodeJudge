/* =========================================================
   PROBLEMS.JS
   ========================================================= */
import { ProblemsAPI, TopicsAPI } from './api.js';
import { renderNavbar, renderFooter, difficultyBadge, isLoggedIn, showError } from './utils.js';

const PAGE_SIZE = 20;

let allProblems  = [];
let allTopics    = [];
let solvedIds    = [];
let currentPage  = 1;
let sortKey      = 'id';
let sortAsc      = true;

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar('Problems');
  await loadData();
  initFilters();
  renderFooter();
});

async function loadData() {
  showSkeleton();
  try {
    [allProblems, allTopics] = await Promise.all([
      ProblemsAPI.getAll(),
      TopicsAPI.getAll()
    ]);
    if (isLoggedIn()) {
      try { solvedIds = await ProblemsAPI.getSolved(); } catch {}
    }
    populateTopicFilter();
    renderTable();
  } catch (err) {
    document.getElementById('tableBody').innerHTML = `
      <tr><td colspan="5" class="empty-table"><div class="empty-icon">⚠️</div><h3>Failed to load problems</h3><p>${err.message}</p></td></tr>
    `;
  }
}

function showSkeleton() {
  document.getElementById('tableBody').innerHTML = Array.from({ length: 8 }, () => `
    <tr>
      <td><div class="skeleton" style="width:20px;height:20px;border-radius:50%;margin:0 auto;"></div></td>
      <td><div class="skeleton" style="height:16px;width:80%;"></div></td>
      <td><div class="skeleton" style="height:20px;width:60px;border-radius:20px;"></div></td>
      <td><div class="skeleton" style="height:20px;width:80px;border-radius:4px;"></div></td>
      <td><div class="skeleton" style="height:28px;width:70px;border-radius:4px;"></div></td>
    </tr>
  `).join('');
}

function populateTopicFilter() {
  const sel = document.getElementById('topicFilter');
  allTopics.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    sel.appendChild(opt);
  });
}

function getFiltered() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const diff   = document.getElementById('diffFilter').value;
  const topic  = document.getElementById('topicFilter').value;

  return allProblems.filter(p => {
    const matchSearch = !search || p.title.toLowerCase().includes(search);
    const matchDiff   = !diff  || p.difficulty === diff;
    const matchTopic  = !topic || (p.topicIds && p.topicIds.includes(+topic));
    return matchSearch && matchDiff && matchTopic;
  });
}

function getSorted(problems) {
  return [...problems].sort((a, b) => {
    if (sortKey === 'id')         return sortAsc ? a.id - b.id : b.id - a.id;
    if (sortKey === 'title')      return sortAsc ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title);
    if (sortKey === 'difficulty') {
      const order = { 'Easy': 1, 'Medium': 2, 'Hard': 3 };
      return sortAsc ? (order[a.difficulty]||0) - (order[b.difficulty]||0)
                     : (order[b.difficulty]||0) - (order[a.difficulty]||0);
    }
    return 0;
  });
}

function renderTable() {
  const filtered = getFiltered();
  const sorted   = getSorted(filtered);
  const total    = sorted.length;

  document.getElementById('resultsCount').textContent = `${total} problem${total !== 1 ? 's' : ''}`;

  const start = (currentPage - 1) * PAGE_SIZE;
  const page  = sorted.slice(start, start + PAGE_SIZE);
  const tbody = document.getElementById('tableBody');

  if (!page.length) {
    tbody.innerHTML = `
      <tr><td colspan="5">
        <div class="empty-table">
          <div class="empty-icon">🔍</div>
          <h3>No problems found</h3>
          <p>Try adjusting your filters</p>
        </div>
      </td></tr>
    `;
  } else {
    tbody.innerHTML = page.map(p => buildRow(p)).join('');
  }

  renderPagination(total);
  updateSortHeaders();
}

function buildRow(problem) {
  const isSolved  = solvedIds.includes(problem.id);
  const statusIcon = isSolved
    ? `<span class="solved-icon" title="Solved">✓</span>`
    : `<span class="unsolved-icon" title="Not solved">○</span>`;
  const badge = difficultyBadge(problem.difficulty);

  return `
    <tr onclick="window.location.href='problem-details.html?slug=${problem.slug}'">
      <td class="status-col">${statusIcon}</td>
      <td class="problem-title-cell">${problem.title}</td>
      <td>${badge}</td>
      <td><span class="topic-tag">—</span></td>
      <td><button class="video-btn" onclick="event.stopPropagation();openVideoModal('${problem.title}')">▶ Video</button></td>
    </tr>
  `;
}

function renderPagination(total) {
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const el = document.getElementById('pagination');
  if (totalPages <= 1) { el.innerHTML = ''; return; }

  let html = '';
  html += `<button class="page-btn" onclick="goPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>‹</button>`;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
      html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
    } else if (Math.abs(i - currentPage) === 2) {
      html += `<span style="color:var(--text-muted);padding:0 4px;">…</span>`;
    }
  }

  html += `<button class="page-btn" onclick="goPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>›</button>`;
  el.innerHTML = html;
}

function updateSortHeaders() {
  document.querySelectorAll('.problems-table th[data-sort]').forEach(th => {
    const key = th.dataset.sort;
    th.classList.toggle('sorted', key === sortKey);
    const arrow = th.querySelector('.sort-arrow');
    if (arrow) arrow.textContent = key === sortKey ? (sortAsc ? '↑' : '↓') : '↕';
  });
}

function initFilters() {
  document.getElementById('searchInput').addEventListener('input', () => { currentPage = 1; renderTable(); });
  document.getElementById('diffFilter').addEventListener('change', () => { currentPage = 1; renderTable(); });
  document.getElementById('topicFilter').addEventListener('change', () => { currentPage = 1; renderTable(); });

  document.querySelectorAll('.problems-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (sortKey === key) sortAsc = !sortAsc;
      else { sortKey = key; sortAsc = true; }
      currentPage = 1;
      renderTable();
    });
  });
}

// Globals for inline handlers
window.goPage = (page) => {
  const total = getFiltered().length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  if (page < 1 || page > totalPages) return;
  currentPage = page;
  renderTable();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.openVideoModal = (title) => {
  const query = encodeURIComponent(title + ' solution tutorial');
  const src   = `https://www.youtube.com/results?search_query=${query}`;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="video-modal-box">
      <div class="video-modal-header">
        <h3>🎥 Video Solution: ${title}</h3>
        <button class="modal-close" onclick="this.closest('.modal-backdrop').remove()">✕</button>
      </div>
      <div style="padding:24px;text-align:center;">
        <p style="color:var(--text-secondary);margin-bottom:20px;">
          Click the button to search for a video solution on YouTube.
        </p>
        <a href="${src}" target="_blank" rel="noopener" class="btn btn-orange">
          ▶ Search on YouTube
        </a>
      </div>
    </div>
  `;
  backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
  document.body.appendChild(backdrop);
};
