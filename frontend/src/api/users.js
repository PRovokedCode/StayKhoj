import { mockGetMe, mockUpdateMe } from '../mock/handlers/users.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

/**
 * Fetches the authenticated user's profile.
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function getMe() {
  if (USE_MOCK) {
    return mockGetMe();
  }
  return apiClient.get('/api/users/me');
}

/**
 * Updates the authenticated user's editable profile fields (name, phone).
 * @param {{ name?: string, phone?: string }} payload
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function updateMe(payload) {
  if (USE_MOCK) {
    return mockUpdateMe(payload);
  }
  return apiClient.patch('/api/users/me', payload);
}
