import {
  mockCreateListing,
  mockDeleteListing,
  mockGetListingById,
  mockGetMyListings,
  mockSearchListings,
  mockSearchNearListings,
  mockUpdateListing,
} from '../mock/handlers/listings.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

function buildSearchParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    if (key === 'amenities' && Array.isArray(value)) {
      if (value.length > 0) {
        cleaned.amenities = value.join(',');
      }
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}

/**
 * Non-geographic search of active listings.
 * @param {object} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function searchListings(params = {}) {
  if (USE_MOCK) {
    return mockSearchListings(params);
  }
  return apiClient.get('/api/listings', { params: buildSearchParams(params) });
}

/**
 * Geographic proximity search of active listings.
 * @param {{ lat: number, lng: number, radius?: number, [key: string]: any }} params
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function searchNearListings(params) {
  if (USE_MOCK) {
    return mockSearchNearListings(params);
  }
  return apiClient.get('/api/listings/near', {
    params: buildSearchParams(params),
  });
}

/**
 * Fetches full details for a single listing.
 * @param {string} id
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function getListingById(id) {
  if (USE_MOCK) {
    return mockGetListingById(id);
  }
  return apiClient.get(`/api/listings/${id}`);
}

/**
 * Lists all listings belonging to the authenticated owner.
 * @param {{ status?: 'pending'|'active'|'rejected', page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getMyListings(params = {}) {
  if (USE_MOCK) {
    return mockGetMyListings(params);
  }
  return apiClient.get('/api/listings/mine', {
    params: buildSearchParams(params),
  });
}

/**
 * Creates a new listing (multipart/form-data).
 * @param {FormData} formData
 * @param {(event: import('axios').AxiosProgressEvent) => void} [onUploadProgress]
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function createListing(formData, onUploadProgress) {
  if (USE_MOCK) {
    return mockCreateListing(formData, onUploadProgress);
  }
  return apiClient.post('/api/listings', formData, { onUploadProgress });
}

/**
 * Updates an owned listing (multipart/form-data).
 * @param {string} id
 * @param {FormData} formData
 * @param {(event: import('axios').AxiosProgressEvent) => void} [onUploadProgress]
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function updateListing(id, formData, onUploadProgress) {
  if (USE_MOCK) {
    return mockUpdateListing(id, formData, onUploadProgress);
  }
  return apiClient.put(`/api/listings/${id}`, formData, { onUploadProgress });
}

/**
 * Deletes an owned listing.
 * @param {string} id
 * @returns {Promise<{ data: { deleted: boolean }, meta: null }>}
 */
export async function deleteListing(id) {
  if (USE_MOCK) {
    return mockDeleteListing(id);
  }
  return apiClient.delete(`/api/listings/${id}`);
}
