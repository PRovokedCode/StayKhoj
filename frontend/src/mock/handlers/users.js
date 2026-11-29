// MOCK
import { TEXT_LIMITS } from '../../constants/config.js';
import { getDb, saveDb } from '../db.js';
import {
  requireAuth,
  simulateNetwork,
  toUserDto,
  validationError,
} from '../helpers.js';

export async function mockGetMe() {
  await simulateNetwork();
  const user = requireAuth();
  return {
    data: toUserDto(user),
    meta: null,
  };
}

export async function mockUpdateMe(payload = {}) {
  await simulateNetwork();
  const caller = requireAuth();

  const fields = {};
  let nextName = caller.name;
  let nextPhone = caller.phone;

  if ('name' in payload) {
    const trimmed = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (
      trimmed.length < TEXT_LIMITS.NAME_MIN ||
      trimmed.length > TEXT_LIMITS.NAME_MAX
    ) {
      fields.name = `Name must be ${TEXT_LIMITS.NAME_MIN}–${TEXT_LIMITS.NAME_MAX} characters.`;
    } else {
      nextName = trimmed;
    }
  }

  if ('phone' in payload) {
    const trimmed =
      typeof payload.phone === 'string' ? payload.phone.trim() : '';
    if (!trimmed || trimmed.length < 7) {
      fields.phone = 'Enter a valid phone number.';
    } else {
      nextPhone = trimmed;
    }
  }

  if (Object.keys(fields).length > 0) {
    throw validationError('Please fix the highlighted profile fields.', fields);
  }

  const db = getDb();
  const target = db.users.find((u) => u._id === caller._id);
  target.name = nextName;
  target.phone = nextPhone;
  saveDb(db);

  return {
    data: toUserDto(target),
    meta: null,
  };
}
