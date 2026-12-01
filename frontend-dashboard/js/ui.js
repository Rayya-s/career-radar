import { JABODETABEK_AREAS } from './config.js';
import {
  escapeHTML,
  analyzeSafetyBadge,
  buildMailtoHref,
  buildMapsHref,
  buildCompanyCheckHref,
  isFollowUpDue
} from './utils.js';

export function showToast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-xl ${
    isError ? 'bg-rose-950 border-rose-700 text-rose-200' : 'bg-slate-800 border-slate-700 text-emerald-300'
  }`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3200);
}

export function populateAreaDropdown() {
  const select = document.getElementById('filter-area');
  JABODETABEK_AREAS.forEach(area => {
    const opt = document.createElement('option');
    opt.value = area.toLowerCase();
    opt.textContent = area;
    select.appendChild(opt);
  });
}

export function renderStats(allJobs) {
  const total = allJobs.length;
  const baru = allJobs.filter(j => j.status === 'Baru').length;
  const applied = allJobs.filter(j => j.status === 'Sudah Dilamar').length;
  const interview = allJobs.filter(j => j.status === 'Interview').length;

  const cards = [
    { label: 'Total Loker Terdeteksi', val: total, color: 'text-slate-100' },
    { label: 'Belum Dieksekusi (Baru)', val: baru, color: 'text-indigo-400' },
    { label: 'Sudah Dilamar', val: applied, color: 'text-emerald-400' },
    { label: 'Tahap Interview', val: interview, color: 'text-amber-400' }
  ];

  document.getElementById('stats-bar').innerHTML = cards.map(c => `
    <div class="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
      <p class="text-xs text-slate-400">${c.label}</p>
      <p class="text-2xl font-bold mt-1 ${c.color}">${c.val}</p>
    </div>
  `).join('');
}

export function renderUserPills(users, activeUser) {
  const container = document.getElementById('user-pills');
  const names = ['ALL', ...new Set(users.filter(u => u.aktif).map(u => u.nama))];

  container.innerHTML = names.map(name => {
    const isActive = activeUser === name;
    return `
      <button data-select-user="${escapeHTML(name)}"
        class="px-3 py-1 rounded-full text-xs font-medium transition ${
          isActive
            ? 'bg-indigo-600 text-white'
            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
        }">
        ${name === 'ALL' ? 'Semua User' : escapeHTML(name)}
      </button>
    `;
  }).join('');
}

export function renderJobs(jobs) {
  const grid = document.getElementById('jobs-grid');
  const dueCount = jobs.filter(isFollowUpDue).length;
  const alertEl = document.getElementById('followup-alert');

  if (dueCount > 0) {
    alertEl.textContent = `⏰ ${dueCount} lamaran melewati 4 hari — waktunya follow-up HRD`;
    alertEl.classList.remove('hidden');
  } else {
    alertEl.classList.add('hidden');
  }

  if (jobs.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-400">
        Belum ada loker yang cocok dengan filter saat ini.
      </div>`;
    return;
  }

  // Urutkan agar kartu yang waktunya follow-up muncul paling atas
  const sorted = [...jobs].sort((a, b) => Number(isFollowUpDue(b)) - Number(isFollowUpDue(a)));

  grid.innerHTML = sorted.map(job => {
    const badge = analyzeSafetyBadge(job);
    const mailtoHref = buildMailtoHref(job);
    const followUp = isFollowUpDue(job);
    const contact = escapeHTML(job.email_hrd || '-');

    return `
      <article class="job-card bg-slate-900 border ${followUp ? 'border-amber-600/70' : 'border-slate-800'} rounded-2xl p-4 flex flex-col justify-between gap-4">
        <div class="space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-wrap gap-1.5">
              <span class="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-indigo-950 text-indigo-300 border border-indigo-800/60">
                ${escapeHTML(job.target_user || 'Umum')} • ${escapeHTML(job.kategori || 'Role')}
              </span>
              <span class="px-2 py-0.5 text-[11px] rounded-md border ${badge.classes}">
                ${badge.label}
              </span>
            </div>
            ${followUp ? '<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/20 text-amber-300">⏰ Follow-Up</span>' : ''}
          </div>

          <div>
            <h3 class="font-bold text-base text-white leading-snug">${escapeHTML(job.posisi)}</h3>
            <p class="text-xs font-medium text-slate-300 mt-0.5">${escapeHTML(job.perusahaan)}</p>
          </div>

          <p class="text-xs text-slate-400">
            📍 <span class="text-slate-200">${escapeHTML(job.daerah)}</span> — ${escapeHTML(job.alamat || 'Alamat tidak dirinci')}
          </p>

          <p class="text-xs text-slate-300 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80 leading-relaxed">
            ${escapeHTML(job.syarat_singkat)}
          </p>

          ${job.red_flag_reason ? `<p class="text-[11px] text-rose-300">⚠️ ${escapeHTML(job.red_flag_reason)}</p>` : ''}

          <div class="text-xs text-slate-400 space-y-1 pt-1">
            <div class="flex items-center justify-between gap-2 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">
              <span class="truncate text-slate-200 font-mono text-[11px]">${contact}</span>
              <button data-copy-text="${contact}" class="text-[11px] text-indigo-400 hover:text-indigo-300 shrink-0 font-medium">
                Copy
              </button>
            </div>
            ${job.format_subjek ? `<p class="text-[11px] text-slate-400">Subjek: <span class="text-slate-200 font-mono">${escapeHTML(job.format_subjek)}</span></p>` : ''}
          </div>
        </div>

        <div class="space-y-2 pt-2 border-t border-slate-800">
          <div class="flex flex-wrap gap-1.5">
            ${mailtoHref
              ? `<a href="${mailtoHref}" class="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white">✉️ Kirim Email</a>`
              : `<a href="${escapeHTML(job.email_hrd)}" target="_blank" rel="noopener" class="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white">🔗 Buka Link</a>`
            }
            <a href="${buildMapsHref(job)}" target="_blank" rel="noopener" title="Cek Rute Maps"
              class="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">
              Rute
            </a>
            <a href="${buildCompanyCheckHref(job)}" target="_blank" rel="noopener" title="Cek Profil Perusahaan"
              class="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">
              Cek PT
            </a>
          </div>

          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500">Via ${escapeHTML(job.sumber || '-')}</span>
            <select data-status-job="${escapeHTML(job.job_id)}"
              class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200">
              ${['Baru', 'Sudah Dilamar', 'Interview', 'Skip'].map(st =>
                `<option value="${st}" ${job.status === st ? 'selected' : ''}>${st}</option>`
              ).join('')}
            </select>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

export function renderUsersModalList(users) {
  const container = document.getElementById('users-list');
  if (!users.length) {
    container.innerHTML = '<p class="text-xs text-slate-500">Belum ada profil terdaftar.</p>';
    return;
  }

  container.innerHTML = users.map(u => `
    <div class="flex items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
      <div>
        <p class="text-xs font-bold text-white">${escapeHTML(u.nama)} <span class="text-indigo-400">(${escapeHTML(u.kategori)})</span></p>
        <p class="text-[11px] text-slate-400 mt-0.5">Keywords: ${escapeHTML(u.keywords)}</p>
        <p class="text-[11px] text-slate-500">Area: ${escapeHTML(u.area_filter)} • Chat ID: ${escapeHTML(u.telegram_chat_id || 'Default')}</p>
      </div>
      <button data-toggle-user="${escapeHTML(u.user_id)}"
        class="px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
          u.aktif ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60' : 'bg-slate-800 text-slate-400'
        }">
        ${u.aktif ? 'Aktif' : 'Nonaktif'}
      </button>
    </div>
  `).join('');
}

export function renderSourcesModalList(sources) {
  const container = document.getElementById('sources-list');
  container.innerHTML = sources.map(s => `
    <div class="flex items-center justify-between text-xs bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
      <span><strong class="text-indigo-400">[${escapeHTML(s.tipe)}]</strong> ${escapeHTML(s.target)}</span>
      <span class="text-[11px] text-slate-400">${escapeHTML(s.label)}</span>
    </div>
  `).join('');
}