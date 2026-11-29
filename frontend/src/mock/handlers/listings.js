// MOCK
import { ApiError } from '../../api/client.js';
import {
  DEFAULT_RADIUS_KM,
  IMAGE_LIMITS,
  MAX_RADIUS_KM,
  MIN_RADIUS_KM,
  TEXT_LIMITS,
} from '../../constants/config.js';
import {
  ERROR_CODES,
  FOOD_OPTIONS,
  GENDER_PREFERENCES,
  LISTING_STATUSES,
  ROLES,
  SHARING_TYPES,
  SORT_OPTIONS,
} from '../../constants/enums.js';
import { haversineKm } from '../../utils/distance.js';
import { isValidCoords, toGeoJson } from '../../utils/geo.js';
import { getDb, nextId, saveDb } from '../db.js';
import {
  paginate,
  requireRole,
  simulateNetwork,
  toListingDto,
  toListingSummaryDto,
  tryGetCaller,
  validationError,
} from '../helpers.js';

const SHARING_VALUES = Object.values(SHARING_TYPES);
const GENDER_VALUES = Object.values(GENDER_PREFERENCES);
const FOOD_VALUES = Object.values(FOOD_OPTIONS);
const LISTING_STATUS_VALUES = Object.values(LISTING_STATUSES);

function rejectRawOperators(params) {
  for (const [key, value] of Object.entries(params)) {
    if (
      key.includes('$') ||
      (typeof value === 'object' && value !== null && !Array.isArray(value))
    ) {
      throw validationError('Invalid query parameter format.');
    }
  }
}

function parseAmenitiesFilter(raw) {
  if (!raw) {
    return [];
  }
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(raw)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function applyListingFilters(listings, params) {
  const fields = {};

  const minRent =
    params.minRent !== undefined && params.minRent !== ''
      ? Number(params.minRent)
      : null;
  const maxRent =
    params.maxRent !== undefined && params.maxRent !== ''
      ? Number(params.maxRent)
      : null;

  if (minRent !== null && (!Number.isFinite(minRent) || minRent < 0)) {
    fields.minRent = 'Minimum rent must be a non-negative number.';
  }
  if (maxRent !== null && (!Number.isFinite(maxRent) || maxRent < 0)) {
    fields.maxRent = 'Maximum rent must be a non-negative number.';
  }
  if (minRent !== null && maxRent !== null && minRent > maxRent) {
    fields.minRent = 'Minimum rent cannot exceed maximum rent.';
  }

  if (params.sharingType && !SHARING_VALUES.includes(params.sharingType)) {
    fields.sharingType = 'Invalid sharing type.';
  }
  if (
    params.genderPreference &&
    !GENDER_VALUES.includes(params.genderPreference)
  ) {
    fields.genderPreference = 'Invalid gender preference.';
  }
  if (params.food && !FOOD_VALUES.includes(params.food)) {
    fields.food = 'Invalid food option.';
  }

  if (Object.keys(fields).length > 0) {
    throw validationError('Invalid search filters.', fields);
  }

  const requiredAmenities = parseAmenitiesFilter(params.amenities);

  return listings.filter((listing) => {
    if (minRent !== null && listing.rent < minRent) {
      return false;
    }
    if (maxRent !== null && listing.rent > maxRent) {
      return false;
    }
    if (params.sharingType && listing.sharingType !== params.sharingType) {
      return false;
    }
    if (params.genderPreference) {
      if (params.genderPreference === GENDER_PREFERENCES.ANY) {
        if (listing.genderPreference !== GENDER_PREFERENCES.ANY) {
          return false;
        }
      } else if (
        listing.genderPreference !== params.genderPreference &&
        listing.genderPreference !== GENDER_PREFERENCES.ANY
      ) {
        return false;
      }
    }
    if (params.food && listing.food !== params.food) {
      return false;
    }
    if (requiredAmenities.length > 0) {
      const listingAmenities = Array.isArray(listing.amenities)
        ? listing.amenities
        : [];
      const hasAll = requiredAmenities.every((item) =>
        listingAmenities.includes(item),
      );
      if (!hasAll) {
        return false;
      }
    }
    return true;
  });
}

function sortEntries(entries, sortBy, allowDistance) {
  const validSorts = allowDistance
    ? [
        SORT_OPTIONS.DISTANCE,
        SORT_OPTIONS.RENT_ASC,
        SORT_OPTIONS.RENT_DESC,
        SORT_OPTIONS.RATING,
      ]
    : [SORT_OPTIONS.RENT_ASC, SORT_OPTIONS.RENT_DESC, SORT_OPTIONS.RATING];

  const effectiveSort =
    sortBy || (allowDistance ? SORT_OPTIONS.DISTANCE : SORT_OPTIONS.RENT_ASC);
  if (!validSorts.includes(effectiveSort)) {
    throw validationError('Invalid sort option.', {
      sort: 'Unsupported sort value.',
    });
  }

  return [...entries].sort((a, b) => {
    switch (effectiveSort) {
      case SORT_OPTIONS.DISTANCE:
        return (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
      case SORT_OPTIONS.RENT_ASC:
        return a.listing.rent - b.listing.rent;
      case SORT_OPTIONS.RENT_DESC:
        return b.listing.rent - a.listing.rent;
      case SORT_OPTIONS.RATING:
        return (b.listing.avgRating || 0) - (a.listing.avgRating || 0);
      default:
        return 0;
    }
  });
}

function readListingPayload(input) {
  if (typeof FormData !== 'undefined' && input instanceof FormData) {
    const amenitiesRaw = input.getAll('amenities');
    const amenities =
      amenitiesRaw.length === 1 &&
      typeof amenitiesRaw[0] === 'string' &&
      amenitiesRaw[0].includes(',')
        ? amenitiesRaw[0]
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : amenitiesRaw.map((s) => String(s).trim()).filter(Boolean);

    return {
      title: input.get('title'),
      description: input.get('description'),
      rent: input.get('rent'),
      deposit: input.get('deposit'),
      sharingType: input.get('sharingType'),
      genderPreference: input.get('genderPreference'),
      food: input.get('food'),
      address: input.get('address'),
      lat: input.get('lat'),
      lng: input.get('lng'),
      amenities,
      images: input.getAll('images'),
      keepImages: input.getAll('keepImages').map(String),
    };
  }

  const obj = input || {};
  return {
    title: obj.title,
    description: obj.description,
    rent: obj.rent,
    deposit: obj.deposit,
    sharingType: obj.sharingType,
    genderPreference: obj.genderPreference,
    food: obj.food,
    address: obj.address,
    lat: obj.lat,
    lng: obj.lng,
    amenities: parseAmenitiesFilter(obj.amenities),
    images: Array.isArray(obj.images) ? obj.images : [],
    keepImages: Array.isArray(obj.keepImages) ? obj.keepImages.map(String) : [],
  };
}

function processUploadedImages(newImages, keepImages, isEdit) {
  const validNew = [];
  for (const item of newImages) {
    if (!item) {
      continue;
    }
    if (typeof File !== 'undefined' && item instanceof File) {
      if (!IMAGE_LIMITS.ALLOWED_TYPES.includes(item.type)) {
        throw new ApiError({
          code: ERROR_CODES.UPLOAD_INVALID,
          message: 'Only JPEG, PNG, and WebP images are allowed.',
          fields: { images: 'Unsupported image type.' },
          status: 400,
        });
      }
      if (item.size > IMAGE_LIMITS.MAX_SIZE_BYTES) {
        throw new ApiError({
          code: ERROR_CODES.UPLOAD_INVALID,
          message: `Each image must be ${IMAGE_LIMITS.MAX_SIZE_MB} MB or smaller.`,
          fields: {
            images: `File exceeds ${IMAGE_LIMITS.MAX_SIZE_MB} MB limit.`,
          },
          status: 413,
        });
      }
      const seed = encodeURIComponent(item.name || 'upload');
      validNew.push(`https://picsum.photos/seed/${seed}-${Date.now()}/800/600`);
    } else if (typeof item === 'string' && item.trim()) {
      validNew.push(item.trim());
    }
  }

  const combined = isEdit ? [...keepImages, ...validNew] : validNew;
  if (combined.length > IMAGE_LIMITS.MAX_COUNT) {
    throw new ApiError({
      code: ERROR_CODES.UPLOAD_INVALID,
      message: `Maximum ${IMAGE_LIMITS.MAX_COUNT} images allowed per listing.`,
      fields: { images: `At most ${IMAGE_LIMITS.MAX_COUNT} images allowed.` },
      status: 400,
    });
  }

  return combined;
}

function validateListingFields(data) {
  const fields = {};
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const description =
    typeof data.description === 'string' ? data.description.trim() : '';
  const address = typeof data.address === 'string' ? data.address.trim() : '';
  const rent = data.rent === '' || data.rent == null ? NaN : Number(data.rent);
  const deposit =
    data.deposit === '' || data.deposit == null ? 0 : Number(data.deposit);
  const lat = Number(data.lat);
  const lng = Number(data.lng);

  if (
    title.length < TEXT_LIMITS.TITLE_MIN ||
    title.length > TEXT_LIMITS.TITLE_MAX
  ) {
    fields.title = `Title must be ${TEXT_LIMITS.TITLE_MIN}–${TEXT_LIMITS.TITLE_MAX} characters.`;
  }
  if (description.length > TEXT_LIMITS.DESCRIPTION_MAX) {
    fields.description = `Description cannot exceed ${TEXT_LIMITS.DESCRIPTION_MAX} characters.`;
  }
  if (!Number.isInteger(rent) || rent <= 0) {
    fields.rent =
      'Monthly rent is required and must be a positive whole number.';
  }
  if (!Number.isInteger(deposit) || deposit < 0) {
    fields.deposit = 'Deposit must be a non-negative whole number.';
  }
  if (!SHARING_VALUES.includes(data.sharingType)) {
    fields.sharingType = 'Select a valid sharing type.';
  }
  if (!GENDER_VALUES.includes(data.genderPreference)) {
    fields.genderPreference = 'Select a valid gender preference.';
  }
  if (!FOOD_VALUES.includes(data.food)) {
    fields.food = 'Select a valid food option.';
  }
  if (!address) {
    fields.address = 'Address is required.';
  }
  if (!isValidCoords(lat, lng)) {
    fields.location = 'Valid latitude and longitude coordinates are required.';
  }

  if (Object.keys(fields).length > 0) {
    throw validationError('Please fix the highlighted listing fields.', fields);
  }

  return {
    title,
    description,
    rent,
    deposit,
    sharingType: data.sharingType,
    genderPreference: data.genderPreference,
    food: data.food,
    address,
    location: toGeoJson(lat, lng),
    amenities: data.amenities,
  };
}

export async function mockSearchListings(params = {}) {
  await simulateNetwork();
  rejectRawOperators(params);

  const db = getDb();
  const active = db.listings.filter(
    (item) => item.status === LISTING_STATUSES.ACTIVE,
  );
  const filtered = applyListingFilters(active, params);
  const sorted = sortEntries(
    filtered.map((listing) => ({ listing })),
    params.sort,
    false,
  );

  const summaries = sorted.map((entry) => toListingSummaryDto(entry.listing));
  return paginate(summaries, params.page, params.limit);
}

export async function mockSearchNearListings(params = {}) {
  await simulateNetwork();
  rejectRawOperators(params);

  const lat = Number(params.lat);
  const lng = Number(params.lng);
  const radius =
    params.radius === undefined || params.radius === ''
      ? DEFAULT_RADIUS_KM
      : Number(params.radius);

  const fields = {};
  if (
    params.lat === undefined ||
    params.lat === '' ||
    params.lng === undefined ||
    params.lng === '' ||
    !isValidCoords(lat, lng)
  ) {
    fields.location = 'Valid lat and lng coordinates are required.';
  }
  if (
    !Number.isFinite(radius) ||
    radius < MIN_RADIUS_KM ||
    radius > MAX_RADIUS_KM
  ) {
    fields.radius = `Radius must be between ${MIN_RADIUS_KM} and ${MAX_RADIUS_KM} km.`;
  }
  if (Object.keys(fields).length > 0) {
    throw validationError('Invalid nearby search parameters.', fields);
  }

  const db = getDb();
  const active = db.listings.filter(
    (item) => item.status === LISTING_STATUSES.ACTIVE,
  );
  const filtered = applyListingFilters(active, params);

  const withDistance = [];
  for (const listing of filtered) {
    const [lstLng, lstLat] = listing.location?.coordinates || [];
    const distanceKm = haversineKm(lat, lng, lstLat, lstLng);
    if (distanceKm !== null && distanceKm <= radius) {
      withDistance.push({ listing, distanceKm });
    }
  }

  const sorted = sortEntries(withDistance, params.sort, true);
  const summaries = sorted.map((entry) =>
    toListingSummaryDto(entry.listing, entry.distanceKm),
  );
  return paginate(summaries, params.page, params.limit);
}

export async function mockGetListingById(id) {
  await simulateNetwork();
  const db = getDb();
  const listing = db.listings.find((item) => item._id === id);

  if (!listing) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }

  const caller = tryGetCaller();
  const isOwnerOrAdmin =
    caller && (caller._id === listing.owner || caller.role === ROLES.ADMIN);

  if (listing.status !== LISTING_STATUSES.ACTIVE && !isOwnerOrAdmin) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }

  return {
    data: toListingDto(listing, caller),
    meta: null,
  };
}

export async function mockGetMyListings(params = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.OWNER);

  if (params.status && !LISTING_STATUS_VALUES.includes(params.status)) {
    throw validationError('Invalid listing status filter.', {
      status: 'Invalid status.',
    });
  }

  const db = getDb();
  const mine = db.listings
    .filter((item) => item.owner === caller._id)
    .filter((item) => !params.status || item.status === params.status)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((item) => toListingDto(item, caller));

  return paginate(mine, params.page, params.limit);
}

export async function mockCreateListing(formData, onUploadProgress) {
  await simulateNetwork();
  const caller = requireRole(ROLES.OWNER);

  const raw = readListingPayload(formData);
  const validated = validateListingFields(raw);
  const images = processUploadedImages(raw.images, [], false);
  onUploadProgress?.({ loaded: 100, total: 100 });

  const now = new Date().toISOString();
  const db = getDb();
  const listing = {
    _id: nextId('lst'),
    owner: caller._id,
    ...validated,
    images,
    status: LISTING_STATUSES.PENDING,
    rejectionReason: null,
    avgRating: 0,
    reviewCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  db.listings.push(listing);
  saveDb(db);

  return {
    data: toListingDto(listing, caller),
    meta: null,
  };
}

export async function mockUpdateListing(id, formData, onUploadProgress) {
  await simulateNetwork();
  const caller = requireRole(ROLES.OWNER);

  const db = getDb();
  const listing = db.listings.find((item) => item._id === id);
  if (!listing) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }
  if (listing.owner !== caller._id) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'You can only edit your own listings.',
      status: 403,
    });
  }

  const raw = readListingPayload(formData);
  const validated = validateListingFields(raw);
  const images = processUploadedImages(raw.images, raw.keepImages, true);
  onUploadProgress?.({ loaded: 100, total: 100 });

  Object.assign(listing, validated, {
    images,
    status: LISTING_STATUSES.PENDING,
    rejectionReason: null,
    updatedAt: new Date().toISOString(),
  });
  saveDb(db);

  return {
    data: toListingDto(listing, caller),
    meta: null,
  };
}

export async function mockDeleteListing(id) {
  await simulateNetwork();
  const caller = requireRole(ROLES.OWNER);

  const db = getDb();
  const index = db.listings.findIndex((item) => item._id === id);
  if (index === -1) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }
  if (db.listings[index].owner !== caller._id) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'You can only delete your own listings.',
      status: 403,
    });
  }

  db.listings.splice(index, 1);
  db.shortlists = db.shortlists.filter((s) => s.listing !== id);
  db.reviews = db.reviews.filter((r) => r.listing !== id);
  db.inquiries = db.inquiries.filter((i) => i.listing !== id);
  saveDb(db);

  return {
    data: { deleted: true },
    meta: null,
  };
}
