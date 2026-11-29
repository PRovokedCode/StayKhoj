import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setTokenGetter } from '../../api/client.js';
import {
  ERROR_CODES,
  FOOD_OPTIONS,
  GENDER_PREFERENCES,
  INQUIRY_STATUSES,
  LISTING_STATUSES,
  SHARING_TYPES,
  SORT_OPTIONS,
} from '../../constants/enums.js';
import { resetDb } from '../db.js';
import {
  mockGetOverview,
  mockReviewListing,
  mockUpdateUserStatus,
} from '../handlers/admin.js';
import { mockLogin } from '../handlers/auth.js';
import { mockUpdateInquiryStatus } from '../handlers/inquiries.js';
import {
  mockCreateListing,
  mockDeleteListing,
  mockGetListingById,
  mockGetMyListings,
  mockSearchListings,
  mockSearchNearListings,
  mockUpdateListing,
} from '../handlers/listings.js';
import { mockCreateReview, mockDeleteReview } from '../handlers/reviews.js';
import { mockGetMe } from '../handlers/users.js';

let currentToken = null;
setTokenGetter(() => currentToken);

async function loginAs(email) {
  const { data } = await mockLogin({ email, password: 'Password@123' });
  currentToken = data.token;
  return data.user;
}

describe('mock backend rules', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_MOCK_DELAY_MS', '0');
    vi.stubEnv('VITE_MOCK_ERROR_RATE', '0');
    currentToken = null;
    resetDb();
  });

  describe('active-only visibility', () => {
    it('returns only active listings in public search and nearby search', async () => {
      const publicRes = await mockSearchListings({ limit: 50 });
      expect(publicRes.meta.total).toBe(9);
      expect(
        publicRes.data.every((item) => item.status === LISTING_STATUSES.ACTIVE),
      ).toBe(true);
      const ids = publicRes.data.map((item) => item._id);
      expect(ids).not.toContain('lst_010');
      expect(ids).not.toContain('lst_011');
      expect(ids).not.toContain('lst_012');

      const nearRes = await mockSearchNearListings({
        lat: 26.8306,
        lng: 75.8621,
        radius: 25,
        limit: 50,
      });
      const nearIds = nearRes.data.map((item) => item._id);
      expect(nearIds).not.toContain('lst_010');
      expect(nearIds).not.toContain('lst_011');
      expect(nearIds).not.toContain('lst_012');
    });

    it('hides pending and rejected listings in getListingById except from owner or admin', async () => {
      await expect(mockGetListingById('lst_010')).rejects.toMatchObject({
        status: 404,
        code: ERROR_CODES.NOT_FOUND,
      });

      await loginAs('aarav@staykhoj.test');
      await expect(mockGetListingById('lst_012')).rejects.toMatchObject({
        status: 404,
        code: ERROR_CODES.NOT_FOUND,
      });

      await loginAs('sunita@staykhoj.test');
      await expect(mockGetListingById('lst_010')).rejects.toMatchObject({
        status: 404,
        code: ERROR_CODES.NOT_FOUND,
      });

      await loginAs('ramesh@staykhoj.test');
      const ownerView = await mockGetListingById('lst_012');
      expect(ownerView.data.status).toBe(LISTING_STATUSES.REJECTED);
      expect(ownerView.data.rejectionReason).toBeTruthy();

      await loginAs('admin@staykhoj.test');
      const adminView = await mockGetListingById('lst_010');
      expect(adminView.data.status).toBe(LISTING_STATUSES.PENDING);
    });
  });

  describe('radius and nearest-first ordering', () => {
    it('filters within radius and sorts nearest-first with distanceKm', async () => {
      const res = await mockSearchNearListings({
        lat: 26.7733,
        lng: 75.8433,
        radius: 1,
      });

      expect(res.data.map((item) => item._id)).toEqual(['lst_001', 'lst_002']);
      expect(res.data[0].distanceKm).toBe(0);
      expect(res.data[1].distanceKm).toBeGreaterThan(0.6);
      expect(res.data[1].distanceKm).toBeLessThanOrEqual(1);

      const wide = await mockSearchNearListings({
        lat: 26.7733,
        lng: 75.8433,
        radius: 25,
        limit: 50,
      });
      for (let i = 1; i < wide.data.length; i += 1) {
        expect(wide.data[i].distanceKm).toBeGreaterThanOrEqual(
          wide.data[i - 1].distanceKm,
        );
      }
    });

    it('validates radius boundaries', async () => {
      await expect(
        mockSearchNearListings({ lat: 26.7733, lng: 75.8433, radius: 0.2 }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
      });

      await expect(
        mockSearchNearListings({ lat: 26.7733, lng: 75.8433, radius: 30 }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    });
  });

  describe('filters and combinations', () => {
    it('filters by minRent, maxRent, sharingType, food, and amenities', async () => {
      const budget = await mockSearchListings({
        minRent: 5000,
        maxRent: 6500,
        limit: 50,
      });
      expect(budget.data.length).toBeGreaterThan(0);
      expect(
        budget.data.every((item) => item.rent >= 5000 && item.rent <= 6500),
      ).toBe(true);

      const singleWithMeals = await mockSearchListings({
        sharingType: SHARING_TYPES.SINGLE,
        food: FOOD_OPTIONS.WITH_MEALS,
        limit: 50,
      });
      expect(singleWithMeals.data.length).toBeGreaterThan(0);
      expect(
        singleWithMeals.data.every(
          (item) =>
            item.sharingType === SHARING_TYPES.SINGLE &&
            item.food === FOOD_OPTIONS.WITH_MEALS,
        ),
      ).toBe(true);

      const multiAmenities = await mockSearchListings({
        amenities: ['Wi-Fi', 'AC'],
        limit: 50,
      });
      expect(multiAmenities.data.length).toBeGreaterThan(0);
      expect(
        multiAmenities.data.every(
          (item) =>
            item.amenities.includes('Wi-Fi') && item.amenities.includes('AC'),
        ),
      ).toBe(true);

      const csvAmenities = await mockSearchListings({
        amenities: 'Wi-Fi,AC',
        limit: 50,
      });
      expect(csvAmenities.data.map((i) => i._id)).toEqual(
        multiAmenities.data.map((i) => i._id),
      );
    });

    it('applies genderPreference rules (boys/girls include any; any matches strictly any)', async () => {
      const boys = await mockSearchListings({
        genderPreference: GENDER_PREFERENCES.BOYS,
        limit: 50,
      });
      expect(
        boys.data.every(
          (item) =>
            item.genderPreference === GENDER_PREFERENCES.BOYS ||
            item.genderPreference === GENDER_PREFERENCES.ANY,
        ),
      ).toBe(true);
      expect(
        boys.data.some((i) => i.genderPreference === GENDER_PREFERENCES.BOYS),
      ).toBe(true);
      expect(
        boys.data.some((i) => i.genderPreference === GENDER_PREFERENCES.ANY),
      ).toBe(true);

      const anyOnly = await mockSearchListings({
        genderPreference: GENDER_PREFERENCES.ANY,
        limit: 50,
      });
      expect(anyOnly.data.length).toBeGreaterThan(0);
      expect(
        anyOnly.data.every(
          (item) => item.genderPreference === GENDER_PREFERENCES.ANY,
        ),
      ).toBe(true);
    });

    it('combines filters with nearby search and rejects invalid rent bounds', async () => {
      const combined = await mockSearchNearListings({
        lat: 26.8537,
        lng: 75.8123,
        radius: 15,
        minRent: 4000,
        maxRent: 7500,
        sharingType: SHARING_TYPES.DOUBLE,
        genderPreference: GENDER_PREFERENCES.BOYS,
        food: FOOD_OPTIONS.WITH_MEALS,
        amenities: ['Wi-Fi'],
      });

      expect(combined.data.length).toBeGreaterThan(0);
      expect(
        combined.data.every(
          (item) =>
            item.rent >= 4000 &&
            item.rent <= 7500 &&
            item.sharingType === SHARING_TYPES.DOUBLE &&
            (item.genderPreference === GENDER_PREFERENCES.BOYS ||
              item.genderPreference === GENDER_PREFERENCES.ANY) &&
            item.food === FOOD_OPTIONS.WITH_MEALS &&
            item.amenities.includes('Wi-Fi') &&
            item.distanceKm <= 15,
        ),
      ).toBe(true);

      await expect(
        mockSearchListings({ minRent: 9000, maxRent: 4000 }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    });
  });

  describe('sorting and pagination', () => {
    it('supports rent_asc, rent_desc, rating, and restricts distance sort to near search', async () => {
      const asc = await mockSearchListings({
        sort: SORT_OPTIONS.RENT_ASC,
        limit: 50,
      });
      for (let i = 1; i < asc.data.length; i += 1) {
        expect(asc.data[i].rent).toBeGreaterThanOrEqual(asc.data[i - 1].rent);
      }

      const desc = await mockSearchListings({
        sort: SORT_OPTIONS.RENT_DESC,
        limit: 50,
      });
      for (let i = 1; i < desc.data.length; i += 1) {
        expect(desc.data[i].rent).toBeLessThanOrEqual(desc.data[i - 1].rent);
      }

      const byRating = await mockSearchListings({
        sort: SORT_OPTIONS.RATING,
        limit: 50,
      });
      for (let i = 1; i < byRating.data.length; i += 1) {
        expect(byRating.data[i].avgRating).toBeLessThanOrEqual(
          byRating.data[i - 1].avgRating,
        );
      }

      await expect(
        mockSearchListings({ sort: SORT_OPTIONS.DISTANCE }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
      });
    });

    it('paginates results accurately with meta and clamps limit to 50', async () => {
      const page1 = await mockSearchListings({
        page: 1,
        limit: 4,
        sort: SORT_OPTIONS.RENT_ASC,
      });
      const page2 = await mockSearchListings({
        page: 2,
        limit: 4,
        sort: SORT_OPTIONS.RENT_ASC,
      });
      const page3 = await mockSearchListings({
        page: 3,
        limit: 4,
        sort: SORT_OPTIONS.RENT_ASC,
      });

      expect(page1.meta).toEqual({
        page: 1,
        limit: 4,
        total: 9,
        totalPages: 3,
      });
      expect(page1.data).toHaveLength(4);
      expect(page2.data).toHaveLength(4);
      expect(page3.data).toHaveLength(1);

      const allIds = [...page1.data, ...page2.data, ...page3.data].map(
        (x) => x._id,
      );
      expect(new Set(allIds).size).toBe(9);

      const clamped = await mockSearchListings({ limit: 100 });
      expect(clamped.meta.limit).toBe(50);
    });
  });

  describe('one-review-per-user (409)', () => {
    it('rejects duplicate review by the same seeker with 409 ALREADY_REVIEWED', async () => {
      await loginAs('aarav@staykhoj.test');

      // u_seeker1 already has rev_001 on lst_001 in seed.json
      await expect(
        mockCreateReview({
          listingId: 'lst_001',
          rating: 5,
          comment: 'Trying a second review.',
        }),
      ).rejects.toMatchObject({
        status: 409,
        code: ERROR_CODES.ALREADY_REVIEWED,
      });

      // First review on lst_004 succeeds, second fails with 409
      const created = await mockCreateReview({
        listingId: 'lst_004',
        rating: 4,
        comment: 'Quiet single room.',
      });
      expect(created.data.rating).toBe(4);

      await expect(
        mockCreateReview({
          listingId: 'lst_004',
          rating: 5,
          comment: 'Second attempt.',
        }),
      ).rejects.toMatchObject({
        status: 409,
        code: ERROR_CODES.ALREADY_REVIEWED,
      });
    });
  });

  describe('ownership and role checks (403)', () => {
    it('blocks seekers from owner endpoints and blocks owners from seeker reviews', async () => {
      await loginAs('aarav@staykhoj.test');

      await expect(mockGetMyListings()).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });

      await expect(
        mockCreateListing({
          title: 'Unauthorized PG',
          rent: 6000,
          sharingType: SHARING_TYPES.DOUBLE,
          genderPreference: GENDER_PREFERENCES.ANY,
          food: FOOD_OPTIONS.WITH_MEALS,
          address: 'Sitapura, Jaipur',
          lat: 26.7733,
          lng: 75.8433,
        }),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });

      await expect(
        mockUpdateInquiryStatus('inq_001', INQUIRY_STATUSES.CONTACTED),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });

      await loginAs('ramesh@staykhoj.test');
      await expect(
        mockCreateReview({
          listingId: 'lst_003',
          rating: 5,
          comment: 'Owners cannot review.',
        }),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });
    });

    it('blocks owners from modifying or deleting listings or inquiries they do not own', async () => {
      await loginAs('ramesh@staykhoj.test'); // u_owner1; lst_003 & inq_002 belong to u_owner2

      await expect(
        mockUpdateListing('lst_003', {
          title: 'Hijack Attempt',
          rent: 7000,
          sharingType: SHARING_TYPES.DOUBLE,
          genderPreference: GENDER_PREFERENCES.GIRLS,
          food: FOOD_OPTIONS.WITH_MEALS,
          address: 'Malviya Nagar, Jaipur',
          lat: 26.8537,
          lng: 75.8123,
        }),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });

      await expect(mockDeleteListing('lst_003')).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });

      await expect(
        mockUpdateInquiryStatus('inq_002', INQUIRY_STATUSES.CLOSED),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });
    });
  });

  describe('admin moderation and account deactivation', () => {
    it('approves pending listings into public search and requires reason on reject', async () => {
      await loginAs('admin@staykhoj.test');

      const overview = await mockGetOverview();
      expect(overview.data).toEqual({
        totalUsers: 5,
        owners: 2,
        seekers: 2,
        totalListings: 12,
        activeListings: 9,
        pendingListings: 2,
      });

      await expect(
        mockReviewListing('lst_010', { decision: 'reject', reason: '   ' }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.VALIDATION_ERROR,
      });

      const approved = await mockReviewListing('lst_011', {
        decision: 'approve',
      });
      expect(approved.data.status).toBe(LISTING_STATUSES.ACTIVE);

      const publicSearch = await mockSearchListings({ limit: 50 });
      expect(publicSearch.data.map((item) => item._id)).toContain('lst_011');
    });

    it('prevents self-deactivation, blocks deactivated users on next call, and lets admin remove reviews', async () => {
      const admin = await loginAs('admin@staykhoj.test');

      await expect(
        mockUpdateUserStatus(admin._id, false),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.FORBIDDEN,
      });

      const deleted = await mockDeleteReview('rev_001');
      expect(deleted.data).toEqual({ deleted: true });

      await mockUpdateUserStatus('u_seeker1', false);

      await expect(
        mockLogin({ email: 'aarav@staykhoj.test', password: 'Password@123' }),
      ).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.ACCOUNT_DEACTIVATED,
      });

      // Re-activate temporarily to issue a token, then deactivate again and verify next API call rejects
      await mockUpdateUserStatus('u_seeker1', true);
      const seekerLogin = await mockLogin({
        email: 'aarav@staykhoj.test',
        password: 'Password@123',
      });
      const seekerToken = seekerLogin.data.token;

      await mockUpdateUserStatus('u_seeker1', false);
      currentToken = seekerToken;

      await expect(mockGetMe()).rejects.toMatchObject({
        status: 403,
        code: ERROR_CODES.ACCOUNT_DEACTIVATED,
      });
    });
  });

  describe('failed uploads and expired token handling', () => {
    it('rejects invalid image MIME types, >5 MB files, and >6 total images with UPLOAD_INVALID', async () => {
      await loginAs('ramesh@staykhoj.test');

      const basePayload = {
        title: 'Upload Test PG',
        rent: 7500,
        sharingType: SHARING_TYPES.DOUBLE,
        genderPreference: GENDER_PREFERENCES.ANY,
        food: FOOD_OPTIONS.WITH_MEALS,
        address: 'Sitapura, Jaipur',
        lat: 26.7733,
        lng: 75.8433,
      };

      const badTypeFile = new File(['hello'], 'notes.txt', {
        type: 'text/plain',
      });
      await expect(
        mockCreateListing({ ...basePayload, images: [badTypeFile] }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.UPLOAD_INVALID,
      });

      const hugeFile = new File([new Uint8Array(6 * 1024 * 1024)], 'huge.png', {
        type: 'image/png',
      });
      await expect(
        mockCreateListing({ ...basePayload, images: [hugeFile] }),
      ).rejects.toMatchObject({
        status: 413,
        code: ERROR_CODES.UPLOAD_INVALID,
      });

      const sevenImages = Array.from(
        { length: 7 },
        (_, i) => new File(['img'], `room-${i}.jpg`, { type: 'image/jpeg' }),
      );
      await expect(
        mockCreateListing({ ...basePayload, images: sevenImages }),
      ).rejects.toMatchObject({
        status: 400,
        code: ERROR_CODES.UPLOAD_INVALID,
      });
    });

    it('rejects an expired token with 401 UNAUTHENTICATED', async () => {
      const expiredPayload = btoa(
        JSON.stringify({
          sub: 'u_seeker1',
          role: 'seeker',
          exp: Date.now() - 60_000,
        }),
      );
      currentToken = `mock.${expiredPayload}.sig`;

      await expect(mockGetMe()).rejects.toMatchObject({
        status: 401,
        code: ERROR_CODES.UNAUTHENTICATED,
      });
    });
  });
});
