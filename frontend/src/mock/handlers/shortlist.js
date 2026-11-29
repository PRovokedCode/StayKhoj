// MOCK
import { ApiError } from '../../api/client.js';
import { ERROR_CODES, LISTING_STATUSES, ROLES } from '../../constants/enums.js';
import { getDb, nextId, saveDb } from '../db.js';
import {
  paginate,
  requireRole,
  simulateNetwork,
  toListingSummaryDto,
} from '../helpers.js';

export async function mockAddShortlist(listingId) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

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
      message: 'Only active listings can be shortlisted.',
      status: 409,
    });
  }

  const exists = db.shortlists.some(
    (s) => s.seeker === caller._id && s.listing === listingId,
  );
  if (exists) {
    throw new ApiError({
      code: ERROR_CODES.ALREADY_SHORTLISTED,
      message: 'Listing is already in your shortlist.',
      status: 409,
    });
  }

  db.shortlists.push({
    _id: nextId('sl'),
    seeker: caller._id,
    listing: listingId,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);

  return {
    data: { listingId },
    meta: null,
  };
}

export async function mockGetShortlist(params = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

  const db = getDb();
  const items = db.shortlists
    .filter((s) => s.seeker === caller._id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((entry) => {
      const listing = db.listings.find(
        (l) => l._id === entry.listing && l.status === LISTING_STATUSES.ACTIVE,
      );
      if (!listing) {
        return null;
      }
      return {
        _id: entry._id,
        createdAt: entry.createdAt,
        listing: toListingSummaryDto(listing),
      };
    })
    .filter(Boolean);

  return paginate(items, params.page, params.limit);
}

export async function mockRemoveShortlist(listingId) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

  const db = getDb();
  const next = db.shortlists.filter(
    (s) => !(s.seeker === caller._id && s.listing === listingId),
  );
  if (next.length !== db.shortlists.length) {
    db.shortlists = next;
    saveDb(db);
  }

  return {
    data: { removed: true },
    meta: null,
  };
}
