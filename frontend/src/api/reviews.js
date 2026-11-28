import {
  mockCreateReview,
  mockDeleteReview,
  mockGetListingReviews,
  mockUpdateReview,
} from '../mock/handlers/reviews.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

/**
 * Fetches paginated reviews for a listing.
 * @param {string} listingId
 * @param {{ page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getListingReviews(listingId, params = {}) {
  if (USE_MOCK) {
    return mockGetListingReviews(listingId, params);
  }
  return apiClient.get(`/api/listings/${listingId}/reviews`, { params });
}

/**
 * Submits a review for an active listing (seeker, one per listing).
 * @param {{ listingId: string, rating: number, comment: string }} payload
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function createReview(payload) {
  if (USE_MOCK) {
    return mockCreateReview(payload);
  }
  return apiClient.post('/api/reviews', payload);
}

/**
 * Edits the authenticated seeker's own review.
 * @param {string} id
 * @param {{ rating?: number, comment?: string }} payload
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function updateReview(id, payload) {
  if (USE_MOCK) {
    return mockUpdateReview(id, payload);
  }
  return apiClient.patch(`/api/reviews/${id}`, payload);
}

/**
 * Deletes a review (own seeker or admin).
 * @param {string} id
 * @returns {Promise<{ data: { deleted: boolean }, meta: null }>}
 */
export async function deleteReview(id) {
  if (USE_MOCK) {
    return mockDeleteReview(id);
  }
  return apiClient.delete(`/api/reviews/${id}`);
}
