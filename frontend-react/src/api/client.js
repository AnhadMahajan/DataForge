const API_BASE =
  import.meta.env.VITE_API_URL || 'https://data-forge-mocha.vercel.app/api';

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

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error || `Request failed (${response.status})`);
  }
  return data;
}

export async function getHealth() {
  return apiRequest('/health');
}

export { API_BASE };
