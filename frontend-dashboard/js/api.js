import { getCredentials } from './config.js';

export async function fetchAllData() {
  const { gasUrl, token } = getCredentials();
  if (!gasUrl || !token) throw new Error('Kredensial belum diatur');

  const url = `${gasUrl}?token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { method: 'GET' });
  const json = await res.json();

  if (json.status !== 'ok') {
    throw new Error(json.message || 'Gagal mengambil data');
  }
  return json.data;
}

async function postAction(action, payload) {
  const { gasUrl, token } = getCredentials();
  // Menggunakan text/plain agar Google Apps Script tidak terkena CORS preflight
  const res = await fetch(gasUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, action, payload })
  });
  const json = await res.json();
  if (json.status !== 'ok') {
    throw new Error(json.message || 'Operasi gagal');
  }
  return json;
}

export const api = {
  updateJobStatus: (job_id, status) => postAction('update_job_status', { job_id, status }),
  addUser: (userPayload) => postAction('add_user', userPayload),
  toggleUser: (user_id) => postAction('toggle_user', { user_id }),
  addSource: (sourcePayload) => postAction('add_source', sourcePayload)
};