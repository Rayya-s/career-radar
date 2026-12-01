const TABS = {
  JOBS: 'jobs_info',
  USERS: 'users_config',
  SOURCES: 'sources_config'
};

function getApiToken_() {
  return PropertiesService.getScriptProperties().getProperty('API_TOKEN') || '';
}

function isAuthorized_(token) {
  const secret = getApiToken_();
  return secret !== '' && token === secret;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sheetToObjects_(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  const headers = data[0].map(h => String(h).trim());
  const rows = [];

  for (let i = 1; i < data.length; i++) {
    const rowObj = {};
    let hasValue = false;
    for (let j = 0; j < headers.length; j++) {
      if (!headers[j]) continue;
      const val = data[i][j];
      if (val !== '' && val !== null) hasValue = true;
      rowObj[headers[j]] = val instanceof Date ? val.toISOString() : val;
    }
    if (hasValue) rows.push(rowObj);
  }
  return rows;
}

function doGet(e) {
  const token = (e && e.parameter && e.parameter.token) ? e.parameter.token : '';
  if (!isAuthorized_(token)) {
    return jsonResponse_({ status: 'error', message: 'Unauthorized token' });
  }

  return jsonResponse_({
    status: 'ok',
    timestamp: new Date().toISOString(),
    data: {
      jobs: sheetToObjects_(TABS.JOBS).reverse(),
      users: sheetToObjects_(TABS.USERS),
      sources: sheetToObjects_(TABS.SOURCES)
    }
  });
}

function doPost(e) {
  try {
    const rawBody = e && e.postData ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);

    if (!isAuthorized_(body.token)) {
      return jsonResponse_({ status: 'error', message: 'Unauthorized token' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = body.action;
    const payload = body.payload || {};

    if (action === 'append_job') {
      const sheet = ss.getSheetByName(TABS.JOBS);
      const jobId = 'JOB-' + Utilities.getUuid().slice(0, 8).toUpperCase();
      sheet.appendRow([
        jobId,
        new Date().toISOString(),
        payload.target_user || 'Umum',
        payload.kategori || 'General',
        payload.perusahaan || '-',
        payload.posisi || '-',
        payload.daerah || 'Jabodetabek',
        payload.alamat || '',
        payload.syarat_singkat || '',
        payload.email_hrd || '',
        payload.format_subjek || '',
        payload.red_flag_status || 'SAFE',
        payload.red_flag_reason || '',
        payload.sumber || '',
        'Baru',
        '',
        Number(payload.match_score || 0),
        payload.match_reason || '',
        payload.work_mode || 'WFO',
        payload.experience_level || '',
        payload.apply_channel || '',
        payload.post_url || ''
      ]);
      return jsonResponse_({ status: 'ok', job_id: jobId });
    }

    if (action === 'update_job_status') {
      const sheet = ss.getSheetByName(TABS.JOBS);
      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const idCol = headers.indexOf('job_id');
      const statusCol = headers.indexOf('status');
      const appliedCol = headers.indexOf('applied_at');

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idCol]) === String(payload.job_id)) {
          sheet.getRange(i + 1, statusCol + 1).setValue(payload.status);
          if (payload.status === 'Sudah Dilamar' && appliedCol !== -1) {
            sheet.getRange(i + 1, appliedCol + 1).setValue(new Date().toISOString());
          }
          return jsonResponse_({ status: 'ok', message: 'Status diperbarui' });
        }
      }
      return jsonResponse_({ status: 'error', message: 'Job ID tidak ditemukan' });
    }

    if (action === 'add_user') {
      const sheet = ss.getSheetByName(TABS.USERS);
      const userId = 'USR-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      sheet.appendRow([
        userId,
        payload.nama || '',
        payload.telegram_chat_id || '',
        payload.kategori || '',
        payload.keywords || '',
        payload.negative_keywords || '',
        payload.area_filter || 'Jabodetabek',
        true,
        payload.must_keywords || '',
        payload.work_mode_filter || 'Semua',
        Number(payload.min_match_score || 60)
      ]);
      return jsonResponse_({ status: 'ok', user_id: userId });
    }

    if (action === 'toggle_user') {
      const sheet = ss.getSheetByName(TABS.USERS);
      const data = sheet.getDataRange().getValues();
      const headers = data[0];
      const idCol = headers.indexOf('user_id');
      const activeCol = headers.indexOf('aktif');

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idCol]) === String(payload.user_id)) {
          const current = Boolean(data[i][activeCol]);
          sheet.getRange(i + 1, activeCol + 1).setValue(!current);
          return jsonResponse_({ status: 'ok', aktif: !current });
        }
      }
      return jsonResponse_({ status: 'error', message: 'User tidak ditemukan' });
    }

    if (action === 'add_source') {
      const sheet = ss.getSheetByName(TABS.SOURCES);
      const sourceId = 'SRC-' + Utilities.getUuid().slice(0, 6).toUpperCase();
      sheet.appendRow([
        sourceId,
        payload.tipe || 'telegram_web',
        payload.target || '',
        payload.label || payload.target || '',
        true
      ]);
      return jsonResponse_({ status: 'ok', source_id: sourceId });
    }

    return jsonResponse_({ status: 'error', message: 'Action tidak dikenal' });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: err.toString() });
  }
}