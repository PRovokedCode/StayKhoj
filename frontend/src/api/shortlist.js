import {
  mockAddShortlist,
  mockGetShortlist,
  mockRemoveShortlist,
} from '../mock/handlers/shortlist.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

/**
 * Saves an active listing to the seeker's shortlist.
 * @param {string} listingId
 * @returns {Promise<{ data: { listingId: string }, meta: null }>}
 */
export async function addShortlist(listingId) {
  if (USE_MOCK) {
    return mockAddShortlist(listingId);
  }
  return apiClient.post(`/api/shortlist/${listingId}`);
}

/**
 * Fetches the authenticated seeker's shortlisted listings.
 * @param {{ page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getShortlist(params = {}) {
  if (USE_MOCK) {
    return mockGetShortlist(params);
  }
  return apiClient.get('/api/shortlist', { params });
}

/**
 * Removes a listing from the seeker's shortlist.
 * @param {string} listingId
 * @returns {Promise<{ data: { removed: boolean }, meta: null }>}
 */
export async function removeShortlist(listingId) {
  if (USE_MOCK) {
    return mockRemoveShortlist(listingId);
  }
  return apiClient.delete(`/api/shortlist/${listingId}`);
}
