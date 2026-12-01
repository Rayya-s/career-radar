/**
 * Career Radar — Dark Minimalist Command Center
 * Vanilla ES Module, static hosting ready (GitHub Pages)
 * All GAS backend logic preserved from original app.js
 */

// ============================================================
// CONSTANTS & CONFIG (Preserved 100% from original)
// ============================================================
const STORAGE_KEYS = {
  URL: 'career_radar_gas_url',
  TOKEN: 'career_radar_gas_token'
};

const ROLE_PRESETS = [
  {
    label: 'IT & Security',
    kategori: 'IT & Security',
    keywords: 'it support, helpdesk, soc, security analyst, cybersecurity, network, sysadmin, devops',
    must_keywords: '',
    negative_keywords: 'sales, spg, driver, kurir, cleaning service',
    area_filter: 'Jabodetabek',
    work_mode_filter: 'Semua',
    min_match_score: 60
  },
  {
    label: 'Legal & Compliance',
    kategori: 'Legal & Compliance',
    keywords: 'legal, hukum, paralegal, compliance, corporate legal, contract',
    must_keywords: '',
    negative_keywords: 'sales, spg, driver, kurir, teknisi',
    area_filter: 'Jabodetabek',
    work_mode_filter: 'Semua',
    min_match_score: 60
  },
  {
    label: 'Admin & Finance',
    kategori: 'Admin & Finance',
    keywords: 'admin, administrasi, finance, accounting, akuntansi, tax, pajak, data entry',
    must_keywords: '',
    negative_keywords: 'sales lapangan, driver, kurir, security gedung',
    area_filter: 'Jabodetabek',
    work_mode_filter: 'Semua',
    min_match_score: 60
  },
  {
    label: 'Engineering / Teknik',
    kategori: 'Engineering',
    keywords: 'engineer, teknik, mekanik, elektro, sipil, maintenance, teknisi',
    must_keywords: '',
    negative_keywords: 'sales, spg, telemarketing',
    area_filter: 'Jabodetabek',
    work_mode_filter: 'WFO',
    min_match_score: 60
  },
  {
    label: 'General / Fresh Grad',
    kategori: 'General',
    keywords: 'staff, officer, fresh graduate, management trainee, junior, intern',
    must_keywords: '',
    negative_keywords: 'mlm, deposit, berbayar',
    area_filter: 'Jabodetabek',
    work_mode_filter: 'Semua',
    min_match_score: 55
  }
];

// ============================================================
// STATE MANAGEMENT
// ============================================================
const state = {
  jobs: [],
  users: [],
  sources: [],
  selectedJobId: null,
  activeStatusTab: '',
  filters: {
    search: '',
    user: '',
    workMode: '',
    minScore: '',
    sortBy: 'newest'
  },
  isLoading: false
};

// ============================================================
// DOM HELPERS
// ============================================================
const $ = (id) => document.getElementById(id);
const $$ = (sel, ctx = document) => ctx.querySelectorAll(sel);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================
function showToast(message, type = 'info', duration = 3000) {
  const container = $('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'alert');
  toast.setAttribute('aria-live', 'polite');
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button class="toast-close" aria-label="Tutup">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;
  toast.querySelector('.toast-close').addEventListener('click', () => dismissToast(toast));
  container.appendChild(toast);
  if (duration > 0) setTimeout(() => dismissToast(toast), duration);
  return toast;
}

function dismissToast(toast) {
  toast.classList.add('fade-out');
  toast.addEventListener('animationend', () => toast.remove(), { once: true });
}

// ============================================================
// MODAL MANAGEMENT
// ============================================================
function openModal(modalId) {
  const backdrop = $(modalId + 'Backdrop');
  const panel = $(modalId);
  if (backdrop) backdrop.classList.add('open');
  if (panel) panel.classList.add('open');
  document.body.style.overflow = 'hidden';
  // Focus first focusable element
  setTimeout(() => {
    const focusable = panel?.querySelector('input, select, button:not([data-close])');
    focusable?.focus();
  }, 50);
}

function closeModal(modalId) {
  const backdrop = $(modalId + 'Backdrop');
  const panel = $(modalId);
  if (backdrop) backdrop.classList.remove('open');
  if (panel) panel.classList.remove('open');
  // Check if any other modal is open
  const anyOpen = $$('.modal-backdrop.open, .modal-panel.open').length > 0;
  if (!anyOpen) document.body.style.overflow = '';
}

function closeAllModals() {
  $$('.modal-backdrop, .modal-panel').forEach(el => el.classList.remove('open'));
  document.body.style.overflow = '';
}

// Close on backdrop click
$$('.modal-backdrop').forEach(bd => {
  bd.addEventListener('click', () => {
    const id = bd.id.replace('Backdrop', '');
    closeModal(id);
  });
});

// Close on [data-close] click
$$('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});

// ESC key closes modal/drawer
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('drawerPanel').classList.contains('open')) closeDrawer();
    else closeAllModals();
  }
  // '/' key focuses search (when not in input)
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    e.preventDefault();
    $('filterSearch')?.focus();
  }
});

// ============================================================
// DRAWER (Mobile Detail Panel)
// ============================================================
function openDrawer() {
  $('drawerBackdrop').classList.add('open');
  $('drawerPanel').classList.add('open');
  $('drawerPanel').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  $('drawerBackdrop').classList.remove('open');
  $('drawerPanel').classList.remove('open');
  $('drawerPanel').setAttribute('aria-hidden', 'true');
  // Check if any modal is open
  const anyOpen = $$('.modal-backdrop.open, .modal-panel.open').length > 0;
  if (!anyOpen) document.body.style.overflow = '';
}

$('drawerBackdrop')?.addEventListener('click', closeDrawer);
$('drawerClose')?.addEventListener('click', closeDrawer);

// ============================================================
// LOADING STATE
// ============================================================
function setLoading(loading) {
  state.isLoading = loading;
  const btn = $('btnSync');
  const spinner = $('syncSpinner');
  const icon = $('syncIcon');

  if (btn) {
    btn.disabled = loading;
    btn.classList.toggle('opacity-70', loading);
  }
  if (spinner) {
    spinner.style.display = loading ? 'inline-block' : 'none';
  }
  if (icon) {
    icon.style.display = loading ? 'none' : 'inline-block';
  }
}

function setSyncStatus(text, isError = false) {
  const el = $('syncStatus');
  el.textContent = text;
  el.className = `badge ${isError ? 'badge-rose' : 'badge-emerald'} text-xs px-2 py-0.5`;
}

// ============================================================
// CONFIG HELPERS
// ============================================================
function getConfig() {
  return {
    url: localStorage.getItem(STORAGE_KEYS.URL) || '',
    token: localStorage.getItem(STORAGE_KEYS.TOKEN) || ''
  };
}

// ============================================================
// GAS API CALLS (Preserved 100%)
// ============================================================
async function fetchData() {
  const { url, token } = getConfig();
  if (!url || !token) {
    openModal('modalConfig');
    return;
  }

  setLoading(true);
  setSyncStatus('Menyinkronkan...');

  try {
    const res = await fetch(`${url}?token=${encodeURIComponent(token)}`);
    const body = await res.json();
    if (body.status !== 'ok') throw new Error(body.message || 'Gagal memuat data');

    state.jobs = body.data?.jobs || [];
    state.users = body.data?.users || [];
    state.sources = body.data?.sources || [];

    setLoading(false);

    populateUserFilter();
    renderPipelineTabs();
    renderJobList();
    renderStats();
    renderUsersList();
    renderSourcesList();
    renderPresets();

    // Preserve selection if still exists
    if (state.selectedJobId) {
      const stillExists = state.jobs.some(j => j.job_id === state.selectedJobId);
      if (!stillExists) state.selectedJobId = null;
    }
    updateDetailPanel();

    setSyncStatus(`Sinkron: ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`);
    showToast('Data berhasil disinkronkan', 'success');
  } catch (err) {
    setSyncStatus(`Error: ${err.message}`, true);
    showToast(`Sinkron gagal: ${err.message}`, 'error', 5000);
  } finally {
    setLoading(false);
  }
}

async function postAction(action, payload) {
  const { url, token } = getConfig();
  if (!url || !token) {
    openModal('modalConfig');
    return null;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, action, payload })
  });
  const body = await res.json();
  if (body.status !== 'ok') throw new Error(body.message || 'Action gagal');
  return body;
}

// ============================================================
// RENDER: STATS
// ============================================================
function renderStats() {
  const jobs = state.jobs || [];
  const highMatch = jobs.filter(j => Number(j.match_score || 0) >= 80).length;
  const applied = jobs.filter(j => j.status === 'Sudah Dilamar').length;
  const activeUsers = (state.users || []).filter(u => u.aktif).length;
  const activeSources = (state.sources || []).filter(s => s.aktif).length;

  $('statTotal').textContent = jobs.length;
  $('statHighMatch').textContent = highMatch;
  $('statApplied').textContent = applied;
  $('statActiveMeta').textContent = `${activeUsers} / ${activeSources}`;
}

// ============================================================
// RENDER: PIPELINE TABS
// ============================================================
function renderPipelineTabs() {
  const jobs = state.jobs || [];
  const counts = {
    '': jobs.length,
    'Baru': jobs.filter(j => (j.status || 'Baru') === 'Baru').length,
    'Sudah Dilamar': jobs.filter(j => j.status === 'Sudah Dilamar').length,
    'Diabaikan': jobs.filter(j => j.status === 'Diabaikan').length
  };

  // Update counts
  $('tabCountAll').textContent = counts[''];
  $('tabCountBaru').textContent = counts['Baru'];
  $('tabCountDilamar').textContent = counts['Sudah Dilamar'];
  $('tabCountDiabaikan').textContent = counts['Diabaikan'];

  // Tab click handlers
  $$('#pipelineTabs .pipeline-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#pipelineTabs .pipeline-tab').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      state.activeStatusTab = btn.dataset.status;
      state.filters.search = '';
      $('filterSearch').value = '';
      renderJobList();
    });
  });
}

// ============================================================
// RENDER: JOB LIST (Desktop + Mobile)
// ============================================================
function getFilteredJobs() {
  let filtered = state.jobs || [];

  // Pipeline tab filter
  if (state.activeStatusTab) {
    filtered = filtered.filter(j => (j.status || 'Baru') === state.activeStatusTab);
  }

  // Search
  const q = state.filters.search.trim().toLowerCase();
  if (q) {
    filtered = filtered.filter(job => {
      const hay = `${job.posisi} ${job.perusahaan} ${job.daerah} ${job.syarat_singkat} ${job.sumber} ${job.target_user}`.toLowerCase();
      return hay.includes(q);
    });
  }

  // User filter
  if (state.filters.user) {
    filtered = filtered.filter(job => job.target_user === state.filters.user);
  }

  // Work mode filter
  if (state.filters.workMode) {
    filtered = filtered.filter(job => (job.work_mode || 'WFO') === state.filters.workMode);
  }

  // Min score filter
  if (state.filters.minScore) {
    const min = Number(state.filters.minScore);
    filtered = filtered.filter(job => Number(job.match_score || 0) >= min);
  }

  // Sort
  switch (state.filters.sortBy) {
    case 'score_desc':
      filtered.sort((a, b) => Number(b.match_score || 0) - Number(a.match_score || 0));
      break;
    case 'company_asc':
      filtered.sort((a, b) => (a.perusahaan || '').localeCompare(b.perusahaan || ''));
      break;
    case 'newest':
    default:
      // Assuming jobs come from GAS in reverse chronological (newest first)
      // Keep original order
      break;
  }

  return filtered;
}

function getScoreBadge(score) {
  if (score >= 80) return `<span class="badge badge-emerald font-mono">${score}%</span>`;
  if (score >= 60) return `<span class="badge badge-amber font-mono">${score}%</span>`;
  return `<span class="badge badge-slate font-mono">${score}%</span>`;
}

function getStatusBadge(status) {
  switch (status) {
    case 'Sudah Dilamar': return `<span class="badge badge-info">${escapeHtml(status)}</span>`;
    case 'Diabaikan': return `<span class="badge badge-slate">${escapeHtml(status)}</span>`;
    default: return `<span class="badge badge-emerald">${escapeHtml(status)}</span>`;
  }
}

function getWorkModeBadge(mode) {
  const m = mode || 'WFO';
  const icons = { WFO: '🏢', Hybrid: '🔄', Remote: '🏠' };
  return `<span class="badge badge-slate font-mono">${icons[m] || ''} ${escapeHtml(m)}</span>`;
}

function getExpBadge(exp) {
  if (!exp) return '';
  return `<span class="badge badge-slate font-mono">${escapeHtml(exp)}</span>`;
}

function getFlagBadge(job) {
  const flag = String(job.red_flag_status || 'SAFE').toUpperCase();
  if (flag !== 'SAFE') {
    return `<span class="badge badge-rose">⚠ ${escapeHtml(flag)}</span>`;
  }
  return '';
}

function renderJobItem(job, isSelected) {
  const score = Number(job.match_score || 0);
  const status = job.status || 'Baru';
  const workMode = job.work_mode || 'WFO';
  const exp = job.experience_level || '';
  const selectedClass = isSelected ? 'selected' : '';

  return `
    <article class="job-item ${selectedClass}" data-job-id="${escapeHtml(job.job_id)}" tabindex="0" role="button" aria-pressed="${isSelected}" aria-label="${escapeHtml(job.posisi)} di ${escapeHtml(job.perusahaan)}">
      <div class="job-item-main">
        <h3 class="job-item-title">${escapeHtml(job.posisi || '-')}</h3>
        <div class="job-item-meta">
          <span class="job-item-company">${escapeHtml(job.perusahaan || '-')}</span>
          <span class="job-item-location">· ${escapeHtml(job.daerah || '-')}</span>
          <div class="job-item-badges">
            ${getScoreBadge(score)}
            ${getWorkModeBadge(workMode)}
            ${getExpBadge(exp)}
            ${getFlagBadge(job)}
          </div>
        </div>
      </div>
      <div class="job-item-actions">
        ${getStatusBadge(status)}
      </div>
    </article>
  `;
}

function renderSkeletonJobs(count = 4) {
  return Array.from({ length: count }, () => `
    <article class="job-item">
      <div class="job-item-main">
        <div class="skeleton skeleton-title"></div>
        <div class="job-item-meta">
          <div class="skeleton skeleton-text" style="width: 8rem;"></div>
          <div class="skeleton skeleton-text" style="width: 6rem;"></div>
          <div class="job-item-badges">
            <div class="skeleton skeleton-badge"></div>
            <div class="skeleton skeleton-badge"></div>
          </div>
        </div>
      </div>
      <div class="job-item-actions">
        <div class="skeleton skeleton-badge"></div>
      </div>
    </article>
  `).join('');
}

function renderJobList() {
  const filtered = getFilteredJobs();
  const desktopContainer = $('jobsContainer');
  const mobileContainer = $('mobileJobsContainer');

  if (state.isLoading) {
    desktopContainer.innerHTML = renderSkeletonJobs(5);
    mobileContainer.innerHTML = renderSkeletonJobs(5);
    return;
  }

  if (!filtered.length) {
    const emptyHtml = `
      <div class="empty-state">
        <div class="empty-icon" aria-hidden="true">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </div>
        <p class="empty-title">Tidak ada lowongan</p>
        <p class="empty-desc">${state.activeStatusTab ? `Tidak ada lowongan dengan status "${state.activeStatusTab}"` : 'Coba ubah filter atau klik Sync untuk memuat data terbaru.'}</p>
      </div>
    `;
    desktopContainer.innerHTML = emptyHtml;
    mobileContainer.innerHTML = emptyHtml;
    return;
  }

  const html = filtered.map(job => renderJobItem(job, job.job_id === state.selectedJobId)).join('');
  desktopContainer.innerHTML = html;
  mobileContainer.innerHTML = html;

  // Attach click handlers
  $$('.job-item', desktopContainer).forEach(item => {
    item.addEventListener('click', () => selectJob(item.dataset.jobId));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectJob(item.dataset.jobId);
      }
    });
  });
  $$('.job-item', mobileContainer).forEach(item => {
    item.addEventListener('click', () => {
      selectJob(item.dataset.jobId);
      openDrawer();
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectJob(item.dataset.jobId);
        openDrawer();
      }
    });
  });
}

// ============================================================
// JOB SELECTION & DETAIL PANEL
// ============================================================
function selectJob(jobId) {
  state.selectedJobId = jobId;
  // Update visual selection
  $$('.job-item').forEach(item => {
    const selected = item.dataset.jobId === jobId;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-pressed', selected);
  });
  updateDetailPanel();
}

function updateDetailPanel() {
  const job = state.jobs.find(j => j.job_id === state.selectedJobId);
  const hasJob = !!job;

  // Desktop
  $('detailEmpty').classList.toggle('hidden', hasJob);
  $('detailContent').classList.toggle('hidden', !hasJob);
  // Mobile Drawer
  $('drawerEmpty').classList.toggle('hidden', hasJob);
  $('drawerContent').classList.toggle('hidden', !hasJob);

  if (!hasJob) return;

  // --- Populate Desktop Detail ---
  const score = Number(job.match_score || 0);
  const status = job.status || 'Baru';
  const workMode = job.work_mode || 'WFO';
  const exp = job.experience_level || '';

  // Score
  const scoreEl = $('detailScore');
  scoreEl.textContent = score > 0 ? `${score}%` : '—';
  scoreEl.className = 'detail-score';
  if (score >= 80) scoreEl.classList.add('high');
  else if (score >= 60) scoreEl.classList.add('mid');
  else scoreEl.classList.add('low');

  // Status badge
  $('detailStatusBadge').className = `badge ${
    status === 'Sudah Dilamar' ? 'badge-info' :
    status === 'Diabaikan' ? 'badge-slate' : 'badge-emerald'
  }`;
  $('detailStatusBadge').textContent = status;

  // Work mode & experience
  $('detailWorkMode').textContent = workMode;
  $('detailExperience').textContent = exp || '—';
  $('detailExperience').classList.toggle('hidden', !exp);

  // Title & Company/Location
  $('detailTitle').textContent = job.posisi || '-';
  $('detailCompanyLocation').innerHTML = `
    <span class="text-accent font-medium">${escapeHtml(job.perusahaan || '-')}</span>
    <span class="text-muted">·</span>
    <span class="font-mono">${escapeHtml(job.daerah || '-')}</span>
  `;

  // Match reason
  if (job.match_reason) {
    $('detailReasonSection').classList.remove('hidden');
    $('detailMatchReason').textContent = job.match_reason;
  } else {
    $('detailReasonSection').classList.add('hidden');
  }

  // Requirements
  if (job.syarat_singkat) {
    $('detailReqSection').classList.remove('hidden');
    $('detailRequirements').textContent = job.syarat_singkat;
  } else {
    $('detailReqSection').classList.add('hidden');
  }

  // Meta
  $('detailSource').textContent = job.sumber || '-';
  $('detailDate').textContent = job.tanggal_posting ? formatDate(job.tanggal_posting) : '-';
  $('detailLocation').textContent = `${job.daerah || '-'} ${job.alamat ? `· ${job.alamat}` : ''}`.trim();
  $('detailTargetUser').textContent = job.target_user || 'Umum';

  // Contact section
  if (job.email_hrd) {
    $('detailContactSection').classList.remove('hidden');
    $('detailEmail').textContent = job.email_hrd;
    $('btnMailto').href = buildMailto(job);
    $('btnOpenPost').href = job.post_url || '#';
    $('btnOpenPost').classList.toggle('hidden', !job.post_url);
    $('btnOpenPost').setAttribute('aria-disabled', !job.post_url);
  } else {
    $('detailContactSection').classList.add('hidden');
  }

  // Status buttons
  $$('#detailContent .status-btn').forEach(btn => {
    btn.classList.toggle('btn-primary', btn.dataset.status === status);
    btn.classList.toggle('btn-secondary', btn.dataset.status !== status);
    btn.setAttribute('aria-pressed', btn.dataset.status === status);
  });

  // --- Populate Drawer (Mobile) ---
  const dScore = $('drawerScore');
  dScore.textContent = score > 0 ? `${score}%` : '—';
  dScore.className = 'detail-score';
  if (score >= 80) dScore.classList.add('high');
  else if (score >= 60) dScore.classList.add('mid');
  else dScore.classList.add('low');

  $('drawerStatusBadge').className = `badge ${
    status === 'Sudah Dilamar' ? 'badge-info' :
    status === 'Diabaikan' ? 'badge-slate' : 'badge-emerald'
  }`;
  $('drawerStatusBadge').textContent = status;
  $('drawerWorkMode').textContent = workMode;
  $('drawerExperience').textContent = exp || '—';
  $('drawerExperience').classList.toggle('hidden', !exp);

  $('drawerTitle').textContent = job.posisi || '-';
  $('drawerCompanyLocation').innerHTML = `
    <span class="text-accent font-medium">${escapeHtml(job.perusahaan || '-')}</span>
    <span class="text-muted">·</span>
    <span class="font-mono">${escapeHtml(job.daerah || '-')}</span>
  `;

  if (job.match_reason) {
    $('drawerReasonSection').classList.remove('hidden');
    $('drawerMatchReason').textContent = job.match_reason;
  } else {
    $('drawerReasonSection').classList.add('hidden');
  }

  if (job.syarat_singkat) {
    $('drawerReqSection').classList.remove('hidden');
    $('drawerRequirements').textContent = job.syarat_singkat;
  } else {
    $('drawerReqSection').classList.add('hidden');
  }

  $('drawerSource').textContent = job.sumber || '-';
  $('drawerDate').textContent = job.tanggal_posting ? formatDate(job.tanggal_posting) : '-';
  $('drawerLocation').textContent = `${job.daerah || '-'} ${job.alamat ? `· ${job.alamat}` : ''}`.trim();
  $('drawerTargetUser').textContent = job.target_user || 'Umum';

  if (job.email_hrd) {
    $('drawerContactSection').classList.remove('hidden');
    $('drawerEmail').textContent = job.email_hrd;
    $('drawerMailto').href = buildMailto(job);
    $('drawerOpenPost').href = job.post_url || '#';
    $('drawerOpenPost').classList.toggle('hidden', !job.post_url);
  } else {
    $('drawerContactSection').classList.add('hidden');
  }

  $$('#drawerContent .status-btn').forEach(btn => {
    btn.classList.toggle('btn-primary', btn.dataset.status === status);
    btn.classList.toggle('btn-secondary', btn.dataset.status !== status);
    btn.setAttribute('aria-pressed', btn.dataset.status === status);
  });
}

function formatDate(dateStr) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return dateStr; }
}

function buildMailto(job) {
  const subject = encodeURIComponent(`Lamaran: ${job.posisi} - ${job.perusahaan} (via Career Radar)`);
  const body = encodeURIComponent(
    `Halo Tim Rekrutmen ${job.perusahaan},\n\n` +
    `Saya berminat melamar posisi ${job.posisi} yang dibuka di ${job.sumber}.\n\n` +
    `Detail lowongan:\n` +
    `- Posisi: ${job.posisi}\n` +
    `- Perusahaan: ${job.perusahaan}\n` +
    `- Lokasi: ${job.daerah}\n` +
    `- Mode Kerja: ${job.work_mode}\n` +
    `- Sumber: ${job.sumber}\n` +
    `${job.post_url ? `- Link: ${job.post_url}\n` : ''}` +
    `\nTerima kasih.\n---\nDikirim via Career Radar`
  );
  return `mailto:${job.email_hrd}?subject=${subject}&body=${body}`;
}

// ============================================================
// RENDER: USER FILTER DROPDOWN
// ============================================================
function populateUserFilter() {
  const select = $('filterUser');
  const current = select.value;
  const names = [...new Set(state.users.map(u => u.nama).filter(Boolean))];
  select.innerHTML = '<option value="">Semua Profil</option>' +
    names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  select.value = current;
}

// ============================================================
// RENDER: USERS LIST (Modal)
// ============================================================
function renderUsersList() {
  const list = $('usersList');
  if (!state.users.length) {
    list.innerHTML = '<p class="text-xs text-muted text-center py-4">Belum ada profil user.</p>';
    return;
  }
  list.innerHTML = state.users.map(u => `
    <div class="panel p-3 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="font-medium text-sm truncate">${escapeHtml(u.nama)} <span class="text-muted font-normal">(${escapeHtml(u.kategori)})</span></p>
        <p class="text-xs text-muted">Area: ${escapeHtml(u.area_filter || 'Jabodetabek')} · Mode: ${escapeHtml(u.work_mode_filter || 'Semua')} · Min Skor: ${escapeHtml(u.min_match_score || 60)}%</p>
      </div>
      <button onclick="toggleUser('${escapeHtml(u.user_id)}')" class="btn ${u.aktif ? 'btn-primary' : 'btn-secondary'} btn-sm whitespace-nowrap">
        ${u.aktif ? 'Aktif' : 'Nonaktif'}
      </button>
    </div>
  `).join('');
}

// ============================================================
// RENDER: SOURCES LIST (Modal)
// ============================================================
function renderSourcesList() {
  const list = $('sourcesList');
  if (!state.sources.length) {
    list.innerHTML = '<p class="text-xs text-muted text-center py-4">Belum ada sumber channel.</p>';
    return;
  }
  list.innerHTML = state.sources.map(s => `
    <div class="panel p-3 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="font-medium text-sm truncate">${escapeHtml(s.label || s.target)}</p>
        <p class="text-xs text-muted">${escapeHtml(s.tipe === 'telegram_web' ? 'Telegram Channel' : 'RSS Feed')} · ${escapeHtml(s.target)}</p>
      </div>
      <span class="badge ${s.aktif ? 'badge-emerald' : 'badge-slate'}">${s.aktif ? 'Aktif' : 'Nonaktif'}</span>
    </div>
  `).join('');
}

// ============================================================
// RENDER: ROLE PRESETS (Modal)
// ============================================================
function renderPresets() {
  const container = $('presetButtons');
  container.innerHTML = ROLE_PRESETS.map((p, idx) => `
    <button type="button" onclick="applyPreset(${idx})" class="btn btn-secondary btn-sm">
      ${escapeHtml(p.label)}
    </button>
  `).join('');
}

// ============================================================
// EVENT HANDLERS: FILTERS
// ============================================================
$('filterSearch')?.addEventListener('input', (e) => {
  state.filters.search = e.target.value;
  renderJobList();
});

$('filterUser')?.addEventListener('change', (e) => {
  state.filters.user = e.target.value;
  renderJobList();
});

$('filterWorkMode')?.addEventListener('change', (e) => {
  state.filters.workMode = e.target.value;
  renderJobList();
});

$('filterMinScore')?.addEventListener('change', (e) => {
  state.filters.minScore = e.target.value;
  renderJobList();
});

$('sortBy')?.addEventListener('change', (e) => {
  state.filters.sortBy = e.target.value;
  renderJobList();
});

// ============================================================
// EVENT HANDLERS: SYNC BUTTON
// ============================================================
$('btnSync')?.addEventListener('click', fetchData);

// ============================================================
// EVENT HANDLERS: MODAL OPEN BUTTONS
// ============================================================
$('btnOpenUsers')?.addEventListener('click', () => openModal('modalUsers'));
$('btnOpenSources')?.addEventListener('click', () => openModal('modalSources'));
$('btnOpenConfig')?.addEventListener('click', () => {
  const cfg = getConfig();
  $('cfgUrl').value = cfg.url;
  $('cfgToken').value = cfg.token;
  openModal('modalConfig');
});

// ============================================================
// EVENT HANDLERS: CONFIG MODAL
// ============================================================
$('btnSaveConfig')?.addEventListener('click', () => {
  const url = $('cfgUrl').value.trim();
  const token = $('cfgToken').value.trim();
  if (!url || !token) {
    showToast('URL dan Token wajib diisi', 'error');
    return;
  }
  localStorage.setItem(STORAGE_KEYS.URL, url);
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  closeModal('modalConfig');
  fetchData();
});

// Toggle token visibility
$('toggleToken')?.addEventListener('click', () => {
  const input = $('cfgToken');
  const icon = $('toggleToken').querySelector('svg');
  if (input.type === 'password') {
    input.type = 'text';
    icon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    input.type = 'password';
    icon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
});

// ============================================================
// EVENT HANDLERS: USER FORM
// ============================================================
$('formAddUser')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Menyimpan...';

  try {
    await postAction('add_user', {
      nama: $('uNama').value.trim(),
      telegram_chat_id: $('uChatId').value.trim(),
      kategori: $('uKategori').value.trim(),
      keywords: $('uKeywords').value.trim(),
      must_keywords: $('uMustKeywords').value.trim(),
      negative_keywords: $('uNegKeywords').value.trim(),
      area_filter: $('uArea').value.trim() || 'Jabodetabek',
      work_mode_filter: $('uWorkMode').value,
      min_match_score: Number($('uMinScore').value || 60)
    });

    form.reset();
    $('uArea').value = 'Jabodetabek';
    $('uMinScore').value = 60;
    await fetchData();
    showToast('Profil user berhasil disimpan', 'success');
  } catch (err) {
    showToast(`Gagal menyimpan: ${err.message}`, 'error', 5000);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
});

// ============================================================
// EVENT HANDLERS: SOURCE FORM
// ============================================================
$('formAddSource')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Menyimpan...';

  try {
    await postAction('add_source', {
      tipe: $('sTipe').value,
      target: $('sTarget').value.trim(),
      label: $('sLabel').value.trim()
    });

    form.reset();
    await fetchData();
    showToast('Sumber channel berhasil disimpan', 'success');
  } catch (err) {
    showToast(`Gagal menyimpan: ${err.message}`, 'error', 5000);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
});

// ============================================================
// GLOBAL FUNCTIONS (for inline onclick handlers)
// ============================================================
window.applyPreset = function(idx) {
  const p = ROLE_PRESETS[idx];
  if (!p) return;
  $('uKategori').value = p.kategori;
  $('uKeywords').value = p.keywords;
  $('uMustKeywords').value = p.must_keywords;
  $('uNegKeywords').value = p.negative_keywords;
  $('uArea').value = p.area_filter;
  $('uWorkMode').value = p.work_mode_filter;
  $('uMinScore').value = p.min_match_score;
  showToast(`Preset "${p.label}" diterapkan`, 'info');
};

window.copyText = async function(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Disalin ke clipboard', 'success');
  } catch {
    showToast('Gagal menyalin', 'error');
  }
};

window.updateJobStatus = async function(jobId, status) {
  try {
    setSyncStatus('Menyimpan status...');
    await postAction('update_job_status', { job_id: jobId, status });
    await fetchData();
    showToast(`Status diubah ke "${status}"`, 'success');
  } catch (err) {
    showToast(`Gagal: ${err.message}`, 'error', 5000);
  }
};

window.toggleUser = async function(userId) {
  try {
    setSyncStatus('Mengubah status user...');
    await postAction('toggle_user', { user_id: userId });
    await fetchData();
    showToast('Status user diperbarui', 'success');
  } catch (err) {
    showToast(`Gagal: ${err.message}`, 'error', 5000);
  }
};

// ============================================================
// DETAIL PANEL ACTIONS (Event Delegation)
// ============================================================
// Status buttons in detail panel (desktop + drawer)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.status-btn');
  if (btn && state.selectedJobId) {
    const newStatus = btn.dataset.status;
    if (newStatus) window.updateJobStatus(state.selectedJobId, newStatus);
  }

  // Copy email
  if (e.target.closest('#btnCopyEmail') || e.target.closest('#drawerCopyEmail')) {
    const job = state.jobs.find(j => j.job_id === state.selectedJobId);
    if (job?.email_hrd) window.copyText(job.email_hrd);
  }

  // Copy subject
  if (e.target.closest('#btnCopySubject') || e.target.closest('#drawerCopySubject')) {
    const job = state.jobs.find(j => j.job_id === state.selectedJobId);
    if (job) {
      const subject = `Lamaran: ${job.posisi} - ${job.perusahaan} (via Career Radar)`;
      window.copyText(subject);
    }
  }
});

// ============================================================
// INITIALIZATION
// ============================================================
function init() {
  renderPresets();
  fetchData();
}

// Start when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}