/** Search radius options and bounds (kilometres, API_CONTRACT.md §4 & FRONTEND.md §6.1) */
export const RADIUS_OPTIONS_KM = [1, 3, 5];
export const DEFAULT_RADIUS_KM = 3;
export const MIN_RADIUS_KM = 0.5;
export const MAX_RADIUS_KM = 25;

/** Pagination defaults and bounds (API_CONTRACT.md §1.3) */
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  SEARCH_LIMIT: 6,
  MAX_LIMIT: 50,
};

/** Image upload limits (API_CONTRACT.md §1.4) */
export const IMAGE_LIMITS = {
  MAX_COUNT: 6,
  MAX_SIZE_MB: 5,
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
};

/** Text length limits (API_CONTRACT.md §1.4) */
export const TEXT_LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 2000,
  INQUIRY_MIN: 1,
  INQUIRY_MAX: 500,
  REVIEW_MIN: 1,
  REVIEW_MAX: 500,
  NAME_MIN: 2,
  NAME_MAX: 60,
  PASSWORD_MIN: 8,
};

/** Rating bounds (API_CONTRACT.md §1.4) */
export const RATING_LIMITS = {
  MIN: 1,
  MAX: 5,
};

/** Compare limit (FRONTEND.md §6.6) */
export const MAX_COMPARE_ITEMS = 3;

/** Feature toggle for review editing (FRONTEND.md §6.7; enabled in API_CONTRACT.md §8) */
export const ALLOW_REVIEW_EDIT = true;
