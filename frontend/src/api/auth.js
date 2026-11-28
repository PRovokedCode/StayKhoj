import { mockLogin, mockRegister } from '../mock/handlers/auth.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

/**
 * Registers a seeker or owner account.
 * @param {{ name: string, email: string, phone: string, password: string, role: 'seeker'|'owner' }} payload
 * @returns {Promise<{ data: { user: object }, meta: null }>}
 */
export async function register(payload) {
  if (USE_MOCK) {
    return mockRegister(payload);
  }
  return apiClient.post('/api/auth/register', payload);
}

/**
 * Logs in a user with email and password.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ data: { token: string, user: object }, meta: null }>}
 */
export async function login(credentials) {
  if (USE_MOCK) {
    return mockLogin(credentials);
  }
  return apiClient.post('/api/auth/login', credentials);
}
