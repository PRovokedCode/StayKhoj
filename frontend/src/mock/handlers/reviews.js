// MOCK
import { ApiError } from '../../api/client.js';
import { RATING_LIMITS, TEXT_LIMITS } from '../../constants/config.js';
import { ERROR_CODES, LISTING_STATUSES, ROLES } from '../../constants/enums.js';
import { getDb, nextId, recalculateListingRatings, saveDb } from '../db.js';
import {
  paginate,
  requireRole,
  simulateNetwork,
  toReviewDto,
  tryGetCaller,
  validationError,
} from '../helpers.js';

export async function mockGetListingReviews(listingId, params = {}) {
  await simulateNetwork();
  const db = getDb();
  const listing = db.listings.find((l) => l._id === listingId);
  const caller = tryGetCaller();
  const canViewInactive =
    caller &&
    listing &&
    (caller._id === listing.owner || caller.role === ROLES.ADMIN);

  if (
    !listing ||
    (listing.status !== LISTING_STATUSES.ACTIVE && !canViewInactive)
  ) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Listing not found.',
      status: 404,
    });
  }

  const reviews = db.reviews
    .filter((rev) => rev.listing === listingId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(toReviewDto);

  return paginate(reviews, params.page, params.limit);
}

export async function mockCreateReview(payload = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

  const listingId =
    typeof payload.listingId === 'string' ? payload.listingId.trim() : '';
  const rating = Number(payload.rating);
  const comment =
    typeof payload.comment === 'string' ? payload.comment.trim() : '';

  const fields = {};
  if (!listingId) {
    fields.listingId = 'Listing ID is required.';
  }
  if (
    !Number.isInteger(rating) ||
    rating < RATING_LIMITS.MIN ||
    rating > RATING_LIMITS.MAX
  ) {
    fields.rating = `Rating must be a whole number from ${RATING_LIMITS.MIN} to ${RATING_LIMITS.MAX}.`;
  }
  if (
    comment.length < TEXT_LIMITS.REVIEW_MIN ||
    comment.length > TEXT_LIMITS.REVIEW_MAX
  ) {
    fields.comment = `Comment must be ${TEXT_LIMITS.REVIEW_MIN}–${TEXT_LIMITS.REVIEW_MAX} characters.`;
  }
  if (Object.keys(fields).length > 0) {
    throw validationError('Please fix the review fields.', fields);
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
      message: 'Only active listings can be reviewed.',
      status: 409,
    });
  }

  const alreadyReviewed = db.reviews.some(
    (rev) => rev.listing === listingId && rev.user === caller._id,
  );
  if (alreadyReviewed) {
    throw new ApiError({
      code: ERROR_CODES.ALREADY_REVIEWED,
      message: 'You have already reviewed this listing.',
      status: 409,
    });
  }

  const now = new Date().toISOString();
  const review = {
    _id: nextId('rev'),
    listing: listingId,
    user: caller._id,
    rating,
    comment,
    createdAt: now,
    updatedAt: now,
  };

  db.reviews.push(review);
  saveDb(db);
  recalculateListingRatings(listingId);

  return {
    data: toReviewDto(review),
    meta: null,
  };
}

export async function mockUpdateReview(id, payload = {}) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER);

  const db = getDb();
  const review = db.reviews.find((rev) => rev._id === id);
  if (!review) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Review not found.',
      status: 404,
    });
  }
  if (review.user !== caller._id) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'You can only edit your own review.',
      status: 403,
    });
  }

  const fields = {};
  let nextRating = review.rating;
  let nextComment = review.comment;

  if ('rating' in payload) {
    const parsed = Number(payload.rating);
    if (
      !Number.isInteger(parsed) ||
      parsed < RATING_LIMITS.MIN ||
      parsed > RATING_LIMITS.MAX
    ) {
      fields.rating = `Rating must be a whole number from ${RATING_LIMITS.MIN} to ${RATING_LIMITS.MAX}.`;
    } else {
      nextRating = parsed;
    }
  }

  if ('comment' in payload) {
    const trimmed =
      typeof payload.comment === 'string' ? payload.comment.trim() : '';
    if (
      trimmed.length < TEXT_LIMITS.REVIEW_MIN ||
      trimmed.length > TEXT_LIMITS.REVIEW_MAX
    ) {
      fields.comment = `Comment must be ${TEXT_LIMITS.REVIEW_MIN}–${TEXT_LIMITS.REVIEW_MAX} characters.`;
    } else {
      nextComment = trimmed;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw validationError('Please fix the review fields.', fields);
  }

  review.rating = nextRating;
  review.comment = nextComment;
  review.updatedAt = new Date().toISOString();
  saveDb(db);
  recalculateListingRatings(review.listing);

  return {
    data: toReviewDto(review),
    meta: null,
  };
}

export async function mockDeleteReview(id) {
  await simulateNetwork();
  const caller = requireRole(ROLES.SEEKER, ROLES.ADMIN);

  const db = getDb();
  const index = db.reviews.findIndex((rev) => rev._id === id);
  if (index === -1) {
    throw new ApiError({
      code: ERROR_CODES.NOT_FOUND,
      message: 'Review not found.',
      status: 404,
    });
  }

  const review = db.reviews[index];
  if (caller.role !== ROLES.ADMIN && review.user !== caller._id) {
    throw new ApiError({
      code: ERROR_CODES.FORBIDDEN,
      message: 'You can only delete your own review.',
      status: 403,
    });
  }

  db.reviews.splice(index, 1);
  saveDb(db);
  recalculateListingRatings(review.listing);

  return {
    data: { deleted: true },
    meta: null,
  };
}
