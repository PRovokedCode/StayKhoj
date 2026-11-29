# StayKhoj V1 — API Contract (frontend ⇄ backend)

**Status: PROPOSED by the frontend. Becomes binding once the backend owner (Harsh) agrees.**
Change this file first, then change the mock and the backend to match. Never change a shape in only one place.

Why this file exists: the backend does not exist yet. The frontend codes and mocks against this contract; the real backend must match it. This file settles everything the V1 plan and synopsis left open.

**Sources:** endpoint names and rules come from the V1 plan (`PLAN`) and the synopsis (`SYNOPSIS`). Anything marked **(decided here)** was not specified in either document and is a proposal made in this file. Items marked **(optional)** can be skipped for V1.

Generated sample payloads from the mock live in `docs/api-samples/`, and an importable Postman collection lives at `docs/StayKhoj.postman_collection.json`.

---

## 1. Conventions

| Topic | Decision |
|---|---|
| Base path | `/api` (frontend sends `VITE_API_BASE_URL` as origin only, e.g. `http://localhost:5000`, and appends full `/api/...` paths) |
| Format | JSON, UTF-8. Listing create/update is `multipart/form-data` (see §5.3). |
| Auth | `Authorization: Bearer <jwt>` on protected endpoints. JWT payload: user id (`sub` or `id`) + `role`, with an expiry. |
| IDs | Strings. Never parse or assume a format (real backend: Mongo ObjectId; mock: readable strings). |
| Dates | ISO 8601 strings (UTC). |
| Money | Whole rupees (integer). |
| Coordinates on the wire | **Requests:** separate `lat` and `lng` numbers. **Responses:** GeoJSON `location: { "type": "Point", "coordinates": [lng, lat] }`. Frontend converts only in `src/utils/geo.js`. **(decided here)** |
| Radius | **Kilometres** (e.g. `1`, `3`, `5`). Backend converts to metres for `$maxDistance`. **(decided here)** |
| Distance in responses | `distanceKm` (number, km, unrounded). Present **only** on `GET /api/listings/near`. **(decided here)** |
| Visibility | Public endpoints return only `status: "active"` listings. |
| Identity | Server derives user, owner and seeker from the JWT / database. Clients never send them. |

### 1.1 Success envelope
```json
{ "success": true, "data": { } }
```
Paginated lists add `meta`:
```json
{
  "success": true,
  "data": [ ],
  "meta": { "page": 1, "limit": 10, "total": 37, "totalPages": 4 }
}
```

### 1.2 Error envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "fields": { "rent": "Monthly rent is required." }
  }
}
```
`fields` is optional and present for field-level validation errors (`fieldName -> message`).

| HTTP | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing/invalid input (incl. bad coordinates, bad enum, bad ObjectId, raw `$` query operators) |
| 401 | `UNAUTHENTICATED` | Missing/invalid/expired JWT |
| 401 | `INVALID_CREDENTIALS` | Login failed. **Generic** — never reveals whether the email exists |
| 403 | `FORBIDDEN` | Wrong role, or not the resource owner (TC4), or admin attempting self-deactivation |
| 403 | `ACCOUNT_DEACTIVATED` | User `isActive` is `false` (on login or any protected call) |
| 404 | `NOT_FOUND` | Resource missing, or non-active listing accessed by someone other than owner/admin |
| 409 | `EMAIL_EXISTS` | Duplicate email on registration (TC2) |
| 409 | `ALREADY_REVIEWED` | Second review by same user on same listing (TC10) |
| 409 | `ALREADY_SHORTLISTED` | Duplicate shortlist add |
| 409 | `LISTING_NOT_ACTIVE` | Shortlist / inquiry / review attempted on a non-active listing |
| 413/400 | `UPLOAD_INVALID` | Unsupported image MIME type, file > 5 MB, or > 6 total images |
| 429 | `RATE_LIMITED` | Login / inquiry rate limit exceeded |
| 500 | `SERVER_ERROR` | Unexpected server error |

### 1.3 Pagination (all list endpoints) **(decided here)**
Query: `page` (1-based integer, default `1`), `limit` (integer, default `10`, max `50`). `GET /api/listings` and `GET /api/listings/near` may be requested by the frontend with `limit=6`. When `total === 0`, `totalPages` is `0` and `data` is `[]`.

### 1.4 Enums and limits
| Name | Values / limit |
|---|---|
| `role` | `seeker`, `owner`, `admin` (public registration allows `seeker`, `owner` only) |
| `sharingType` | `single`, `double`, `triple` |
| `genderPreference` | `boys`, `girls`, `any` |
| `food` | `with meals`, `without meals`, `kitchen` |
| `amenities` | strings; offered in UI: `Wi-Fi`, `AC`, `laundry`, `power backup`, `parking` |
| listing `status` | `pending`, `active`, `rejected` |
| inquiry `status` | `new`, `contacted`, `closed` **(decided here: lowercase)** |
| Images | max **6** per listing; `image/jpeg`, `image/png`, `image/webp`; max **5 MB** each **(decided here)** |
| Text & field limits | title 3–100; description ≤ 2000; inquiry message 1–500; review comment 1–500; name 2–60; phone ≥ 7 chars; password ≥ 8; rent integer > 0; deposit integer ≥ 0 **(decided here)** |
| Rating | integer `1–5` |

---

## 2. Shared object shapes

### User (never includes password or hash)
```json
{
  "_id": "u_owner1",
  "name": "Ramesh Sharma",
  "email": "ramesh@staykhoj.test",
  "phone": "9876500001",
  "role": "owner",
  "isActive": true,
  "createdAt": "2026-09-15T09:00:00.000Z"
}
```

### Listing (full — detail, owner and admin views)
```json
{
  "_id": "lst_001",
  "owner": { "_id": "u_owner1", "name": "Ramesh Sharma", "phone": "9876500001" },
  "title": "Sunrise PG for Boys",
  "description": "Quiet lane, 5 minutes from the main road. No smoking. Fixed meal timings.",
  "rent": 5500,
  "deposit": 5500,
  "sharingType": "double",
  "genderPreference": "boys",
  "food": "with meals",
  "amenities": ["Wi-Fi", "AC", "laundry", "power backup"],
  "images": [
    "https://picsum.photos/seed/lst_001-1/800/600",
    "https://picsum.photos/seed/lst_001-2/800/600"
  ],
  "address": "Sitapura, Jaipur, Rajasthan",
  "location": { "type": "Point", "coordinates": [75.8433, 26.7733] },
  "status": "active",
  "rejectionReason": null,
  "avgRating": 4.5,
  "reviewCount": 2,
  "createdAt": "2026-10-02T10:00:00.000Z",
  "updatedAt": "2026-10-03T10:00:00.000Z"
}
```
- `owner.phone` is included **only** when the request has a valid authenticated user **(decided here; SYNOPSIS: owner contact only for logged-in users)**. Never in list/search results.
- `rejectionReason` is non-null only when `status = "rejected"`, and is non-null **only** when requested by the listing's owner or an admin (`null` otherwise).
- `avgRating` is `0` and `reviewCount` is `0` when there are no reviews (never `null`).

### ListingSummary (cards, search, shortlist, compare)
Same as `Listing` but **without** `description` and `updatedAt`, `owner` reduced to `{ "_id", "name" }` (no `phone`), and `distanceKm` added on `GET /api/listings/near`:
```json
{
  "_id": "lst_001",
  "owner": { "_id": "u_owner1", "name": "Ramesh Sharma" },
  "title": "Sunrise PG for Boys",
  "rent": 5500,
  "deposit": 5500,
  "sharingType": "double",
  "genderPreference": "boys",
  "food": "with meals",
  "amenities": ["Wi-Fi", "AC", "laundry", "power backup"],
  "images": ["https://picsum.photos/seed/lst_001-1/800/600"],
  "address": "Sitapura, Jaipur, Rajasthan",
  "location": { "type": "Point", "coordinates": [75.8433, 26.7733] },
  "status": "active",
  "avgRating": 4.5,
  "reviewCount": 2,
  "createdAt": "2026-10-02T10:00:00.000Z",
  "distanceKm": 0.78
}
```

### Review
```json
{
  "_id": "rev_001",
  "listing": "lst_001",
  "user": { "_id": "u_seeker1", "name": "Aarav Mehta" },
  "rating": 4,
  "comment": "Good food and clean rooms.",
  "createdAt": "2026-10-20T10:00:00.000Z",
  "updatedAt": "2026-10-20T10:00:00.000Z"
}
```

### Inquiry
```json
{
  "_id": "inq_001",
  "listing": { "_id": "lst_001", "title": "Sunrise PG for Boys" },
  "seeker": {
    "_id": "u_seeker1",
    "name": "Aarav Mehta",
    "email": "aarav@staykhoj.test",
    "phone": "9876500011"
  },
  "owner": { "_id": "u_owner1", "name": "Ramesh Sharma" },
  "message": "Is a double room available from 1 December?",
  "status": "new",
  "createdAt": "2026-11-01T10:00:00.000Z",
  "updatedAt": "2026-11-01T10:00:00.000Z"
}
```
- `seeker.email` and `seeker.phone` are returned **only** in `GET /api/inquiries/received` and `PATCH /api/inquiries/:id/status` (to the owner of that listing). In `POST /api/inquiries` and `GET /api/inquiries/sent`, `seeker` contains `{ "_id", "name" }` and `owner` contains `{ "_id", "name" }` only.

---

## 3. Auth & profile

### POST `/api/auth/register` — Public
- **Request:**
```json
{
  "name": "Vikram Rao",
  "email": "vikram@staykhoj.test",
  "phone": "9876543210",
  "password": "Password@123",
  "role": "owner"
}
```
- **201 Created:**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "u_101",
      "name": "Vikram Rao",
      "email": "vikram@staykhoj.test",
      "phone": "9876543210",
      "role": "owner",
      "isActive": true,
      "createdAt": "2026-11-29T07:00:00.000Z"
    }
  }
}
```
- **Errors:** `400 VALIDATION_ERROR` (incl. `role: "admin"`), `409 EMAIL_EXISTS`.
- Register does **not** log the user in; the frontend redirects to `/login`.

### POST `/api/auth/login` — Public — rate limited
- **Request:**
```json
{
  "email": "ramesh@staykhoj.test",
  "password": "Password@123"
}
```
- **200 OK:**
```json
{
  "success": true,
  "data": {
    "token": "<jwt>",
    "user": {
      "_id": "u_owner1",
      "name": "Ramesh Sharma",
      "email": "ramesh@staykhoj.test",
      "phone": "9876500001",
      "role": "owner",
      "isActive": true,
      "createdAt": "2026-09-15T09:00:00.000Z"
    }
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DEACTIVATED`, `429 RATE_LIMITED`.

### GET `/api/users/me` — Logged in
- **200 OK:** `{ "success": true, "data": User }`
- **Errors:** `401 UNAUTHENTICATED`, `403 ACCOUNT_DEACTIVATED`.

### PATCH `/api/users/me` — Logged in
- **Request (any subset of `name`, `phone`; email and role are not editable):**
```json
{ "name": "Ramesh K. Sharma", "phone": "9876500099" }
```
- **200 OK:** `{ "success": true, "data": User }`
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 ACCOUNT_DEACTIVATED`.

---

## 4. Listing search (public)

### GET `/api/listings`
Non-geographic search of `status: "active"` listings. Default sort: `rent_asc`.
- **Example:** `GET /api/listings?minRent=4000&maxRent=7000&sharingType=double&genderPreference=boys&sort=rent_asc&page=1&limit=6`
- **200 OK:** `{ "success": true, "data": [ ListingSummary, ... ], "meta": { "page": 1, "limit": 6, "total": 4, "totalPages": 1 } }`

### GET `/api/listings/near`
Geographic proximity search of `status: "active"` listings. Same filters as above plus required `lat`, `lng`, optional `radius` (km, default `3`, allowed `0.5–25`). Default sort: `distance`. Each item includes `distanceKm`. Empty matches return `200` with `data: []` and `meta: { "page": 1, "limit": 6, "total": 0, "totalPages": 0 }`.
- **Example:** `GET /api/listings/near?lat=26.7733&lng=75.8433&radius=3&sort=distance&page=1&limit=6`
- **200 OK:** `{ "success": true, "data": [ ListingSummaryWithDistance, ... ], "meta": { "page": 1, "limit": 6, "total": 2, "totalPages": 1 } }`

**Query parameters (both endpoints) — all optional unless noted:**

| Param | Type | Notes |
|---|---|---|
| `lat`, `lng` | number | **Required on `/near`.** `lat` `-90..90`, `lng` `-180..180`, else `400 VALIDATION_ERROR` |
| `radius` | number (km) | `/near` only; `0.5–25` |
| `minRent`, `maxRent` | number | inclusive, `>= 0`; `minRent <= maxRent` |
| `sharingType` | enum | single value (`single`, `double`, `triple`) |
| `genderPreference` | enum | `boys` → matches `boys` **and** `any`; `girls` → matches `girls` **and** `any`; `any` → matches strictly `any` |
| `food` | enum | single value (`with meals`, `without meals`, `kitchen`) |
| `amenities` | comma-separated string | e.g. `Wi-Fi,AC`; listing must contain **all** |
| `sort` | enum | `distance` (`/near` only; rejected with `400` on `/listings`), `rent_asc`, `rent_desc`, `rating` (highest first). |
| `page`, `limit` | integer | §1.3 |

Unknown query params are ignored. Raw operator objects/keys (e.g. `rent[$gt]`) are rejected with `400 VALIDATION_ERROR`.

### GET `/api/listings/:id` — Public (role-aware visibility)
- **200 OK:** `{ "success": true, "data": Listing }` (`owner.phone` included only when authenticated; active only unless caller is the listing's owner or an `admin`).
- **Errors:** `404 NOT_FOUND` (missing, or non-active listing when caller is public/seeker/another owner), `400 VALIDATION_ERROR` (malformed ID if applicable).

### GET `/api/listings/:id/reviews` — Public **(decided here)**
- **200 OK:** `{ "success": true, "data": [ Review, ... ], "meta": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 } }` (newest first).
- **Errors:** `404 NOT_FOUND` (listing missing or non-active unless owner/admin).

---

## 5. Listings — owner

All endpoints in §5 require `role === "owner"` (`403 FORBIDDEN` for seeker/admin).

### 5.1 GET `/api/listings/mine` — Owner
Paginated `data: Listing[]` for the caller's own listings across **all statuses**, newest first, including `rejectionReason` when rejected. Optional `?status=pending|active|rejected`.
- **200 OK:** `{ "success": true, "data": [ Listing, ... ], "meta": { ... } }`
- **Errors:** `400 VALIDATION_ERROR` (invalid `status`), `401 UNAUTHENTICATED`, `403 FORBIDDEN`.

### 5.2 DELETE `/api/listings/:id` — Owner (own)
Deletes listing plus dependent shortlists/reviews/inquiries (or cascades cleanly).
- **200 OK:** `{ "success": true, "data": { "deleted": true } }`
- **Errors:** `401 UNAUTHENTICATED`, `403 FORBIDDEN` (not own listing / wrong role), `404 NOT_FOUND`.

### 5.3 POST `/api/listings` and PUT `/api/listings/:id` — Owner (own for PUT)
`multipart/form-data` **(decided here)**:

| Part | Type | Notes |
|---|---|---|
| `title`, `description`, `rent`, `deposit`, `sharingType`, `genderPreference`, `food`, `address` | text | `title`, `rent`, `sharingType`, `genderPreference`, `food`, `address` required (TC5). `deposit` defaults to `0`. |
| `amenities` | text, repeated or comma-separated | Optional; if omitted on `PUT`, amenities clear to `[]` |
| `lat`, `lng` | text numbers | Required. Backend builds `{ type: "Point", coordinates: [Number(lng), Number(lat)] }` |
| `images` | file, repeated (max 6 total) | New uploaded files (`jpeg`, `png`, `webp`, max 5 MB each) |
| `keepImages` | text, repeated | `PUT` only: URLs of existing images to keep; omitted URLs are removed; `keepImages.length + images.length <= 6` |

- `POST` → `201`, `{ "success": true, "data": Listing }` with `status: "pending"`.
- `PUT` → `200`, `{ "success": true, "data": Listing }`. Any edit sets `status` back to `"pending"` and clears `rejectionReason: null` **(decided here: simplest predictable moderation rule)**.
- **Errors:** `400 VALIDATION_ERROR` (with `fields`), `400`/`413 UPLOAD_INVALID`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND` (`PUT` only).

---

## 6. Shortlist — Seeker

All endpoints in §6 require `role === "seeker"`.

| Method & path | Success | Errors |
|---|---|---|
| `POST /api/shortlist/:listingId` | `201`: `{ "success": true, "data": { "listingId": "lst_001" } }` | `401`, `403`, `404 NOT_FOUND`, `409 LISTING_NOT_ACTIVE`, `409 ALREADY_SHORTLISTED` |
| `GET /api/shortlist` | `200`: `{ "success": true, "data": [ { "_id": "sl_001", "createdAt": "...", "listing": ListingSummary } ], "meta": { ... } }` (non-active listings omitted, newest first) | `401`, `403` |
| `DELETE /api/shortlist/:listingId` | `200`: `{ "success": true, "data": { "removed": true } }` (idempotent) | `401`, `403` |

---

## 7. Inquiries

### POST `/api/inquiries` — Seeker, rate limited
- **Request:** `{ "listingId": "lst_001", "message": "Is a double room available?" }`
- **201 Created:** `{ "success": true, "data": Inquiry }` (with `status: "new"`, `seeker: { _id, name }`)
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403`, `404 NOT_FOUND`, `409 LISTING_NOT_ACTIVE`, `429 RATE_LIMITED`.

### GET `/api/inquiries/sent` — Seeker
Paginated `Inquiry[]`, newest first (`seeker: { _id, name }`).

### GET `/api/inquiries/received` — Owner
Paginated `Inquiry[]` for the caller's own listings, newest first, including `seeker.email` and `seeker.phone`. Optional `?status=new|contacted|closed`.
- **Errors:** `400 VALIDATION_ERROR` (invalid `status`), `401`, `403`.

### PATCH `/api/inquiries/:id/status` — Owner (of that listing)
- **Request:** `{ "status": "contacted" }` (`"new" | "contacted" | "closed"`)
- **200 OK:** `{ "success": true, "data": Inquiry }` (with seeker contact details)
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403 FORBIDDEN` (not listing owner), `404 NOT_FOUND`.

V1 inquiries are stored messages with a status. There is no chat and no reply endpoint.

---

## 8. Reviews

Reviews are user-submitted and **not** verified-stay reviews. Every create/edit/delete recalculates the listing's `avgRating` and `reviewCount`.

### POST `/api/reviews` — Seeker
- **Request:** `{ "listingId": "lst_001", "rating": 4, "comment": "Good rooms." }`
- **201 Created:** `{ "success": true, "data": Review }`
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403`, `404 NOT_FOUND`, `409 LISTING_NOT_ACTIVE`, `409 ALREADY_REVIEWED`.

### PATCH `/api/reviews/:id` — Seeker (own) **(decided here)**
- **Request (partial `rating` / `comment`):** `{ "rating": 5, "comment": "Updated comment." }`
- **200 OK:** `{ "success": true, "data": Review }`
- **Errors:** `400 VALIDATION_ERROR`, `401`, `403 FORBIDDEN`, `404 NOT_FOUND`.

### DELETE `/api/reviews/:id` — Seeker (own) or Admin **(decided here)**
- **200 OK:** `{ "success": true, "data": { "deleted": true } }`
- **Errors:** `401`, `403 FORBIDDEN`, `404 NOT_FOUND`.

---

## 9. Admin — all require role `admin`

| Method & path | Request / Query | Response & Errors |
|---|---|---|
| `GET /api/admin/overview` | — | `200`: `{ "success": true, "data": { "totalUsers": 5, "owners": 2, "seekers": 2, "totalListings": 12, "activeListings": 9, "pendingListings": 2 } }` |
| `GET /api/admin/listings/pending` | `?page=1&limit=10` | `200`: paginated `Listing[]` (full shape, oldest `createdAt` first, incl. `owner.phone`) |
| `GET /api/admin/listings` | `?status=active\|rejected\|pending&page=1&limit=10` | `200`: paginated `Listing[]` (newest `createdAt` first). `400 VALIDATION_ERROR` on invalid `status` |
| `PATCH /api/admin/listings/:id/review` | `{ "decision": "approve" }` or `{ "decision": "reject", "reason": "..." }` | `200`: `{ "success": true, "data": Listing }`. `reason` required on `reject` (`400 VALIDATION_ERROR`). `404 NOT_FOUND` |
| `GET /api/admin/users` | `?role=seeker\|owner\|admin&isActive=true\|false&page=1&limit=10` | `200`: paginated `User[]`. `400 VALIDATION_ERROR` on invalid params |
| `PATCH /api/admin/users/:id/status` | `{ "isActive": false }` | `200`: `{ "success": true, "data": User }`. Self-deactivation rejected with `403 FORBIDDEN`. `400 VALIDATION_ERROR`, `404 NOT_FOUND` |

**Reports — deferred (optional).** PLAN lists "reported content" as an open team decision. **Not part of this contract.** The frontend does not build a reporting UI until a `reports` endpoint is added here.

---

## 10. Environment variables (frontend)

Documented in `frontend/.env.example`:

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | When `VITE_USE_MOCK=false` | `http://localhost:5000` | Backend **origin only** (no trailing slash, no `/api`). |
| `VITE_USE_MOCK` | Yes | `true` / `false` | Switches `src/api/*` between mock handlers and Axios HTTP calls. |
| `VITE_MOCK_DELAY_MS` | Optional (mock only) | `300` | Overrides simulated latency (`0` in unit tests). |
| `VITE_MOCK_ERROR_RATE` | Optional (mock only) | `0` | Injects simulated `500 SERVER_ERROR` responses (`0..1` or `"true"` for `0.2`). |

---

## 11. Notes for the backend developer

1. **Express route ordering:** Register `/api/listings/mine` and `/api/listings/near` **before** `/api/listings/:id`, and `/api/admin/listings/pending` **before** `/api/admin/listings/:id/review` (otherwise Express treats `"mine"`, `"near"`, or `"pending"` as `:id`).
2. **MongoDB `2dsphere` index & coordinates:** Create a `2dsphere` index on `Listing.location` (`{ type: 'Point', coordinates: [lng, lat] }`). GeoJSON stores `[longitude, latitude]`, while search queries and `POST`/`PUT` listing payloads send `lat` and `lng` separately. Compute or return `distanceKm` in **kilometres** on `GET /api/listings/near` (`$geoNear` with `distanceMultiplier: 0.001` from metres, `$maxDistance: radius * 1000`).
3. **Server-enforced authorization & invariants:**
   - **Never trust `ownerId`/`seekerId`/`userId` from request bodies** — always read user ID and role from the verified JWT.
   - **Auth middleware on every protected call** must verify `user.isActive === true`; deactivated users must get `403 ACCOUNT_DEACTIVATED` on both `/api/auth/login` and any subsequent protected API call (so the frontend logs them out immediately).
   - **Public visibility:** `GET /api/listings`, `GET /api/listings/near`, and `GET /api/listings/:id` (for public/seeker/non-owner callers) must only expose `status: "active"`. `owner.phone` is omitted from public list results and included on `GET /api/listings/:id` only when authenticated.
   - **Re-pending on edit:** Any `PUT /api/listings/:id` resets `status: "pending"` and `rejectionReason: null`.
   - **One review per user per listing:** Enforce a unique compound index `{ listing: 1, user: 1 }` on `Review`, return `409 ALREADY_REVIEWED` on duplicates, reject reviews/shortlists/inquiries on non-active listings (`409 LISTING_NOT_ACTIVE`), and recalculate `Listing.avgRating` + `Listing.reviewCount` on review create/edit/delete.
   - **Admin self-protection:** Reject `PATCH /api/admin/users/:id/status` with `403 FORBIDDEN` when `id === req.user._id`.
4. **Multipart uploads (`POST` & `PUT /api/listings`):**
   - Frontend uses `FormData` with repeated `images` (`File`), repeated `keepImages` (`string` URLs on `PUT`), and repeated or comma-separated `amenities`.
   - With Multer/Express, single-item repeated fields (`keepImages` or `amenities` with 1 item) arrive as a plain string while multiple items arrive as `string[]` — normalize `Array.isArray(v) ? v : v ? [v] : []`.
   - Enforce `image/jpeg`, `image/png`, `image/webp`, max `5 MB` per file, and `keepImages.length + newFiles.length <= 6`, returning `400` or `413` with code `UPLOAD_INVALID`.
   - Note: Frontend does **not** manually set `Content-Type` header on `FormData` requests (lets browser set the multipart boundary).
5. **Rate limiting & query hygiene:**
   - Apply rate limiting (`429 RATE_LIMITED`) to `POST /api/auth/login` and `POST /api/inquiries`.
   - Reject nested query objects / Mongo `$` operators (e.g. `rent[$gt]=1000`) with `400 VALIDATION_ERROR`.
6. **CORS:** Allow the deployed frontend origin (and `http://localhost:5173` / `5174` in dev), methods `GET,POST,PUT,PATCH,DELETE,OPTIONS`, and headers `Authorization,Content-Type`.

---

## 12. Traceability to the docs

| Contract area | PLAN | SYNOPSIS |
|---|---|---|
| Auth/profile | §3.1 | §7.1, Table 6 |
| Listings | §3.2 | §7.2, Table 8 |
| Search / filters / sort / pagination | §3.3, §3.4 | §7.3, §7.4, §9.4 |
| Shortlist | §3.5 | §7.5 |
| Inquiries | §3.7 | §7.5 |
| Reviews | §3.8 | §7.6 |
| Admin | §3.9 | §7.7 |

Where PLAN and SYNOPSIS paths differed, PLAN's were used: `POST /api/shortlist/:listingId`, `PATCH /api/admin/listings/:id/review`, `PATCH /api/admin/users/:id/status`.

---

## 13. API samples & Postman collection

- Mock-generated HTTP JSON wire samples (success + error cases): `docs/api-samples/`
- Postman Collection (v2.1): `docs/StayKhoj.postman_collection.json`
