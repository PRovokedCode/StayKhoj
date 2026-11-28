# StayKhoj V1 — Frontend Specification (for AI coding agents)

> **Read this entire file before writing any code.** It is derived only from two project documents:
> 1. `StayKhoj_V1_Minor_Project_Detailed_Plan.docx` → called **PLAN** below (newer, more detailed)
> 2. `StayKhoj Synopsis` PDF (Divyam Kumar Barik, Harsh Singhal) → called **SYNOPSIS** below
>
> Visual styling (colors, fonts, spacing, component look) lives in `DESIGN.md`. This file covers **what to build and how it behaves**, not how it looks. If the two files disagree on *appearance*, `DESIGN.md` wins. If they disagree on *behavior or scope*, this file wins.
>
> **API and data shapes live in `API_CONTRACT.md`.** The backend does not exist yet; the frontend is built against that contract plus a mock (`src/mock/`), switched by `VITE_USE_MOCK`. Wherever this file's §8 (API), §9 (data shapes) or §13 (open questions) differ from `API_CONTRACT.md`, **the contract wins**. Items tagged `[OPEN]` below that the contract now decides (radius unit = km, `distanceKm`, response envelope, error codes, pagination, sort values, filter param names, inquiry status casing = lowercase, review endpoints, admin listing endpoints, upload limits) are **no longer open**. Build order is in `TASKS.md`.

---

## 0. Rules for the agent (anti-hallucination contract)

1. **Do not invent features, endpoints, fields, pages, or libraries.** If something is not in this file, it does not exist. Ask the human, or leave a clearly marked `// TODO(open-question): ...` and move on.
2. **Every statement here carries a provenance tag.** Trust them in this order:
   - `[DOC]` — stated directly in PLAN and/or SYNOPSIS. Treat as fact.
   - `[DERIVED]` — not stated verbatim, but is the minimal frontend consequence of a `[DOC]` item (e.g. a route name for a documented screen). Safe to build; easy to rename.
   - `[OPEN]` — the documents do not decide this. **Do not guess silently.** Use the stated default only if one is given, isolate it in one place (config/constant/adapter) so it can be changed in one edit, and list it in your final report to the human.
3. **The backend is the authority.** Role and ownership checks happen on the server. Frontend route guards are UX only. Never rely on hiding a button for security.
4. **Never send client-trusted identity.** Do not send `ownerId`, `seekerId`, or `role` to "tell" the server who the user is for listings, inquiries, shortlists or reviews. The server derives them from the JWT. `[DOC]`
5. **Never send raw MongoDB operators or query objects** from the client (no `$near`, `$gte`, JSON-encoded filters). Send plain, allowlisted query parameters only. `[DOC]`
6. **One API layer.** All HTTP goes through a single Axios instance + per-resource modules (see §11). No `fetch`/`axios` calls inside components. Each module serves either the mock or the real backend depending on `VITE_USE_MOCK`; both must return the exact shapes in `API_CONTRACT.md`. Components must not know which is active.
7. **Do not add dependencies** beyond §2 without asking. If you believe one is needed (form library, state library, UI kit), propose it, don't install it.
8. **Stay in V1 scope.** §3 lists what is explicitly out. New ideas are change requests, not additions. `[DOC]`
9. **Mock data is allowed only behind the API layer** and only while the backend is unavailable. Mark it `// MOCK` and keep response shapes identical to §9. Never ship mock data in components.
10. **When unsure about a response field name, do not invent one.** Read it from the real backend response, or from the adapter in `src/api/`, which is the only place field-name assumptions may live.

---

## 1. Product in one paragraph `[DOC]`

StayKhoj is a MERN web app connecting **seekers** (students / working professionals looking for a PG, i.e. Paying Guest accommodation) with **owners** (PG owners). Its main differentiator is **location-based search**: a seeker enters a workplace/college/area, or uses their current location, and sees nearby verified PGs as cards and as pins on an interactive map, with distance and rent shown. Owners list for free; an **admin** approves every listing before it becomes publicly visible. Primary users: college students, interns, early-career professionals. Prototype data covers one or two cities (e.g. Jaipur + one metro) but the design must not hard-code a city.

---

## 2. Tech stack for the frontend `[DOC]`

| Concern | Use | Notes |
|---|---|---|
| UI | **React.js** (function components + hooks) | Single Page Application |
| Routing | **React Router** | |
| Styling | **Tailwind CSS** | Look & feel from `DESIGN.md` |
| HTTP | **Axios** | One shared instance |
| State | React **hooks + Context** | SYNOPSIS 11.4 names "hooks and context". No Redux/Zustand/etc. |
| Maps | **Leaflet** with **OpenStreetMap** tiles | Free; attribution is mandatory |
| Geocoding | **Nominatim** (OpenStreetMap) | Place name → coordinates |
| Hosting | Vercel or Netlify | Backend is on Render, DB on MongoDB Atlas, images on Cloudinary |
| Browsers | Latest Chrome, Firefox, Edge | Must be **mobile-friendly and responsive** |

`[OPEN]` **Build tool** (Vite vs Create React App vs other) is not specified. Default: **Vite**. Isolate the API base URL in one env variable (`VITE_API_BASE_URL` if Vite) and read it only in `src/api/client.js`.

`[OPEN]` **Language** (JavaScript vs TypeScript) is not specified. Default: **JavaScript** (the docs say JavaScript is used on both frontend and backend). Use JSDoc typedefs for the shapes in §9.

`[OPEN]` **Form handling / validation library** is not specified. Default: plain controlled components with small hand-written validators. Don't install one without asking.

---

## 3. Scope

### In scope for V1 `[DOC]`
Registration/login with role-based access · listing creation & management with photos and map location · geospatial search, filters, sorting, map view · shortlist · **PG comparison (up to 3)** · inquiries with status · reviews & ratings · admin panel (moderation, user status, basic counts).

### Explicitly OUT of scope — do not build, stub, or add UI for `[DOC]`
- Real-time chat / Socket.IO / any live messaging (inquiries are stored messages + status only)
- Online booking, rent payment, deposits, payment gateways, PDF receipts, rent reminders
- Conversational / AI "Smart PG Finder", AI chatbot, roommate matching, recommendations, commute-time prediction
- Advanced admin analytics (conversion, revenue, trends)
- Room/bed occupancy management, visit scheduling
- Virtual/video tours, native mobile apps, notifications for new matching listings
- A "verified stay" badge on reviews (V1 has no booking flow, so reviews must **not** be labelled verified-stay)
- Travel-time / commute estimates. V1 measures **geographic proximity only**; never display or imply travel time.

---

## 4. Roles & permissions `[DOC]`

| Role | Can do |
|---|---|
| **Seeker** | Search/view active PGs, filter, sort, compare, shortlist, send inquiries, submit & edit own reviews, view/update own profile |
| **Owner** | Create/edit/delete **own** listings, see status of own listings (incl. rejection reason), view inquiries received, update inquiry status, view/update own profile |
| **Admin** | Review listings (approve / reject with reason), view active & rejected listings, list users and deactivate/reactivate, moderate reported content, view basic counts |

- Public registration offers only **Seeker** and **Owner**. There must be **no way to register as Admin** in the UI. `[DOC]`
- Logged-out visitors can search and view active listings (the listing search/detail endpoints are public). `[DOC]`
- Logout = clear client-side token/session and reset auth context. `[DOC]`
- A deactivated user (`isActive: false`) will be rejected by the server on protected calls. Handle that error by logging out and showing a clear message. `[DOC]` (server behavior) / `[DERIVED]` (UI handling)

---

## 5. Pages & routes

Route paths are **not defined in the documents**; every path below is `[DERIVED]` from the documented screens. Rename freely, but keep the set of screens.

### 5.1 Public

| Screen | Suggested path | Source / content |
|---|---|---|
| Home / search entry | `/` | `[DERIVED]` The wireframe header is "StayKhoj" with "Login — Sign up", and a search box "Enter workplace / college / area" + Search button. Home may simply be this search entry. No marketing/landing content is specified; don't invent testimonials, stats, or copy claims. |
| Search results | `/search` | `[DOC]` Wireframe Fig. 3 — see §6.1 |
| Listing details | `/listings/:id` | `[DOC]` Wireframe Fig. 4 — see §6.2 |
| Login | `/login` | `[DOC]` |
| Register | `/register` | `[DOC]` fields: name, email, phone, password, role (seeker/owner) |
| Compare | `/compare` | `[DOC]` side-by-side up to 3 — see §6.6 |
| 404 / Access denied | `*` / inline | `[DERIVED]` |

### 5.2 Seeker (logged in, role = seeker)

| Screen | Suggested path | Source |
|---|---|---|
| My Shortlist | `/shortlist` | `[DOC]` nav item "My Shortlist" in Fig. 4 |
| My Inquiries (sent) | `/inquiries/sent` | `[DOC]` endpoint `GET /api/inquiries/sent` exists in PLAN |
| Profile | `/profile` | `[DOC]` view/update basic details |

### 5.3 Owner (logged in, role = owner) — "Owner Dashboard"

Wireframe Fig. 5: header "StayKhoj — Owner Dashboard — Logout", left sidebar with exactly: **My listings · Add listing · Inquiries · Profile**.

| Screen | Suggested path | Source |
|---|---|---|
| My listings | `/owner/listings` | `[DOC]` shows each listing's status (pending/active/rejected) and rejection reason |
| Add listing | `/owner/listings/new` | `[DOC]` form in §6.4 |
| Edit listing | `/owner/listings/:id/edit` | `[DOC]` owners can edit own listing |
| Inquiries (received) | `/owner/inquiries` | `[DOC]` with seeker contact details + status update |
| Profile | `/owner/profile` (or shared `/profile`) | `[DOC]` |

### 5.4 Admin (logged in, role = admin)

| Screen | Suggested path | Source |
|---|---|---|
| Overview | `/admin` | `[DOC]` counts: registered users, owners, seekers, total listings, active listings, pending approvals. Nothing else (no charts of trends). |
| Pending listings + review | `/admin/listings` | `[DOC]` see photos, details, location; approve / reject with reason |
| Active & rejected listings | `/admin/listings?status=...` | `[DOC]` "View active and rejected listings"; `[OPEN]` whether a dedicated endpoint exists — see §8 |
| Users | `/admin/users` | `[DOC]` list; deactivate/reactivate |
| Reported content | `/admin/reports` | `[OPEN]` PLAN's checklist asks whether reporting is in the V1 UI. **Default: do NOT build the reporting UI** (no "Report" buttons for seekers) until the team confirms. Admin-side removal of a review is `[DOC]` and can still be built. |

### 5.5 Route guards `[DERIVED]`
- `RequireAuth` (redirect to `/login`, preserve intended destination) and `RequireRole(role)` (render an "Access denied" screen, matching server 403 behavior TC4).
- On any `401`: clear auth state and redirect to `/login`. On `403`: show "Access denied".

---

## 6. Screen specifications

### 6.1 Search results page `[DOC]` (Wireframe Fig. 3)

Layout (desktop): top bar with search input + Search button; **left** a Filters panel; **middle** a list of listing cards; **right** a Leaflet map with a red marker per result. On mobile, stack/tabs (list ⇄ map) — `[DERIVED]`, since the docs only require "mobile-friendly".

**Search input**
- Placeholder text: `Enter workplace / college / area`.
- Seeker may instead use **"use my current location"** (browser Geolocation API). `[DOC]`
- Seeker may also **pick a point on the map**. `[DOC]` (PLAN 3.3: "selected place or map point")
- `[OPEN]` Whether place-search or map-pin is the *primary* input is undecided. Support both; make place-search the default.
- Geocoding: call Nominatim **only when the user submits** (button/Enter), never on every keystroke (Nominatim's usage policy disallows autocomplete-style traffic and PLAN says to respect it). Send a descriptive request identification as the policy requires. Keep this in `src/api/geocode.js`. Nominatim results are `lat`/`lon` — see coordinate-order rule below.

**Radius** `[DOC]` — selectable, e.g. **1 km, 3 km, 5 km**. Default: 3 km (the sample query and TC6 use 3 km) `[DERIVED]`.
`[OPEN]` The **unit of the `radius` query param** (metres vs km) is not stated for the frontend-facing API (MongoDB `$maxDistance` is in metres, the UI offers km). Default: send what the backend dev confirms; until then convert in exactly one function `toApiRadius(km)` in `src/api/listings.js`.

**Filters** `[DOC]` — exactly these, nothing more:
| Filter | Control | Values |
|---|---|---|
| Budget | min & max monthly rent | numbers; wireframe example "Rs. 3k – 8k" |
| Sharing | select | `single` · `double` · `triple` |
| Gender | select | `boys` · `girls` · `any` |
| Food | select | `with meals` · `without meals` · `kitchen` |
| Amenities | multi-select | Wi-Fi, AC, laundry, power backup, parking |

- Amenity list: the *Listing Management* module names exactly **Wi-Fi, AC, laundry, power backup, parking**. The wireframe additionally shows "CCTV" on a details page. `[OPEN]` whether CCTV is an official amenity; default: keep the amenity options in a single constant `AMENITIES` and include only the five named ones until confirmed. Display amenity strings from the API as-is even if not in the constant.
- Combined filtering is server-side (AND semantics, "only listings matching all selected criteria"). The frontend only builds the query string.

**Sorting** `[DOC]` — by **distance** (only meaningful for nearby search), **rent low→high / high→low**, **average rating**. `[OPEN]` exact sort param values — see §8.

**Result card** `[DOC]` shows: title, rent ("Rs. 5,500 / month"), distance ("0.8 km away"), average rating ("4.3 stars"). Add a thumbnail image `[DERIVED]`. Include actions: open details, shortlist toggle (seeker), "Add to compare" (seeker/anyone — see §6.6).

**Map** `[DOC]` — Leaflet + OSM tiles, one marker per result, with distance and rent surfaced on the marker popup. Show the searched point distinctly from result markers `[DERIVED]`. **OpenStreetMap attribution must be visible** (Leaflet's default attribution control satisfies this — do not remove it).

**States — all required `[DOC]`**
- Loading.
- **No results** (TC8): show a "No results" message **with a suggestion** to widen the radius or relax filters (flowchart Fig. 8).
- **Location permission denied**: explain it and offer the typed-place or map-pin alternative.
- **Place could not be geocoded**: explain it; let the user retry.
- API error.
- Pagination controls (API is paginated with `page` & `limit`). `[DOC]`

**Distance display** — "approximate distance from the searched point." Use the distance the API returns if it returns one. `[OPEN]` the field name/unit is not specified; if absent, compute with the **Haversine** formula (R ≈ 6371 km) from the searched point and the listing's stored coordinates inside a utility `src/utils/distance.js`. **Never** derive distance from address text. `[DOC]`

### 6.2 Listing details page `[DOC]` (Wireframe Fig. 4)

Header (seeker): `StayKhoj … My Shortlist — Logout`. Body:
- **Photo gallery** (up to six photos per listing).
- **Summary box:** title, "Rs. X / month", "Deposit: Rs. Y", sharing + food (e.g. "Double sharing, meals included"), distance from the searched location (only when a search context exists), average rating "N / 5", buttons **Shortlist** and **Send inquiry**.
- **Amenities** list.
- **Location map** (Leaflet) with the listing's pin.
- **Reviews** list (rating + comment) and average rating + **review count**. Review form for logged-in seekers (§6.7).
- Show only what the API returns for a public active listing. **Do not display owner phone/email in public views.** (PLAN: private contact details must not be public in search results; SYNOPSIS: owner contact only for logged-in users.) `[OPEN]` whether the detail endpoint returns owner contact for logged-in users — render it only if present in the response, and only when logged in.
- Non-active listings (pending/rejected) are not publicly viewable; a public visit to one should show not-found. Owners/admins use their own authorized views.
- Logged-out user pressing Shortlist/Send inquiry/Review → redirect to login, then return. `[DERIVED]`
- Only **seekers** see Shortlist / Send inquiry / review form. Owners and admins don't. `[DOC]`

### 6.3 Auth screens `[DOC]`
- **Register:** name, email, phone, password, role select limited to *Seeker* / *Owner*. Server rejects duplicate email → show "email already exists" (TC2). Success → success message (TC1).
- **Login:** email + password. Wrong credentials → a **generic** "invalid credentials" message (TC3); do not say whether the email exists.
- On success store the JWT and decoded user (id, role) in an `AuthContext`. Redirect by role: seeker → `/`, owner → owner dashboard, admin → `/admin` `[DERIVED]`.
- Client-side validation of required fields (server also validates).
- Password is never logged, stored in app state beyond the form, or echoed.
- `[OPEN]` **Token storage** (memory vs localStorage vs cookie) and `Authorization` header scheme are not specified beyond "JWT in the Authorization header". Default: `Authorization: Bearer <token>`, token in `localStorage`, all access isolated in `src/auth/tokenStore.js` and the Axios interceptor so it can be swapped.
- JWT has a limited expiry: handle expiry by treating `401` as logged-out. Do not build refresh-token flows (none documented).

### 6.4 Owner: Add / Edit listing form `[DOC]` (Wireframe Fig. 5, heading "Add New Listing")

Fields — exactly these:

| Field | Control | Constraint |
|---|---|---|
| Title | text | required |
| Description | textarea | property details and rules |
| Monthly rent | number | **required** (TC5: missing rent → validation error) |
| Security deposit | number | |
| Sharing type | select | `single` / `double` / `triple` |
| Gender preference | select | `boys` / `girls` / `any` |
| Food option | select | `with meals` / `without meals` / `kitchen` |
| Amenities | multi-select | see §6.1 |
| Address | text | full postal address |
| Photos | multi-file upload | **up to 6**; image types only; `[OPEN]` max file size not specified — put in constant `MAX_IMAGE_MB`, default 5, and verify with backend |
| Pin location on map | Leaflet map, click/drag a marker | stores latitude+longitude |
| Submit | button labelled **"Submit for approval"** | |

- **Map pin is the owner's way to correct geocoding errors** (risk mitigation in SYNOPSIS). Offer an address → geocode → *then drop/adjust the pin* flow `[DERIVED]`; the pin position is what gets saved.
- **Coordinates:** MongoDB/GeoJSON stores **`[longitude, latitude]`**. Leaflet and most UI use **`[latitude, longitude]`**. Convert in exactly one place. See §10.
- Upload as `multipart/form-data` `[DERIVED]` (backend uses Multer). Show upload progress and failure states ("failed image uploads" is a listed test case). Allow removing/replacing images when editing. `[DOC]`
- After submit, the listing is **`pending`** and visible only to its owner and the admin. Tell the owner this. `[DOC]`
- **Editing** a listing may send it back to pending review. Show a notice before saving edits: *"Saving changes may send this listing back for admin review."* `[DOC]` ("can be returned to pending")
- Show **status badge** on each owned listing: `pending` / `active` / `rejected`; for `rejected` show the **rejection reason**. `[DOC]`
- Delete requires a confirmation dialog `[DERIVED]`.
- Never send an owner id. `[DOC]`

### 6.5 Owner: Inquiries received `[DOC]`
List of inquiries for the owner's own listings: listing title, seeker name + contact details, message, date, **status**. Status control with exactly three values: **New → Contacted → Closed** (displayed capitalised; API value casing is `[OPEN]` — SYNOPSIS says `new`, `replied`; PLAN says New/Contacted/Closed. **PLAN wins**; keep the value map in one constant `INQUIRY_STATUSES`). Paginated. The owner "replies through the contact details" — there is no in-app reply box. `[DOC]`

### 6.6 Compare (up to 3 PGs) `[DOC]`
- Seeker selects **maximum 3** listings from search results or shortlist. Enforce the max **in the UI** (disable "add" at 3 with an explanatory message).
- Side-by-side table of: **rent, deposit, distance, sharing type, gender preference, food, amenities, rating.**
- Remove any item and add another.
- Selected IDs live in a `CompareContext` (in-memory for the session). **No database collection, no dedicated backend endpoint required.** Fetch each listing via the normal detail/search API. `[DOC]`
- Show a persistent "Compare (n/3)" tray/button when n ≥ 1 `[DERIVED]`.
- If a listing in the tray later becomes unavailable (not active/404), remove it and tell the user `[DERIVED]`.

### 6.7 Reviews & ratings `[DOC]`
- Logged-in **seeker** submits a **1–5 star** rating + short comment.
- **One review per user per listing.** If the user already reviewed, show their review in edit mode (users may **edit their own review**, per PLAN; `[OPEN]` the team checklist still asks to confirm editing — build edit, but keep it behind a single flag `ALLOW_REVIEW_EDIT = true`). A duplicate attempt must show the server's rejection (TC10).
- Show **average rating** and **review count** on cards and details.
- Comment length is validated — `[OPEN]` limits unspecified; put in constants, default 1–500 chars.
- **Do not label reviews "verified stay".** SYNOPSIS says "after staying, the seeker can leave a rating" — this is a workflow description, not a verification claim. `[DOC]`
- Admin can remove inappropriate reviews (§6.8).

### 6.8 Admin panel `[DOC]`
- **Overview:** six counts only (users, owners, seekers, total listings, active listings, pending approvals).
- **Pending listings:** table/list → open detail view with all fields, photo gallery, and location on a map → **Approve** or **Reject**. Rejection **requires a reason** (text, shown to owner). Approved → status `active`, becomes searchable.
- **Active / rejected** listing views.
- **Users:** list (paginated) with role and `isActive`; **deactivate / reactivate** with confirmation. Admin must not be able to deactivate themselves `[DERIVED]`.
- **Reported content / review removal:** remove inappropriate reviews; reports queue per §5.4 `[OPEN]`.
- All admin lists are paginated.

### 6.9 Shortlist `[DOC]`
- Heart/bookmark toggle on cards and details (seekers only). Add → `POST`, remove → `DELETE`. No duplicates (server enforces; UI should reflect state, handle "already saved" gracefully).
- Shortlist page shows populated listing summaries; each can be removed or sent to Compare. Empty-state message.

### 6.10 Inquiry (seeker side) `[DOC]`
- "Send inquiry" opens a short form: **message** only (listing and identities come from the server). Length validated (`[OPEN]` limits; default 1–500).
- Inquiry endpoint is **rate-limited** by the server → handle `429` with a friendly "too many requests, try later" message. `[DOC]` (rate limit) / `[DERIVED]` (UI)
- After sending, confirm success. `GET /api/inquiries/sent` lists the seeker's inquiries with status.

---

## 7. Global UX requirements

- **Responsive & mobile-first** `[DOC]` — "simple, mobile-friendly… students and owners with basic internet knowledge can use it easily."
- Consistent loading, empty, and error states on every data screen. `[DOC]` (test plan lists empty results, invalid input, failed uploads)
- Currency format: **"Rs. 5,500 / month"** as in the wireframes; use `Intl.NumberFormat('en-IN')` for grouping `[DERIVED]`.
- Show OSM attribution on every map. `[DOC]`
- Don't state or imply facts the product doesn't guarantee (e.g., "verified stay", "exact travel time", "safest PG"). Use "Admin-verified listing" only for `active` listings, since admin approval is what verification means here. `[DOC]`
- Surface server validation errors next to the relevant field when possible, otherwise as a form-level message. `[DERIVED]`
- Accessibility basics (labels, keyboard focus, alt text, color contrast) `[DERIVED]` — follow `DESIGN.md`.

---

## 8. API contract the frontend may rely on

> **Superseded by `API_CONTRACT.md`** for exact paths, params, bodies, responses and errors. This section is kept as a summary of what the source documents said.

Two documents list slightly different endpoints. **PLAN is newer; use PLAN's version.** SYNOPSIS 7.12 is explicitly titled "API Design (Tentative)". Where they differ, the PLAN path is listed first and the SYNOPSIS variant is noted. `[OPEN]` items must be confirmed against the live backend / with Harsh (backend owner per SYNOPSIS 12.3) before hard-coding.

Auth: protected endpoints need the JWT in the `Authorization` header. Content type JSON, except listing create/update which carries images (multipart).

| # | Method & path | Access | Purpose | Notes |
|---|---|---|---|---|
| 1 | `POST /api/auth/register` | Public | Register | body: name, email, phone, password, role (`seeker`\|`owner`) |
| 2 | `POST /api/auth/login` | Public | Login → JWT | JWT holds user id + role |
| 3 | `GET /api/users/me` | Logged in | Own profile | |
| 4 | `PATCH /api/users/me` | Logged in | Update own profile | PLAN only |
| 5 | `GET /api/listings` | Public | Search/filter active listings (non-geo) | params: `rent` (min/max), `sharingType`, `genderPreference`, `food`, `amenities`, `sort`, `page`, `limit` |
| 6 | `GET /api/listings/near?lat=&lng=&radius=` | Public | Nearby active listings | accepts the same filters as #5; nearest-first by default |
| 7 | `GET /api/listings/:id` | Public | Listing detail | active only |
| 8 | `GET /api/listings/mine` | Owner | Owner's own listings, all statuses | PLAN only |
| 9 | `POST /api/listings` | Owner | Create (status → `pending`) | multipart |
| 10 | `PUT /api/listings/:id` | Owner (own) | Update | may reset to pending |
| 11 | `DELETE /api/listings/:id` | Owner (own) | Delete | |
| 12 | `POST /api/shortlist/:listingId` | Seeker | Save | SYNOPSIS variant: `POST /api/shortlist` |
| 13 | `GET /api/shortlist` | Seeker | Saved listings (populated) | |
| 14 | `DELETE /api/shortlist/:listingId` | Seeker | Remove | PLAN only |
| 15 | `POST /api/inquiries` | Seeker | Send inquiry | body: listing id + message only |
| 16 | `GET /api/inquiries/sent` | Seeker | Own sent inquiries | PLAN only |
| 17 | `GET /api/inquiries/received` | Owner | Inquiries for own listings | |
| 18 | `PATCH /api/inquiries/:id/status` | Owner | New/Contacted/Closed | PLAN only |
| 19 | `POST /api/reviews` | Seeker | Add review | one per user per listing |
| 20 | `GET /api/admin/listings/pending` | Admin | Pending listings | SYNOPSIS variant: `GET /api/admin/listings` |
| 21 | `PATCH /api/admin/listings/:id/review` | Admin | Approve / reject (+ reason) | SYNOPSIS variant: `PATCH /api/admin/listings/:id` |
| 22 | `GET /api/admin/users` | Admin | User list | PLAN only |
| 23 | `PATCH /api/admin/users/:id/status` | Admin | Activate/deactivate | SYNOPSIS variant: `PATCH /api/admin/users/:id` ("block user") |
| 24 | `GET /api/admin/overview` | Admin | The six counts | PLAN only |

**Not documented anywhere — `[OPEN]`, do not invent, ask the human:**
- Endpoint(s) to **list reviews for a listing**, to **edit** a review, and to **delete/remove** a review (admin). PLAN says edit and admin removal exist but names no paths. Until confirmed, check whether `GET /api/listings/:id` embeds reviews; otherwise leave a stub in `src/api/reviews.js`.
- Endpoint to list **active/rejected** listings for admin (only *pending* is named).
- Endpoint for **reported content** (PLAN lists "reported content" as an admin endpoint class, no path).
- Whether a **dedicated compare endpoint** exists (PLAN says optional; default: use #7 per listing).
- Exact **sort** param values, **rent** param names (`minRent`/`maxRent` vs `rent[gte]`…), **amenities** encoding (comma-separated vs repeated), **radius** unit, **distance** response field.
- **Response envelope** and **error format.** PLAN requires "consistent success/error response formats and a central error handler" but doesn't specify them. Write a single `normalizeResponse` / `normalizeError` in `src/api/client.js` and adapt once the real shape is known; components must only see normalized data.
- Pagination metadata shape (total, pages, current page).
- Account-profile editable fields (PLAN: "basic profile details" — default: name, phone; email read-only).

---

## 9. Data shapes (what the UI may assume)

From SYNOPSIS tables 7–9 and PLAN §4. Field-name differences between the two are noted; **PLAN names win** except where noted.

```js
/** User (never contains a password or hash) */
{ _id, name, email, phone, role /* 'seeker'|'owner'|'admin' */, isActive, createdAt }
// SYNOPSIS calls the stored field "password"; PLAN calls it "passwordHash". Irrelevant to the frontend: it is never returned.

/** Listing */
{
  _id, owner /* user ref/id */, title, description,
  rent /* Number, monthly */, deposit /* Number */,
  sharingType /* 'single'|'double'|'triple' */,
  genderPreference /* 'boys'|'girls'|'any' */,
  food /* 'with meals'|'without meals'|'kitchen' */,
  amenities /* string[] */, images /* string[] Cloudinary URLs */,
  address /* string */,
  location /* GeoJSON: { type:'Point', coordinates:[lng, lat] } */,
  status /* 'pending'|'active'|'rejected' */,
  rejectionReason /* only when rejected (PLAN: "store rejection reason") */,
  avgRating /* Number */, reviewCount /* Number (PLAN) */,
  createdAt, updatedAt
}
// Distance from search point: field name/unit [OPEN] (see §6.1)

/** Inquiry */
{ _id, listing, seeker, owner, message, status /* New|Contacted|Closed — casing [OPEN] */, createdAt, updatedAt }

/** Shortlist item */ { _id, seeker, listing /* populated summary */, createdAt }

/** Review */ { _id, listing, user, rating /* 1..5 */, comment, createdAt, updatedAt }
```

Enum values for `sharingType`, `genderPreference`, `food`, `status`, and `role` come from the documents' schema. Keep them in `src/constants/enums.js`; map to human labels for display (e.g. `with meals` → "Meals included"). `[DERIVED]`

---

## 10. Critical correctness traps

1. **Coordinate order.** GeoJSON / MongoDB / API = **`[longitude, latitude]`**. Leaflet (`L.marker`, `map.setView`) and Nominatim display use **latitude first**. Provide two helpers in `src/utils/geo.js` — `toLeaflet(geoJsonCoords)` and `toGeoJson(lat, lng)` — and never reorder inline. The query params for nearby search are named `lat` and `lng`, send them as such. A swapped pair puts Jaipur in the ocean; treat it as the #1 bug source.
2. **Nominatim returns strings** for `lat`/`lon`; parse to numbers and validate ranges (lat −90..90, lng −180..180) before use.
3. **Leaflet in React:** default marker icons break under bundlers — configure icon URLs explicitly. Call `invalidateSize()` when the map container is shown after being hidden (tabs on mobile). Use `react-leaflet` only if approved as a dependency; otherwise plain Leaflet in a wrapper component. `[OPEN]` (react-leaflet isn't named in the docs; default: ask before adding it).
4. **Don't trust the UI for security.** Hidden buttons ≠ authorization.
5. **Don't compute "nearest" client-side** to re-sort server results; the API returns nearest-first.
6. **Debounce/lock repeated submits** (inquiry, login, review) to prevent duplicate requests and to respect server rate limits.
7. **Only active listings appear publicly.** Never show a pending/rejected listing in a public list even if the API accidentally returned it — filter defensively `[DERIVED]`.
8. Money is whole rupees from the API; don't introduce decimals.

---

## 11. Suggested frontend structure `[DERIVED]`

The docs prescribe a backend folder layout but **no frontend layout**. This is a suggestion; keep responsibilities separated like the backend does.

```
frontend/
  src/
    api/            client.js (Axios instance, interceptors, normalize*)  auth.js  users.js
                    listings.js  shortlist.js  inquiries.js  reviews.js  admin.js  geocode.js
    auth/           AuthContext.jsx  tokenStore.js  RequireAuth.jsx  RequireRole.jsx
    context/        CompareContext.jsx  (SearchContext.jsx if needed)
    components/     ListingCard  FilterPanel  MapView  LocationPicker  PhotoGallery  PhotoUploader
                    RatingStars  ReviewList  ReviewForm  InquiryForm  StatusBadge  Pagination
                    EmptyState  ErrorState  Loader  ConfirmDialog  CompareTray  CompareTable
    pages/          Home  SearchResults  ListingDetails  Login  Register  Shortlist  Compare  Profile
                    owner/ (MyListings  ListingForm  OwnerInquiries)
                    seeker/ (SentInquiries)
                    admin/ (Overview  PendingListings  Users  ...)
    utils/          geo.js  distance.js  format.js (currency)  validators.js
    constants/      enums.js  amenities.js  config.js (radius options, limits)
  .env.example      API base URL only (no secrets in the frontend)
```

- Never commit `.env`; commit `.env.example` only. `[DOC]`
- The frontend must hold **no secrets** (no Cloudinary secret, DB URI, JWT secret). Image upload goes via the backend. `[DERIVED]`
- Backend CORS only allows the deployed frontend origin; local dev needs the dev origin allowed (`[OPEN]` confirm with backend owner).

---

## 12. Mapping the end-to-end demos to frontend work (acceptance) `[DOC]`

These are the V1 demonstrations; each must work through the UI.

1. Owner registers, logs in, creates a listing with photos and map pin, submits for review.
2. Admin logs in, reviews the listing, **approves or rejects with reason**.
3. Seeker searches near a college/workplace, sees nearby active PGs **as cards and map markers**, applies filters.
4. Seeker opens details, shortlists, **compares up to three**.
5. Seeker sends an inquiry; owner sees it and sets status **Contacted** or **Closed**.
6. Seeker submits a rating and review; the listing's average rating updates.
7. Admin views the basic counts and moderates a reported item.

### Frontend-relevant test cases (from SYNOPSIS Table 13)

| ID | Scenario | Expected UI result |
|---|---|---|
| TC1 | Register with valid data | Account created, success message |
| TC2 | Register with existing email | "email already exists" error |
| TC3 | Login with wrong password | "invalid credentials" error (generic) |
| TC4 | Seeker hits an owner route | Access denied (403 handled) |
| TC5 | Create listing without rent | Validation error shown |
| TC6 | Search near location, 3 km | Active listings within 3 km, nearest first |
| TC7 | Budget filter 3000–6000 | Only listings in range |
| TC8 | Small radius + strict filters | "No results" + suggestion to widen/relax |
| TC9 | Admin approves pending item | Listing becomes active & searchable |
| TC10 | Same user reviews twice | Second review rejected, message shown |

Also from PLAN §8: test empty results, invalid input, denied location permission, rejected listings, and failed image uploads; verify the deployed frontend can call the deployed backend.

### Definition of done for the frontend (PLAN §10, frontend view)
Each role logs in and sees only its permitted screens · owner can create/manage a listing with images and coordinates · only active listings appear publicly · seeker can search by location + radius + filters and see a map · shortlist + compare (≤3) · inquiries with owner-managed status · reviews with updated ratings · core flows tested and deployed.

---

## 13. Open questions to resolve with the team (collected)

> Items 1–5, 9 and 10 (partly), and the review/admin endpoint paths are now **decided in `API_CONTRACT.md`** (proposed; pending agreement from Harsh). Still genuinely open: items 6, 7, 8, 11, 12 below. Until resolved use the stated defaults, isolated in one place.

1. Radius param unit (m vs km) and distance response field/unit.
2. Query param names for rent range, amenities encoding, sort values.
3. Response envelope, error format, pagination metadata.
4. Paths for review list/edit/delete, admin active/rejected listings, reports.
5. Inquiry status value casing (`new|contacted|closed`?).
6. Is the reporting UI in V1? (default: no)
7. Review edit allowed? (PLAN says yes; checklist says confirm; default: yes, behind a flag)
8. Place-search vs map-pin as primary input (default: place-search, both supported)
9. Image limits: max count (docs: 6), file types, max size.
10. Official amenities list (CCTV?).
11. Build tool, token storage, `react-leaflet` vs plain Leaflet.
12. Does listing detail return owner contact for logged-in users?

---

## 14. Source map (for verification)

| Topic | PLAN | SYNOPSIS |
|---|---|---|
| Roles | §2 | Table 5, §7.8 |
| Auth | §3.1 | §7.1, Table 7 |
| Listings | §3.2 | §7.2, Table 8, §9.3 |
| Geo-search & map | §3.3 | §7.3, §9.4, §9.5, Fig. 8 |
| Filters & sorting | §3.4 | §7.4 |
| Shortlist | §3.5 | §7.5 |
| Comparison | §3.6 | — (PLAN-only enhancement) |
| Inquiries | §3.7 | §7.5 |
| Reviews | §3.8 | §7.6 |
| Admin | §3.9 | §7.7 |
| Wireframes | — | §7.13, Fig. 3–5 |
| API list | §3.x "Main API examples" | §7.12, Table 6 |
| Out of scope | §9 | §4.2 |
| Test cases | §8 | §11.7, Table 13 |
| Stack | — | Table 11, §2.2 |