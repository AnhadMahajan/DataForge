import { apiRequest, getAuthToken, setAuthToken } from '../../api/client';

/**
 * Authenticate a user with email and password, persisting the returned JWT token.
 */
export async function loginUser(email, password) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim(),
      password,
    }),
  });

  if (data?.token) {
    setAuthToken(data.token);
  }

  return data;
}

/**
 * Register a new DataForge account and persist the returned JWT token.
 */
export async function registerUser(payload) {
  const normalizedPayload = {
    ...payload,
    name: payload?.name?.trim(),
    email: payload?.email?.trim(),
  };

  const data = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(normalizedPayload),
  });

  if (data?.token) {
    setAuthToken(data.token);
  }

  return data;
}

/**
 * Fetch the currently authenticated user's profile using the stored JWT token.
 * Returns null if no token is present.
 */
export async function fetchCurrentUser() {
  const token = getAuthToken();
  if (!token) {
    return null;
  }

  const data = await apiRequest('/auth/me');
  if (!data?.user?._id) throw new Error('The server could not verify this session.');
  return data.user;
}

/**
 * Change password for the currently authenticated user.
 */
export async function changePassword(currentPassword, newPassword) {
  const token = getAuthToken();
  const data = await apiRequest('/auth/password', {
    method: 'PUT',
    body: JSON.stringify({
      currentPassword,
      newPassword,
    }),
  });
  if (data.token && token === getAuthToken()) setAuthToken(data.token);
  return data;
}

/**
 * Sign out the current user by clearing the stored JWT token.
 */
export function logoutUser() {
  setAuthToken(null);
}
