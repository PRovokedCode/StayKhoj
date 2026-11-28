import { RATING_LIMITS, TEXT_LIMITS } from '../constants/config.js';
import { PUBLIC_ROLES } from '../constants/enums.js';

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
