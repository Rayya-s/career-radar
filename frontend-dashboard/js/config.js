const STORAGE_KEYS = {
  GAS_URL: 'career_radar_gas_url',
  API_TOKEN: 'career_radar_api_token'
};

export const JABODETABEK_AREAS = [
  'Jakarta Pusat',
  'Jakarta Selatan',
  'Jakarta Barat',
  'Jakarta Timur',
  'Jakarta Utara',
  'Bekasi',
  'Cikarang',
  'Depok',
  'Bogor',
  'Tangerang',
  'Tangerang Selatan',
  'Remote'
];

export const FOLLOW_UP_DAYS = 4;

export function getCredentials() {
  return {
    gasUrl: localStorage.getItem(STORAGE_KEYS.GAS_URL) || '',
    token: localStorage.getItem(STORAGE_KEYS.API_TOKEN) || ''
  };
}

export function saveCredentials(gasUrl, token) {
  localStorage.setItem(STORAGE_KEYS.GAS_URL, gasUrl.trim());
  localStorage.setItem(STORAGE_KEYS.API_TOKEN, token.trim());
}

export function clearCredentials() {
  localStorage.removeItem(STORAGE_KEYS.GAS_URL);
  localStorage.removeItem(STORAGE_KEYS.API_TOKEN);
}