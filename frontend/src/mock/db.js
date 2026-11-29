// MOCK
import seedData from './seed.json' with { type: 'json' };

const STORAGE_KEY = 'staykhoj_mock_db_v1';

let memoryDb = null;

function buildInitialDb() {
  const cloned = JSON.parse(JSON.stringify(seedData));
  return {
    users: cloned.users || [],
    listings: cloned.listings || [],
    reviews: cloned.reviews || [],
    inquiries: cloned.inquiries || [],
    shortlists: cloned.shortlists || [],
    passwords: {},
    mockPassword: cloned.mockPassword || 'Password@123',
    seq: 100,
  };
}

function hasLocalStorage() {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.localStorage !== 'undefined'
    );
  } catch {
    return false;
  }
}

function loadFromStorage() {
  if (!hasLocalStorage()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.listings)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveDb(db = memoryDb) {
  if (!db) {
    return;
  }
  memoryDb = db;
  if (!hasLocalStorage()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in mock mode
  }
}

export function getDb() {
  if (memoryDb) {
    return memoryDb;
  }
  const stored = loadFromStorage();
  if (stored) {
    memoryDb = stored;
    return memoryDb;
  }
  memoryDb = buildInitialDb();
  saveDb(memoryDb);
  return memoryDb;
}

export function resetDb() {
  memoryDb = buildInitialDb();
  saveDb(memoryDb);
  return memoryDb;
}

export function nextId(prefix) {
  const db = getDb();
  db.seq = (db.seq || 100) + 1;
  saveDb(db);
  return `${prefix}_${String(db.seq).padStart(3, '0')}`;
}

export function recalculateListingRatings(listingId) {
  const db = getDb();
  const listing = db.listings.find((item) => item._id === listingId);
  if (!listing) {
    return;
  }

  const listingReviews = db.reviews.filter((rev) => rev.listing === listingId);
  listing.reviewCount = listingReviews.length;

  if (listingReviews.length === 0) {
    listing.avgRating = 0;
  } else {
    const sum = listingReviews.reduce(
      (acc, rev) => acc + Number(rev.rating || 0),
      0,
    );
    listing.avgRating = Number((sum / listingReviews.length).toFixed(1));
  }

  saveDb(db);
}
