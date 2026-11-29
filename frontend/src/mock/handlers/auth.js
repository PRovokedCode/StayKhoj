// MOCK
import { ApiError } from '../../api/client.js';
import { TEXT_LIMITS } from '../../constants/config.js';
import { ERROR_CODES, PUBLIC_ROLES } from '../../constants/enums.js';
import { getDb, nextId, saveDb } from '../db.js';
import {
  issueMockToken,
  simulateNetwork,
  toUserDto,
  validationError,
} from '../helpers.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function mockRegister(payload = {}) {
  await simulateNetwork();

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email =
    typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const role = payload.role;

  const fields = {};
  if (
    name.length < TEXT_LIMITS.NAME_MIN ||
    name.length > TEXT_LIMITS.NAME_MAX
  ) {
    fields.name = `Name must be ${TEXT_LIMITS.NAME_MIN}–${TEXT_LIMITS.NAME_MAX} characters.`;
  }
  if (!EMAIL_REGEX.test(email)) {
    fields.email = 'Enter a valid email address.';
  }
  if (!phone || phone.length < 7) {
    fields.phone = 'Enter a valid phone number.';
  }
  if (password.length < TEXT_LIMITS.PASSWORD_MIN) {
    fields.password = `Password must be at least ${TEXT_LIMITS.PASSWORD_MIN} characters.`;
  }
  if (!PUBLIC_ROLES.includes(role)) {
    fields.role = 'Role must be seeker or owner.';
  }

  if (Object.keys(fields).length > 0) {
    throw validationError(
      'Please fix the highlighted registration fields.',
      fields,
    );
  }

  const db = getDb();
  const exists = db.users.some((u) => u.email.toLowerCase() === email);
  if (exists) {
    throw new ApiError({
      code: ERROR_CODES.EMAIL_EXISTS,
      message: 'An account with this email already exists.',
      fields: { email: 'Email already exists' },
      status: 409,
    });
  }

  const newUser = {
    _id: nextId('u'),
    name,
    email,
    phone,
    role,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  db.passwords = db.passwords || {};
  db.passwords[newUser._id] = password;
  saveDb(db);

  return {
    data: { user: toUserDto(newUser) },
    meta: null,
  };
}

export async function mockLogin(credentials = {}) {
  await simulateNetwork();

  const email =
    typeof credentials.email === 'string'
      ? credentials.email.trim().toLowerCase()
      : '';
  const password =
    typeof credentials.password === 'string' ? credentials.password : '';

  const fields = {};
  if (!email) {
    fields.email = 'Email is required.';
  }
  if (!password) {
    fields.password = 'Password is required.';
  }
  if (Object.keys(fields).length > 0) {
    throw validationError('Email and password are required.', fields);
  }

  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  const expectedPassword = user
    ? (db.passwords?.[user._id] ?? db.mockPassword)
    : null;

  if (!user || password !== expectedPassword) {
    throw new ApiError({
      code: ERROR_CODES.INVALID_CREDENTIALS,
      message: 'Invalid email or password.',
      fields: null,
      status: 401,
    });
  }

  if (!user.isActive) {
    throw new ApiError({
      code: ERROR_CODES.ACCOUNT_DEACTIVATED,
      message: 'Your account has been deactivated. Contact an administrator.',
      fields: null,
      status: 403,
    });
  }

  const token = issueMockToken(user);
  return {
    data: {
      token,
      user: toUserDto(user),
    },
    meta: null,
  };
}
