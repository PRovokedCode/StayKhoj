export const ROLES = {
  SEEKER: 'seeker',
  OWNER: 'owner',
  ADMIN: 'admin',
};

export const PUBLIC_ROLES = [ROLES.SEEKER, ROLES.OWNER];

export const ROLE_LABELS = {
  [ROLES.SEEKER]: 'Seeker',
  [ROLES.OWNER]: 'Owner',
  [ROLES.ADMIN]: 'Admin',
};

export const SHARING_TYPES = {
  SINGLE: 'single',
  DOUBLE: 'double',
  TRIPLE: 'triple',
};

export const SHARING_TYPE_OPTIONS = [
  { value: SHARING_TYPES.SINGLE, label: 'Single' },
  { value: SHARING_TYPES.DOUBLE, label: 'Double' },
  { value: SHARING_TYPES.TRIPLE, label: 'Triple' },
];

export const SHARING_TYPE_LABELS = {
  [SHARING_TYPES.SINGLE]: 'Single',
  [SHARING_TYPES.DOUBLE]: 'Double',
  [SHARING_TYPES.TRIPLE]: 'Triple',
};

export const GENDER_PREFERENCES = {
  BOYS: 'boys',
  GIRLS: 'girls',
  ANY: 'any',
};

export const GENDER_PREFERENCE_OPTIONS = [
  { value: GENDER_PREFERENCES.BOYS, label: 'Boys' },
  { value: GENDER_PREFERENCES.GIRLS, label: 'Girls' },
  { value: GENDER_PREFERENCES.ANY, label: 'Any' },
];

export const GENDER_PREFERENCE_LABELS = {
  [GENDER_PREFERENCES.BOYS]: 'Boys',
  [GENDER_PREFERENCES.GIRLS]: 'Girls',
  [GENDER_PREFERENCES.ANY]: 'Any',
};

export const FOOD_OPTIONS = {
  WITH_MEALS: 'with meals',
  WITHOUT_MEALS: 'without meals',
  KITCHEN: 'kitchen',
};

export const FOOD_OPTION_LIST = [
  { value: FOOD_OPTIONS.WITH_MEALS, label: 'Meals included' },
  { value: FOOD_OPTIONS.WITHOUT_MEALS, label: 'Without meals' },
  { value: FOOD_OPTIONS.KITCHEN, label: 'Kitchen access' },
];

export const FOOD_OPTION_LABELS = {
  [FOOD_OPTIONS.WITH_MEALS]: 'Meals included',
  [FOOD_OPTIONS.WITHOUT_MEALS]: 'Without meals',
  [FOOD_OPTIONS.KITCHEN]: 'Kitchen access',
};

export const LISTING_STATUSES = {
  PENDING: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
};

export const LISTING_STATUS_LABELS = {
  [LISTING_STATUSES.PENDING]: 'Pending',
  [LISTING_STATUSES.ACTIVE]: 'Active',
  [LISTING_STATUSES.REJECTED]: 'Rejected',
};

export const INQUIRY_STATUSES = {
  NEW: 'new',
  CONTACTED: 'contacted',
  CLOSED: 'closed',
};

export const INQUIRY_STATUS_OPTIONS = [
  { value: INQUIRY_STATUSES.NEW, label: 'New' },
  { value: INQUIRY_STATUSES.CONTACTED, label: 'Contacted' },
  { value: INQUIRY_STATUSES.CLOSED, label: 'Closed' },
];

export const INQUIRY_STATUS_LABELS = {
  [INQUIRY_STATUSES.NEW]: 'New',
  [INQUIRY_STATUSES.CONTACTED]: 'Contacted',
  [INQUIRY_STATUSES.CLOSED]: 'Closed',
};

export const SORT_OPTIONS = {
  DISTANCE: 'distance',
  RENT_ASC: 'rent_asc',
  RENT_DESC: 'rent_desc',
  RATING: 'rating',
};

export const SORT_OPTION_LABELS = {
  [SORT_OPTIONS.DISTANCE]: 'Nearest first',
  [SORT_OPTIONS.RENT_ASC]: 'Rent: Low to High',
  [SORT_OPTIONS.RENT_DESC]: 'Rent: High to Low',
  [SORT_OPTIONS.RATING]: 'Highest rated',
};

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  ACCOUNT_DEACTIVATED: 'ACCOUNT_DEACTIVATED',
  NOT_FOUND: 'NOT_FOUND',
  EMAIL_EXISTS: 'EMAIL_EXISTS',
  ALREADY_REVIEWED: 'ALREADY_REVIEWED',
  ALREADY_SHORTLISTED: 'ALREADY_SHORTLISTED',
  LISTING_NOT_ACTIVE: 'LISTING_NOT_ACTIVE',
  UPLOAD_INVALID: 'UPLOAD_INVALID',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVER_ERROR: 'SERVER_ERROR',
};
