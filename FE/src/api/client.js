const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getAuthToken() {
  return localStorage.getItem('dataforge_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('dataforge_token', token);
  } else {
    localStorage.removeItem('dataforge_token');
  }
  window.dispatchEvent(new Event('dataforge:session'));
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
      (isJson && (data.message || data.error?.message || (typeof data.error === 'string' ? data.error : null))) ||
      (typeof data === 'string' && data.trim()) ||
      `Request failed (${response.status})`;
    const credentialFailure = endpoint === '/auth/login' || endpoint === '/auth/register'
      || (endpoint === '/auth/password' && message === 'Current password is incorrect');
    if (response.status === 401 && !credentialFailure && token && token === getAuthToken()) {
      setAuthToken(null);
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getHealth() {
  return apiRequest('/health');
}

export { API_BASE };
