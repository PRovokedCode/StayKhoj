# StayKhoj V1 — API Contract (frontend ⇄ backend)

**Status: PROPOSED by the frontend. Becomes binding once the backend owner (Harsh) agrees.**
Change this file first, then change the mock and the backend to match. Never change a shape in only one place.

Why this file exists: the backend is not built yet. The frontend codes and mocks against this contract; the real backend must match it. This file settles everything the V1 plan and synopsis left open.

**Sources:** endpoint names and rules come from the V1 plan (`PLAN`) and the synopsis (`SYNOPSIS`). Anything marked **(decided here)** was not specified in either document and is a proposal made in this file. Items marked **(optional)** can be skipped for V1.

---

## 1. Conventions

| Topic | Decision |
|---|---|
| Base path | `/api` |
| Format | JSON, UTF-8. Listing create/update is `multipart/form-data` (see §5.3). |
| Auth | `Authorization: Bearer <jwt>` on protected endpoints. JWT payload: user id + role, with an expiry. |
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
{ "success": true, "data": [ ], "meta": { "page": 1, "limit": 10, "total": 37, "totalPages": 4 } }
```

### 1.2 Error envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "fields": { "rent": "Rent is required" }
  }
}
```
`fields` is present only for validation errors (field name → message).

| HTTP | `error.code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing/invalid input (incl. bad coordinates, bad enum, bad ObjectId) |
| 401 | `UNAUTHENTICATED` | Missing/invalid/expired token |
| 401 | `INVALID_CREDENTIALS` | Login failed. **Generic** — never reveals whether the email exists |
| 403 | `FORBIDDEN` | Wrong role, or not the resource owner (TC4) |
| 403 | `ACCOUNT_DEACTIVATED` | `isActive` is false |
| 404 | `NOT_FOUND` | Resource missing, or listing not visible to this user |
| 409 | `EMAIL_EXISTS` | Duplicate registration (TC2) |
| 409 | `ALREADY_REVIEWED` | Second review by same user on same listing (TC10) |
| 409 | `ALREADY_SHORTLISTED` | Duplicate save |
| 409 | `LISTING_NOT_ACTIVE` | Shortlist/inquiry/review on a non-active listing |
| 413/400 | `UPLOAD_INVALID` | Wrong file type, too big, too many files |
| 429 | `RATE_LIMITED` | Login/inquiry rate limits |
| 500 | `SERVER_ERROR` | Unexpected |

### 1.3 Pagination (all list endpoints) **(decided here)**
Query: `page` (1-based, default 1), `limit` (default 10, max 50). Response `meta` as above.

### 1.4 Enums and limits
| Name | Values / limit |
|---|---|
| `role` | `seeker`, `owner`, `admin` (public registration: `seeker`, `owner` only) |
| `sharingType` | `single`, `double`, `triple` |
| `genderPreference` | `boys`, `girls`, `any` |
| `food` | `with meals`, `without meals`, `kitchen` |
| `amenities` | strings; offered in UI: `Wi-Fi`, `AC`, `laundry`, `power backup`, `parking` |
| listing `status` | `pending`, `active`, `rejected` |
| inquiry `status` | `new`, `contacted`, `closed` **(decided here: lowercase)** |
| Images | max **6** per listing; `image/jpeg`, `image/png`, `image/webp`; max **5 MB** each **(decided here)** |
| Text limits | title 3–100; description ≤ 2000; inquiry message 1–500; review comment 1–500; name 2–60; password ≥ 8 **(decided here)** |
| Rating | integer 1–5 |

---

## 2. Shared object shapes

### User (never includes password or hash)
```json
{ "_id": "u_owner1", "name": "Ramesh Sharma", "email": "ramesh@example.com", "phone": "9876500001",
  "role": "owner", "isActive": true, "createdAt": "2026-10-01T09:00:00.000Z" }
```

### Listing (full — detail, owner and admin views)
```json
{
  "_id": "lst_001",
  "owner": { "_id": "u_owner1", "name": "Ramesh Sharma" },
  "title": "Sunrise PG for Boys",
  "description": "Quiet lane, 5 min walk from the main road. No smoking.",
  "rent": 5500,
  "deposit": 5500,
  "sharingType": "double",
  "genderPreference": "boys",
  "food": "with meals",
  "amenities": ["Wi-Fi", "AC", "laundry", "power backup"],
  "images": ["https://example.com/a.jpg"],
  "address": "Sitapura Industrial Area, Jaipur, Rajasthan",
  "location": { "type": "Point", "coordinates": [75.8433, 26.7733] },
  "status": "active",
  "rejectionReason": null,
  "avgRating": 4.3,
  "reviewCount": 2,
  "createdAt": "2026-10-02T10:00:00.000Z",
  "updatedAt": "2026-10-05T10:00:00.000Z"
}
```
- `owner.phone` is included **only** when the request is authenticated **(decided here; SYNOPSIS: owner contact only for logged-in users)**. Never in list/search results.
- `rejectionReason` is non-null only when `status = "rejected"`, and only shown to the owner and admins.
- `avgRating` is `0` and `reviewCount` is `0` when there are no reviews (never `null`).

### ListingSummary (cards, search, shortlist, compare)
Same as Listing but **without** `description` and `updatedAt`, `owner` reduced to `{ "_id", "name" }`, and `distanceKm` added on `/near`:
```json
{ "_id": "lst_001", "title": "...", "rent": 5500, "deposit": 5500, "sharingType": "double",
  "genderPreference": "boys", "food": "with meals", "amenities": ["Wi-Fi"], "images": ["..."],
  "address": "...", "location": { "type": "Point", "coordinates": [75.8433, 26.7733] },
  "status": "active", "avgRating": 4.3, "reviewCount": 2, "distanceKm": 0.8 }
```

### Review
```json
{ "_id": "rev_001", "listing": "lst_001", "user": { "_id": "u_seeker1", "name": "Aarav Mehta" },
  "rating": 4, "comment": "Good food and clean rooms.",
  "createdAt": "2026-10-10T10:00:00.000Z", "updatedAt": "2026-10-10T10:00:00.000Z" }
```

### Inquiry
```json
{ "_id": "inq_001",
  "listing": { "_id": "lst_001", "title": "Sunrise PG for Boys" },
  "seeker": { "_id": "u_seeker1", "name": "Aarav Mehta", "email": "aarav@example.com", "phone": "9876500011" },
  "owner": { "_id": "u_owner1", "name": "Ramesh Sharma" },
  "message": "Is a double room available from 1 December?",
  "status": "new",
  "createdAt": "2026-10-12T10:00:00.000Z", "updatedAt": "2026-10-12T10:00:00.000Z" }
```
- `seeker.email` and `seeker.phone` are returned **only** to the owner of that listing. In `GET /api/inquiries/sent` the seeker sees only their own inquiries, and `owner` has `{ _id, name }` only.

---

## 3. Auth & profile

### POST `/api/auth/register` — Public
Request:
```json
{ "name": "Aarav Mehta", "email": "aarav@example.com", "phone": "9876500011", "password": "Password@123", "role": "seeker" }
```
`201` → `{ "success": true, "data": { "user": User } }`
Errors: `400 VALIDATION_ERROR` (incl. `role: "admin"`), `409 EMAIL_EXISTS`.
Register does **not** log the user in; the frontend sends them to login.

### POST `/api/auth/login` — Public — rate limited
Request: `{ "email": "...", "password": "..." }`
`200` → `{ "success": true, "data": { "token": "<jwt>", "user": User } }`
Errors: `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DEACTIVATED`, `429 RATE_LIMITED`.

### GET `/api/users/me` — Logged in
`200` → `{ "success": true, "data": User }`

### PATCH `/api/users/me` — Logged in
Request (any subset): `{ "name": "...", "phone": "..." }` — email and role are not editable **(decided here)**.
`200` → `{ "success": true, "data": User }`

---

## 4. Listing search (public)

### GET `/api/listings`
Non-geographic search of active listings.

### GET `/api/listings/near`
Same filters plus required `lat`, `lng`; optional `radius` (km, default 3, allowed 0.5–25). Default sort `distance`. Each item includes `distanceKm`. A search with no matches returns `200` with `data: []` (not an error).

**Query parameters (both endpoints) — all optional unless noted:**

| Param | Type | Notes |
|---|---|---|
| `lat`, `lng` | number | **Required on `/near`.** lat −90..90, lng −180..180, else `400` |
| `radius` | number (km) | `/near` only |
| `minRent`, `maxRent` | integer | inclusive; `minRent ≤ maxRent` |
| `sharingType` | enum | single value |
| `genderPreference` | enum | `boys` → boys **and** any; `girls` → girls **and** any; `any` → only any (matches SYNOPSIS 9.4 sample query) |
| `food` | enum | single value |
| `amenities` | comma-separated string | e.g. `Wi-Fi,AC`; listing must contain **all** |
| `sort` | enum | `distance` (`/near` only), `rent_asc`, `rent_desc`, `rating` (highest first). Default: `distance` on `/near`, `rent_asc` on `/listings` |
| `page`, `limit` | integer | §1.3 |

Unknown params are ignored. Raw operators (e.g. `rent[$gt]`) are rejected with `400`. Response: `data: ListingSummary[]` + `meta`.

### GET `/api/listings/:id` — Public
`200` → `data: Listing` (active only; `404 NOT_FOUND` otherwise, unless caller is the owner or an admin).

### GET `/api/listings/:id/reviews` — Public **(decided here)**
Paginated `data: Review[]`, newest first.

---

## 5. Listings — owner

### 5.1 GET `/api/listings/mine` — Owner
Paginated `data: Listing[]` for the caller's own listings, **all statuses**, including `rejectionReason`. Optional `?status=pending|active|rejected`.

### 5.2 DELETE `/api/listings/:id` — Owner (own)
`200` → `{ "success": true, "data": { "deleted": true } }`. Not own → `403 FORBIDDEN`.

### 5.3 POST `/api/listings` and PUT `/api/listings/:id` — Owner (own for PUT)
`multipart/form-data` **(decided here)**:

| Part | Type | Notes |
|---|---|---|
| `title`, `description`, `rent`, `deposit`, `sharingType`, `genderPreference`, `food`, `address` | text | `title`, `rent` required (TC5) |
| `amenities` | text, repeated or comma-separated | |
| `lat`, `lng` | text numbers | Required. Backend builds the GeoJSON `[lng, lat]` |
| `images` | file, repeated (max 6 total) | new files |
| `keepImages` | text, repeated | PUT only: URLs of existing images to keep; omitted URLs are removed |

- `POST` → `201`, `data: Listing`, `status: "pending"`.
- `PUT` → `200`, `data: Listing`. Material changes (any field edit or image change) set `status` back to `"pending"` and clear `rejectionReason` **(decided here: any edit returns to pending — simplest rule for the UI to explain)**.
- Errors: `400 VALIDATION_ERROR` (with `fields`), `400/413 UPLOAD_INVALID`, `403 FORBIDDEN`.

---

## 6. Shortlist — Seeker

| Method & path | Result |
|---|---|
| `POST /api/shortlist/:listingId` | `201`, `data: { "listingId": "..." }`. `409 ALREADY_SHORTLISTED`, `409 LISTING_NOT_ACTIVE` |
| `GET /api/shortlist` | paginated `data: [ { "_id", "createdAt", "listing": ListingSummary } ]`. Listings that are no longer active are omitted |
| `DELETE /api/shortlist/:listingId` | `200`, `data: { "removed": true }` (idempotent) |

---

## 7. Inquiries

| Method & path | Who | Notes |
|---|---|---|
| `POST /api/inquiries` | Seeker, rate limited | Body: `{ "listingId": "...", "message": "..." }`. `201`, `data: Inquiry`. `409 LISTING_NOT_ACTIVE`, `429 RATE_LIMITED` |
| `GET /api/inquiries/sent` | Seeker | paginated `Inquiry[]`, newest first |
| `GET /api/inquiries/received` | Owner | paginated `Inquiry[]` for the caller's own listings. Optional `?status=` |
| `PATCH /api/inquiries/:id/status` | Owner (of that listing) | Body: `{ "status": "contacted" }` (`new`/`contacted`/`closed`). `200`, `data: Inquiry` |

V1 inquiries are stored messages with a status. There is no chat and no reply endpoint.

---

## 8. Reviews

| Method & path | Who | Notes |
|---|---|---|
| `POST /api/reviews` | Seeker | Body: `{ "listingId": "...", "rating": 4, "comment": "..." }`. `201`, `data: Review`. `409 ALREADY_REVIEWED`. Updates the listing's `avgRating` / `reviewCount` |
| `PATCH /api/reviews/:id` | Seeker (own) | Body: `{ "rating"?, "comment"? }`. `200`, `data: Review` **(decided here)** |
| `DELETE /api/reviews/:id` | Seeker (own) or Admin | `200`, `data: { "deleted": true }`. Recalculates the average **(decided here)** |

Reviews are user-submitted and **not** verified-stay reviews.

---

## 9. Admin — all require role `admin`

| Method & path | Notes |
|---|---|
| `GET /api/admin/listings/pending` | paginated `Listing[]` (full shape), oldest first |
| `GET /api/admin/listings?status=active\|rejected\|pending` | paginated `Listing[]` **(decided here)** |
| `PATCH /api/admin/listings/:id/review` | Body: `{ "decision": "approve" }` or `{ "decision": "reject", "reason": "Photos do not match the address" }`. `reason` required on reject. `200`, `data: Listing` with new `status` |
| `GET /api/admin/users` | paginated `User[]`. Optional `?role=&isActive=` |
| `PATCH /api/admin/users/:id/status` | Body: `{ "isActive": false }`. `200`, `data: User`. An admin cannot deactivate themselves (`403 FORBIDDEN`) |
| `GET /api/admin/overview` | `data: { "totalUsers", "owners", "seekers", "totalListings", "activeListings", "pendingListings" }` (integers) |

**Reports — deferred (optional).** PLAN lists "reported content" as an open team decision. **Not part of this contract.** The frontend does not build a reporting UI until a `reports` endpoint is added here.

---

## 10. Traceability to the docs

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
