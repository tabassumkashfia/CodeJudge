/* =========================================================
   HOME.JS — Landing page: featured problems, topics, canvas
   ========================================================= */
import { renderNavbar, renderFooter, difficultyBadge, showError } from './utils.js';
import { ProblemsAPI, TopicsAPI } from './api.js';

const TOPIC_ICONS = {
  'Array': '📦', 'String': '📝', 'Tree': '🌳', 'Graph': '🔗',
  'Dynamic Programming': '🧮', 'Math': '➗', 'Sorting': '⬆',
  'Binary Search': '🔍', 'Stack': '📚', 'Queue': '🔄',
  'Linked List': '⛓', 'Recursion': '🔁', 'Greedy': '💰',
  'Backtracking': '↩', 'Hashing': '#️⃣', 'Two Pointers': '👆👆',
};

document.addEventListener('DOMContentLoaded', async () => {
  renderNavbar('Home');

  // Code rain canvas
  initCanvas();

  // Scroll reveal
  initScrollReveal();

  // Load data
  loadFeaturedProblems();
  loadTopics();
  renderFooter();
});

/* ── Canvas code rain ── */
function initCanvas() {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const chars = '01アイウエオカキクケコサシスセソ<>{}[];()=>'.split('');
  const fontSize = 14;
  let columns = Math.floor(canvas.width / fontSize);
  let drops = Array.from({ length: columns }, () => Math.random() * -100);

  function draw() {
    ctx.fillStyle = 'rgba(10,10,15,0.04)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f97316';
    ctx.font = `${fontSize}px JetBrains Mono, monospace`;

    drops.forEach((y, i) => {
      const text = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillStyle = i % 3 === 0 ? 'rgba(249,115,22,0.8)' : 'rgba(249,115,22,0.3)';
      ctx.fillText(text, i * fontSize, y * fontSize);
      if (y * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    });
  }

  setInterval(draw, 50);
}

/* ── Scroll reveal ── */
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

/* ── Featured Problems ── */
async function loadFeaturedProblems() {
  const grid = document.getElementById('featuredProblems');
  if (!grid) return;

  // Show skeletons
  grid.innerHTML = Array.from({ length: 6 }, () => `
    <div class="problem-card">
      <div class="skeleton" style="height:20px;width:70%;margin-bottom:12px;"></div>
      <div class="skeleton" style="height:14px;width:30%;margin-bottom:16px;"></div>
      <div style="display:flex;gap:6px;">
        <div class="skeleton" style="height:22px;width:60px;border-radius:20px;"></div>
        <div class="skeleton" style="height:22px;width:80px;border-radius:20px;"></div>
      </div>
    </div>
  `).join('');

  try {
    const problems = await ProblemsAPI.getAll();
    const featured = problems.slice(0, 6);

    if (!featured.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px;">No problems yet. Add some from the admin!</div>`;
      return;
    }

    grid.innerHTML = featured.map(p => `
      <div class="problem-card" onclick="window.location.href='problem-details.html?slug=${p.slug}'">
        <div class="problem-card-header">
          <h3>${p.title}</h3>
        </div>
        ${difficultyBadge(p.difficulty)}
      </div>
    `).join('');

  } catch (err) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px;">Could not load problems.</div>`;
  }
}

/* ── Topics ── */
async function loadTopics() {
  const grid = document.getElementById('topicsHomeGrid');
  if (!grid) return;

  grid.innerHTML = Array.from({ length: 8 }, () => `
    <div class="topic-card-home">
      <div class="skeleton" style="height:40px;width:40px;border-radius:50%;margin:0 auto 12px;"></div>
      <div class="skeleton" style="height:18px;width:80%;margin:0 auto 6px;"></div>
      <div class="skeleton" style="height:14px;width:50%;margin:0 auto;"></div>
    </div>
  `).join('');

  try {
    const topics = await TopicsAPI.getAll();
    const show = topics.slice(0, 8);

    grid.innerHTML = show.map(t => `
      <div class="topic-card-home" onclick="window.location.href='topics.html'">
        <div class="topic-icon">${TOPIC_ICONS[t.name] || '💡'}</div>
        <h3>${t.name}</h3>
        <p>${t.problemCount || 0} problems</p>
      </div>
    `).join('');
  } catch {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:20px;">Could not load topics.</div>`;
  }
}
