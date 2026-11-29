// MOCK
import { ApiError, getAuthToken, notifyUnauthorized } from '../api/client.js';
import { PAGINATION } from '../constants/config.js';
import { ERROR_CODES, LISTING_STATUSES, ROLES } from '../constants/enums.js';
import { getDb } from './db.js';

function getEnvVar(name) {
  try {
    if (import.meta.env) {
      return import.meta.env[name];
    }
    if (typeof process !== 'undefined' && process.env) {
      return process.env[name];
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function getDelayMs() {
  const override = getEnvVar('VITE_MOCK_DELAY_MS');
  if (override !== undefined && override !== '') {
    const parsed = Number(override);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return 300 + Math.floor(Math.random() * 301);
}

function getErrorRate() {
  const raw = getEnvVar('VITE_MOCK_ERROR_RATE');
  if (!raw || raw === 'false' || raw === '0') {
    return 0;
  }
  if (raw === 'true') {
    return 0.2;
  }
  const rate = Number(raw);
  return Number.isFinite(rate) && rate > 0 ? Math.min(1, rate) : 0;
}

export async function simulateNetwork() {
  const delay = getDelayMs();
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  const errorRate = getErrorRate();
  if (errorRate > 0 && Math.random() < errorRate) {
    throw new ApiError({
      code: ERROR_CODES.SERVER_ERROR,
      message: 'Simulated server error (VITE_MOCK_ERROR_RATE).',
      fields: null,
      status: 500,
    });
  }
}

export function validationError(message, fields = null) {
  return new ApiError({
    code: ERROR_CODES.VALIDATION_ERROR,
    message,
    fields,
    status: 400,
  });
}

function encodeBase64(str) {
  if (typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return btoa(binary);
  }
  return Buffer.from(str, 'utf8').toString('base64');
}

function decodeBase64(b64) {
  if (typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function issueMockToken(user) {
  const payload = {
    sub: user._id,
    role: user.role,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  return `mock.${encodeBase64(JSON.stringify(payload))}.sig`;
}

export function decodeMockToken(token) {
  if (typeof token !== 'string' || !token.startsWith('mock.')) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const payload = JSON.parse(decodeBase64(parts[1]));
    if (
      !payload?.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function tryGetCaller() {
  const token = getAuthToken();
  const decoded = decodeMockToken(token);
  if (!decoded) {
    return null;
  }
  const db = getDb();
  const user = db.users.find((u) => u._id === decoded.sub);
  if (!user || !user.isActive) {
    return null;
  }
  return user;
}

export function requireAuth() {
  const token = getAuthToken();
  const decoded = decodeMockToken(token);
  if (!decoded) {
    const err = new ApiError({
      code: ERROR_CODES.UNAUTHENTICATED,
      message: 'Authentication required. Please log in again.',
      status: 401,
    });
    notifyUnauthorized(err);
    throw err;
  }

  const db = getDb();
  const user = db.users.find((u) => u._id === decoded.sub);
  if (!user) {
    const err = new ApiError({
      code: ERROR_CODES.UNAUTHENTICATED,
      message: 'Session is no longer valid.',
      status: 401,
    });
    notifyUnauthorized(err);
    throw err;
  }

  if (!user.isActive) {
    const err = new ApiError({
      code: ERROR_CODES.ACCOUNT_DEACTIVATED,
      message: 'Your account has been deactivated. Contact an administrator.',
      status: 403,
    });
    notifyUnauthorized(err);
    throw err;
  }

  return user;
}

export function requireRole(...allowedRoles) {
  const user = requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'You do not have permission to perform this action.',
      status: 403,
    });
  }
  return user;
}

export function toUserDto(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt,
  };
}

function getOwnerSummary(ownerId, includePhone = false) {
  const db = getDb();
  const owner = db.users.find((u) => u._id === ownerId);
  if (!owner) {
    return { _id: ownerId, name: 'Unknown Owner' };
  }
  const summary = { _id: owner._id, name: owner.name };
  if (includePhone && owner.phone) {
    summary.phone = owner.phone;
  }
  return summary;
}

export function toListingDto(listing, caller = null) {
  const canSeeRejection =
    caller && (caller._id === listing.owner || caller.role === ROLES.ADMIN);

  return {
    _id: listing._id,
    owner: getOwnerSummary(listing.owner, Boolean(caller)),
    title: listing.title,
    description: listing.description,
    rent: listing.rent,
    deposit: listing.deposit,
    sharingType: listing.sharingType,
    genderPreference: listing.genderPreference,
    food: listing.food,
    amenities: Array.isArray(listing.amenities) ? [...listing.amenities] : [],
    images: Array.isArray(listing.images) ? [...listing.images] : [],
    address: listing.address,
    location: listing.location,
    status: listing.status,
    rejectionReason:
      canSeeRejection && listing.status === LISTING_STATUSES.REJECTED
        ? (listing.rejectionReason ?? null)
        : null,
    avgRating: Number(listing.avgRating || 0),
    reviewCount: Number(listing.reviewCount || 0),
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };
}

export function toListingSummaryDto(listing, distanceKm) {
  const summary = {
    _id: listing._id,
    owner: getOwnerSummary(listing.owner, false),
    title: listing.title,
    rent: listing.rent,
    deposit: listing.deposit,
    sharingType: listing.sharingType,
    genderPreference: listing.genderPreference,
    food: listing.food,
    amenities: Array.isArray(listing.amenities) ? [...listing.amenities] : [],
    images: Array.isArray(listing.images) ? [...listing.images] : [],
    address: listing.address,
    location: listing.location,
    status: listing.status,
    avgRating: Number(listing.avgRating || 0),
    reviewCount: Number(listing.reviewCount || 0),
    createdAt: listing.createdAt,
  };

  if (typeof distanceKm === 'number' && Number.isFinite(distanceKm)) {
    summary.distanceKm = distanceKm;
  }

  return summary;
}

export function toReviewDto(review) {
  const db = getDb();
  const user = db.users.find((u) => u._id === review.user);
  return {
    _id: review._id,
    listing: review.listing,
    user: {
      _id: review.user,
      name: user ? user.name : 'Unknown User',
    },
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

export function toInquiryDto(inquiry, includeSeekerContact = false) {
  const db = getDb();
  const listing = db.listings.find((l) => l._id === inquiry.listing);
  const seeker = db.users.find((u) => u._id === inquiry.seeker);
  const owner = db.users.find((u) => u._id === inquiry.owner);

  return {
    _id: inquiry._id,
    listing: {
      _id: inquiry.listing,
      title: listing ? listing.title : 'Listing unavailable',
    },
    seeker: includeSeekerContact
      ? {
          _id: inquiry.seeker,
          name: seeker ? seeker.name : 'Unknown Seeker',
          email: seeker ? seeker.email : '',
          phone: seeker ? seeker.phone : '',
        }
      : {
          _id: inquiry.seeker,
          name: seeker ? seeker.name : 'Unknown Seeker',
        },
    owner: {
      _id: inquiry.owner,
      name: owner ? owner.name : 'Unknown Owner',
    },
    message: inquiry.message,
    status: inquiry.status,
    createdAt: inquiry.createdAt,
    updatedAt: inquiry.updatedAt,
  };
}

export function paginate(items, rawPage, rawLimit) {
  const parsedPage =
    rawPage === undefined || rawPage === ''
      ? PAGINATION.DEFAULT_PAGE
      : Number(rawPage);
  const parsedLimit =
    rawLimit === undefined || rawLimit === ''
      ? PAGINATION.DEFAULT_LIMIT
      : Number(rawLimit);

  const page =
    Number.isInteger(parsedPage) && parsedPage >= 1
      ? parsedPage
      : PAGINATION.DEFAULT_PAGE;
  const limit =
    Number.isInteger(parsedLimit) && parsedLimit >= 1
      ? Math.min(parsedLimit, PAGINATION.MAX_LIMIT)
      : PAGINATION.DEFAULT_LIMIT;

  const total = items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const start = (page - 1) * limit;

  return {
    data: items.slice(start, start + limit),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}
