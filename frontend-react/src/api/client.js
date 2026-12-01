const isLocalDev =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (isLocalDev ? 'https://data-forge-mocha.vercel.app/api' : '/api');

export function getAuthToken() {
  return localStorage.getItem('dataforge_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('dataforge_token', token);
  } else {
    localStorage.removeItem('dataforge_token');
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson
    ? await response.json().catch(() => ({}))
    : await response.text().catch(() => '');

  if (!response.ok) {
    const message =
      (isJson && (data.message || data.error)) ||
      (typeof data === 'string' && data.trim()) ||
      `Request failed (${response.status})`;
    throw new Error(message);
  }

  return data;
}

export async function getHealth() {
  return apiRequest('/health');
}

export { API_BASE };
