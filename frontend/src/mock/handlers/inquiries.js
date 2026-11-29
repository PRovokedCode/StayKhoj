// MOCK
import { ApiError } from '../../api/client.js';
import { TEXT_LIMITS } from '../../constants/config.js';
import {
  ERROR_CODES,
  INQUIRY_STATUSES,
  LISTING_STATUSES,
  ROLES,
} from '../../constants/enums.js';
import { getDb, nextId, saveDb } from '../db.js';
import {
  paginate,
  requireRole,
  simulateNetwork,
  toInquiryDto,
  validationError,
} from '../helpers.js';

const INQUIRY_STATUS_VALUES = Object.values(INQUIRY_STATUSES);
const RATE_WINDOW_MS = 60 * 1000;
const MAX_INQUIRIES_PER_WINDOW = 5;
const inquiryTimestampsByUser = new Map();

export function resetInquiryRateLimit() {
  inquiryTimestampsByUser.clear();
}

export async function mockSendInquiry(payload = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

  const nowMs = Date.now();
  const recent = (inquiryTimestampsByUser.get(caller._id) || []).filter(
    (ts) => nowMs - ts < RATE_WINDOW_MS,
  );
  if (recent.length >= MAX_INQUIRIES_PER_WINDOW) {
    throw new ApiError({
      code: ERROR_CODES.RATE_LIMITED,
      message: 'Too many inquiries sent. Please try again in a minute.',
      status: 429,
    });
  }

  const listingId =
    typeof payload.listingId === 'string' ? payload.listingId.trim() : '';
  const message =
    typeof payload.message === 'string' ? payload.message.trim() : '';

  const fields = {};
  if (!listingId) {
    fields.listingId = 'Listing ID is required.';
  }
  if (
    message.length < TEXT_LIMITS.INQUIRY_MIN ||
    message.length > TEXT_LIMITS.INQUIRY_MAX
  ) {
    fields.message = `Message must be ${TEXT_LIMITS.INQUIRY_MIN}–${TEXT_LIMITS.INQUIRY_MAX} characters.`;
  }
  if (Object.keys(fields).length > 0) {
    throw validationError('Please fix the inquiry fields.', fields);
  }

  const db = getDb();
  const listing = db.listings.find((l) => l._id === listingId);
  if (!listing) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }
  if (listing.status !== LISTING_STATUSES.ACTIVE) {
    throw new ApiError({
      code: ERROR_CODES.LISTING_NOT_ACTIVE,
      message: 'Cannot send inquiry for an inactive listing.',
      status: 409,
    });
  }

  recent.push(nowMs);
  inquiryTimestampsByUser.set(caller._id, recent);

  const nowIso = new Date(nowMs).toISOString();
  const inquiry = {
    _id: nextId('inq'),
    listing: listing._id,
    seeker: caller._id,
    owner: listing.owner,
    message,
    status: INQUIRY_STATUSES.NEW,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.inquiries.push(inquiry);
  saveDb(db);

  return {
    data: toInquiryDto(inquiry, false),
    meta: null,
  };
}

export async function mockGetSentInquiries(params = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

  const db = getDb();
  const sent = db.inquiries
    .filter((inq) => inq.seeker === caller._id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((inq) => toInquiryDto(inq, false));

  return paginate(sent, params.page, params.limit);
}

export async function mockGetReceivedInquiries(params = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.OWNER);

  if (params.status && !INQUIRY_STATUS_VALUES.includes(params.status)) {
    throw validationError('Invalid inquiry status filter.', {
      status: 'Invalid status.',
    });
  }

  const db = getDb();
  const received = db.inquiries
    .filter((inq) => inq.owner === caller._id)
    .filter((inq) => !params.status || inq.status === params.status)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((inq) => toInquiryDto(inq, true));

  return paginate(received, params.page, params.limit);
}

export async function mockUpdateInquiryStatus(id, status) {
  await simulateNetwork();
  const caller = requireRole(ROLES.OWNER);

  if (!INQUIRY_STATUS_VALUES.includes(status)) {
    throw validationError('Invalid inquiry status.', {
      status: 'Status must be new, contacted, or closed.',
    });
  }

  const db = getDb();
  const inquiry = db.inquiries.find((inq) => inq._id === id);
  if (!inquiry) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Inquiry not found.',
      status: 404,
    });
  }
  if (inquiry.owner !== caller._id) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'You can only update inquiries for your own listings.',
      status: 403,
    });
  }

  inquiry.status = status;
  inquiry.updatedAt = new Date().toISOString();
  saveDb(db);

  return {
    data: toInquiryDto(inquiry, true),
    meta: null,
  };
}
