import {
  mockGetAdminListings,
  mockGetOverview,
  mockGetPendingListings,
  mockGetUsers,
  mockReviewListing,
  mockUpdateUserStatus,
} from '../mock/handlers/admin.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

/**
 * Fetches pending listings for admin moderation (oldest first).
 * @param {{ page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getPendingListings(params = {}) {
  if (USE_MOCK) {
    return mockGetPendingListings(params);
  }
  return apiClient.get('/api/admin/listings/pending', { params });
}

/**
 * Fetches admin listing list filtered by status.
 * @param {{ status?: 'pending'|'active'|'rejected', page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getAdminListings(params = {}) {
  if (USE_MOCK) {
    return mockGetAdminListings(params);
  }
  return apiClient.get('/api/admin/listings', { params });
}

/**
 * Approves or rejects a listing.
 * @param {string} id
 * @param {{ decision: 'approve'|'reject', reason?: string }} payload
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function reviewListing(id, payload) {
  if (USE_MOCK) {
    return mockReviewListing(id, payload);
  }
  return apiClient.patch(`/api/admin/listings/${id}/review`, payload);
}

/**
 * Lists users for admin management.
 * @param {{ role?: 'seeker'|'owner'|'admin', isActive?: boolean, page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getUsers(params = {}) {
  if (USE_MOCK) {
    return mockGetUsers(params);
  }
  return apiClient.get('/api/admin/users', { params });
}

/**
 * Activates or deactivates a user account.
 * @param {string} id
 * @param {boolean} isActive
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function updateUserStatus(id, isActive) {
  if (USE_MOCK) {
    return mockUpdateUserStatus(id, isActive);
  }
  return apiClient.patch(`/api/admin/users/${id}/status`, { isActive });
}

/**
 * Fetches the six admin overview counts.
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function getOverview() {
  if (USE_MOCK) {
    return mockGetOverview();
  }
  return apiClient.get('/api/admin/overview');
}
