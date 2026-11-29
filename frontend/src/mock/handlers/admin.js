// MOCK
import { ApiError } from '../../api/client.js';
import { ERROR_CODES, LISTING_STATUSES, ROLES } from '../../constants/enums.js';
import { getDb, saveDb } from '../db.js';
import {
  paginate,
  requireRole,
  simulateNetwork,
  toListingDto,
  toUserDto,
  validationError,
} from '../helpers.js';

const LISTING_STATUS_VALUES = Object.values(LISTING_STATUSES);
const ROLE_VALUES = Object.values(ROLES);

export async function mockGetPendingListings(params = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.ADMIN);

  const db = getDb();
  const pending = db.listings
    .filter((l) => l.status === LISTING_STATUSES.PENDING)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((l) => toListingDto(l, caller));

  return paginate(pending, params.page, params.limit);
}

export async function mockGetAdminListings(params = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.ADMIN);

  if (params.status && !LISTING_STATUS_VALUES.includes(params.status)) {
    throw validationError('Invalid listing status filter.', {
      status: 'Invalid status.',
    });
  }

  const db = getDb();
  const listings = db.listings
    .filter((l) => !params.status || l.status === params.status)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((l) => toListingDto(l, caller));

  return paginate(listings, params.page, params.limit);
}

export async function mockReviewListing(id, payload = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.ADMIN);

  const decision = payload.decision;
  const reason =
    typeof payload.reason === 'string' ? payload.reason.trim() : '';

  if (decision !== 'approve' && decision !== 'reject') {
    throw validationError('Decision must be approve or reject.', {
      decision: 'Choose approve or reject.',
    });
  }
  if (decision === 'reject' && !reason) {
    throw validationError('Rejection reason is required.', {
      reason: 'Please provide a reason for rejection.',
    });
  }

  const db = getDb();
  const listing = db.listings.find((l) => l._id === id);
  if (!listing) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }

  listing.status =
    decision === 'approve'
      ? LISTING_STATUSES.ACTIVE
      : LISTING_STATUSES.REJECTED;
  listing.rejectionReason = decision === 'reject' ? reason : null;
  listing.updatedAt = new Date().toISOString();
  saveDb(db);

  return {
    data: toListingDto(listing, caller),
    meta: null,
  };
}

export async function mockGetUsers(params = {}) {
  await simulateNetwork();
  requireRole(ROLES.ADMIN);

  if (params.role && !ROLE_VALUES.includes(params.role)) {
    throw validationError('Invalid role filter.', { role: 'Invalid role.' });
  }

  let isActiveFilter = null;
  if (params.isActive !== undefined && params.isActive !== '') {
    if (params.isActive === true || params.isActive === 'true') {
      isActiveFilter = true;
    } else if (params.isActive === false || params.isActive === 'false') {
      isActiveFilter = false;
    } else {
      throw validationError('Invalid isActive filter.', {
        isActive: 'Must be true or false.',
      });
    }
  }

  const db = getDb();
  const users = db.users
    .filter((u) => !params.role || u.role === params.role)
    .filter(
      (u) => isActiveFilter === null || Boolean(u.isActive) === isActiveFilter,
    )
    .map(toUserDto);

  return paginate(users, params.page, params.limit);
}

export async function mockUpdateUserStatus(id, isActive) {
  await simulateNetwork();
  const caller = requireRole(ROLES.ADMIN);

  if (typeof isActive !== 'boolean') {
    throw validationError('isActive must be a boolean.', {
      isActive: 'Must be true or false.',
    });
  }

  if (id === caller._id) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'Administrators cannot deactivate their own account.',
      status: 403,
    });
  }

  const db = getDb();
  const user = db.users.find((u) => u._id === id);
  if (!user) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'User not found.',
      status: 404,
    });
  }

  user.isActive = isActive;
  saveDb(db);

  return {
    data: toUserDto(user),
    meta: null,
  };
}

export async function mockGetOverview() {
  await simulateNetwork();
  requireRole(ROLES.ADMIN);

  const db = getDb();
  return {
    data: {
      totalUsers: db.users.length,
      owners: db.users.filter((u) => u.role === ROLES.OWNER).length,
      seekers: db.users.filter((u) => u.role === ROLES.SEEKER).length,
      totalListings: db.listings.length,
      activeListings: db.listings.filter(
        (l) => l.status === LISTING_STATUSES.ACTIVE,
      ).length,
      pendingListings: db.listings.filter(
        (l) => l.status === LISTING_STATUSES.PENDING,
      ).length,
    },
    meta: null,
  };
}
