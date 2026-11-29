import { RATING_LIMITS, TEXT_LIMITS } from '../constants/config.js';
import {
  FOOD_OPTIONS,
  GENDER_PREFERENCES,
  PUBLIC_ROLES,
  SHARING_TYPES,
} from '../constants/enums.js';
import { isValidCoords } from './geo.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin({ email = '', password = '' }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Enter your password.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegister({
  name = '',
  email = '',
  phone = '',
  password = '',
  role = '',
}) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();
  const trimmedPhone = phone.trim();

  if (
    trimmedName.length < TEXT_LIMITS.NAME_MIN ||
    trimmedName.length > TEXT_LIMITS.NAME_MAX
  ) {
    errors.name = `Name must be ${TEXT_LIMITS.NAME_MIN}–${TEXT_LIMITS.NAME_MAX} characters.`;
  }

  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!trimmedPhone || trimmedPhone.length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }

  if (password.length < TEXT_LIMITS.PASSWORD_MIN) {
    errors.password = `Password must be at least ${TEXT_LIMITS.PASSWORD_MIN} characters.`;
  }

  if (!PUBLIC_ROLES.includes(role)) {
    errors.role = 'Choose Seeker or Owner.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateProfile({ name = '', phone = '' }) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedPhone = phone.trim();

  if (
    trimmedName.length < TEXT_LIMITS.NAME_MIN ||
    trimmedName.length > TEXT_LIMITS.NAME_MAX
  ) {
    errors.name = `Name must be ${TEXT_LIMITS.NAME_MIN}–${TEXT_LIMITS.NAME_MAX} characters.`;
  }

  if (!trimmedPhone || trimmedPhone.length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateInquiry({ message = '' }) {
  const errors = {};
  const trimmed = message.trim();

  if (
    trimmed.length < TEXT_LIMITS.INQUIRY_MIN ||
    trimmed.length > TEXT_LIMITS.INQUIRY_MAX
  ) {
    errors.message = `Message must be ${TEXT_LIMITS.INQUIRY_MIN}–${TEXT_LIMITS.INQUIRY_MAX} characters.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateReview({ rating, comment = '' }) {
  const errors = {};
  const numRating = Number(rating);
  const trimmedComment = comment.trim();

  if (
    !Number.isInteger(numRating) ||
    numRating < RATING_LIMITS.MIN ||
    numRating > RATING_LIMITS.MAX
  ) {
    errors.rating = `Choose a rating from ${RATING_LIMITS.MIN} to ${RATING_LIMITS.MAX}.`;
  }

  if (
    trimmedComment.length < TEXT_LIMITS.REVIEW_MIN ||
    trimmedComment.length > TEXT_LIMITS.REVIEW_MAX
  ) {
    errors.comment = `Comment must be ${TEXT_LIMITS.REVIEW_MIN}–${TEXT_LIMITS.REVIEW_MAX} characters.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

const VALID_SHARING_TYPES = Object.values(SHARING_TYPES);
const VALID_GENDER_PREFERENCES = Object.values(GENDER_PREFERENCES);
const VALID_FOOD_OPTIONS = Object.values(FOOD_OPTIONS);

export function validateListing({
  title = '',
  description = '',
  rent = '',
  deposit = '',
  sharingType = '',
  genderPreference = '',
  food = '',
  address = '',
  lat = '',
  lng = '',
}) {
  const errors = {};
  const trimmedTitle = String(title).trim();
  const trimmedDescription = String(description).trim();
  const trimmedAddress = String(address).trim();

  if (
    trimmedTitle.length < TEXT_LIMITS.TITLE_MIN ||
    trimmedTitle.length > TEXT_LIMITS.TITLE_MAX
  ) {
    errors.title = `Title must be ${TEXT_LIMITS.TITLE_MIN}–${TEXT_LIMITS.TITLE_MAX} characters.`;
  }

  if (trimmedDescription.length > TEXT_LIMITS.DESCRIPTION_MAX) {
    errors.description = `Description cannot exceed ${TEXT_LIMITS.DESCRIPTION_MAX} characters.`;
  }

  const rentStr = String(rent).trim();
  if (!rentStr) {
    errors.rent = 'Monthly rent is required.';
  } else {
    const numRent = Number(rentStr);
    if (!Number.isInteger(numRent) || numRent <= 0) {
      errors.rent = 'Monthly rent must be a positive whole number.';
    }
  }

  const depositStr = String(deposit).trim();
  if (depositStr) {
    const numDeposit = Number(depositStr);
    if (!Number.isInteger(numDeposit) || numDeposit < 0) {
      errors.deposit = 'Deposit must be a non-negative whole number.';
    }
  }

  if (!VALID_SHARING_TYPES.includes(sharingType)) {
    errors.sharingType = 'Choose a sharing type.';
  }

  if (!VALID_GENDER_PREFERENCES.includes(genderPreference)) {
    errors.genderPreference = 'Choose a gender preference.';
  }

  if (!VALID_FOOD_OPTIONS.includes(food)) {
    errors.food = 'Choose a food option.';
  }

  if (!trimmedAddress) {
    errors.address = 'Address is required.';
  }

  const hasCoords =
    lat !== '' &&
    lat !== null &&
    lat !== undefined &&
    lng !== '' &&
    lng !== null &&
    lng !== undefined &&
    isValidCoords(Number(lat), Number(lng));

  if (!hasCoords) {
    errors.location =
      'Pick the property pin on the map (or look up the address).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
