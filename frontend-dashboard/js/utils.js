import { FOLLOW_UP_DAYS } from './config.js';

const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.co.id', 'hotmail.com', 'outlook.com'];

export function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function analyzeSafetyBadge(job) {
  const flag = String(job.red_flag_status || '').toUpperCase();
  const email = String(job.email_hrd || '').toLowerCase();

  if (flag === 'RED_FLAG') {
    return {
      type: 'RED_FLAG',
      label: 'Red Flag Alert',
      classes: 'bg-rose-950 text-rose-300 border-rose-700/60'
    };
  }

  if (email.includes('@')) {
    const domain = email.split('@')[1] || '';
    if (FREE_EMAIL_DOMAINS.includes(domain)) {
      return {
        type: 'FREE_EMAIL',
        label: 'Email Gratis (Cek Ulang)',
        classes: 'bg-amber-950 text-amber-300 border-amber-700/60'
      };
    }
    return {
      type: 'CORP',
      label: 'Corporate Email',
      classes: 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
    };
  }

  return {
    type: 'LINK',
    label: 'Portal / Link Apply',
    classes: 'bg-sky-950 text-sky-300 border-sky-700/60'
  };
}

export function buildMailtoHref(job) {
  const contact = String(job.email_hrd || '').trim();
  if (!contact.includes('@')) return null;

  const userName = String(job.target_user || '').trim();
  let subject = String(job.format_subjek || `Lamaran - ${job.posisi} - ${userName}`);
  subject = subject.replace(/\[NAMA\]|\{NAMA\}|NAMA_LENGKAP/gi, userName);

  return `mailto:${encodeURIComponent(contact)}?subject=${encodeURIComponent(subject)}`;
}

export function buildMapsHref(job) {
  const query = `${job.perusahaan || ''} ${job.alamat || ''} ${job.daerah || ''}`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildCompanyCheckHref(job) {
  const query = `${job.perusahaan || ''} ${job.daerah || ''} review profil`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function isFollowUpDue(job) {
  if (job.status !== 'Sudah Dilamar' || !job.applied_at) return false;
  const appliedDate = new Date(job.applied_at);
  if (Number.isNaN(appliedDate.getTime())) return false;
  const diffDays = (Date.now() - appliedDate.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= FOLLOW_UP_DAYS;
}