import {
  mockGetReceivedInquiries,
  mockGetSentInquiries,
  mockSendInquiry,
  mockUpdateInquiryStatus,
} from '../mock/handlers/inquiries.js';
import { apiClient } from './client.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

/**
 * Sends an inquiry for an active listing (seeker).
 * @param {{ listingId: string, message: string }} payload
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function sendInquiry(payload) {
  if (USE_MOCK) {
    return mockSendInquiry(payload);
  }
  return apiClient.post('/api/inquiries', payload);
}

/**
 * Lists inquiries sent by the authenticated seeker.
 * @param {{ page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getSentInquiries(params = {}) {
  if (USE_MOCK) {
    return mockGetSentInquiries(params);
  }
  return apiClient.get('/api/inquiries/sent', { params });
}

/**
 * Lists inquiries received for the authenticated owner's listings.
 * @param {{ status?: 'new'|'contacted'|'closed', page?: number, limit?: number }} [params]
 * @returns {Promise<{ data: object[], meta: object }>}
 */
export async function getReceivedInquiries(params = {}) {
  if (USE_MOCK) {
    return mockGetReceivedInquiries(params);
  }
  return apiClient.get('/api/inquiries/received', { params });
}

/**
 * Updates an inquiry's status (owner of the listing).
 * @param {string} id
 * @param {'new'|'contacted'|'closed'} status
 * @returns {Promise<{ data: object, meta: null }>}
 */
export async function updateInquiryStatus(id, status) {
  if (USE_MOCK) {
    return mockUpdateInquiryStatus(id, status);
  }
  return apiClient.patch(`/api/inquiries/${id}/status`, { status });
}
