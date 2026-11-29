# StayKhoj V1 Frontend — Build Plan (TASKS.md)

**How to use:** work on **one milestone per session**. Before starting, read `AGENTS.md`, `FRONTEND.md`, `API_CONTRACT.md` and `DESIGN.md`, plus the skills named in `AGENTS.md`. Do not start the next milestone until the human confirms the current one. Tick the boxes as you go and write a short report.

**Ground rules for all milestones**
- The frontend is built **against `API_CONTRACT.md` with a mock backend** (see M0). The real backend does not exist yet. It will be built later by the backend developer **from `API_CONTRACT.md`**, so the contract must always match what the mock actually does.
- Components never call `axios`/`fetch` directly. They call functions in `src/api/`.
- Mock and real responses must have **identical shapes**. If you need a field the contract doesn't have, stop and ask. Don't add it. When a change is approved, update the contract, the mock and the frontend together.
- Each milestone's "Done when" must be demonstrated in the browser, and build, lint and test must pass.

---

## M0 — Scaffold, config, API layer, mock backend
**Goal:** an empty-but-wired app where every API call can be served by the mock.
- [x] Scaffold React app (default: Vite) with React Router, Tailwind CSS, Axios. No other dependencies.
- [x] `.env.example` with `VITE_API_BASE_URL` and `VITE_USE_MOCK=true`. `.gitignore` excludes `.env`.
- [x] Apply `DESIGN.md` tokens to the Tailwind config (colors, fonts, spacing).
- [x] `src/api/client.js`: Axios instance, `Authorization: Bearer` interceptor, response normalizer (unwrap `{success,data,meta}`), error normalizer (`{code,message,fields,status}`), `401` → logout hook.
- [x] `src/mock/seed.json` (provided) + `src/mock/db.js` (in-memory store persisted to `localStorage`, resettable) + `src/mock/handlers` that implement **every endpoint in `API_CONTRACT.md`** including filters, sort, pagination, `distanceKm` (Haversine), rules (one review per user, active-only visibility, ownership checks, role checks), error codes, `~300–600 ms` latency, and an optional env flag to inject random errors.
- [x] One resource module per area (`auth`, `users`, `listings`, `shortlist`, `inquiries`, `reviews`, `admin`, `geocode`). Each function branches on `VITE_USE_MOCK`: mock handler or real Axios call. Nothing else in the app knows which is in use.
- [x] `src/utils/geo.js` (`toLeaflet`, `toGeoJson`, range validation), `distance.js` (Haversine), `format.js` (Rs. + `en-IN`).
- [x] `src/constants/enums.js`, `amenities.js`, `config.js` (radius options, limits from contract §1.4).
**Done when:** a dev-only page or console script can call each API function against the mock and get contract-shaped data, filters/sort/pagination behave, and a switch of `VITE_USE_MOCK` doesn't require touching any component.

## M1 — App shell, routing, auth
- [x] Layout + header per wireframes (logo "StayKhoj"; logged-out: Login / Sign up; seeker: My Shortlist, Logout; owner: Dashboard, Logout; admin: Admin, Logout).
- [x] `AuthContext`, `tokenStore`, `RequireAuth`, `RequireRole`, 404 and Access-denied screens.
- [x] Register (seeker/owner only) and Login pages with field-level validation errors, generic invalid-credentials message, `EMAIL_EXISTS` message, success message, role-based redirect.
- [x] Profile page (view/update name, phone).
**Done when:** TC1, TC2, TC3, TC4 pass against the mock; refresh keeps you logged in; logout clears state; a seeker visiting an owner route sees "Access denied".

## M2 — Search: input, filters, results list
- [x] Home/search entry: place input + Search button, "use my current location", radius selector (1/3/5 km, default 3).
- [x] `geocode.js`: Nominatim lookup on submit only (not per keystroke); mock returns a few fixed Jaipur places. Handle "not found" and failures.
- [x] Results page layout (filters | cards | map placeholder) per wireframe Fig. 3; responsive (stacked list/map on mobile).
- [x] Filters (rent min/max, sharing, gender, food, amenities), sort (distance/rent/rating), pagination. URL query params reflect state so searches are shareable and survive refresh.
- [x] Listing card (thumbnail, title, rent, distance, rating).
- [x] States: loading, no results with suggestion to widen/relax (TC8), geolocation denied, geocode failed, API error.
**Done when:** TC6, TC7, TC8 pass against the mock; results are nearest-first; filters combine; page, sort and filters are in the URL.

## M3 — Map (Leaflet)
- [x] `MapView`: OSM tiles with visible attribution, one marker per result, popup with title/rent/distance, searched-point marker, fit-to-results, marker ↔ card highlight.
- [x] Click-on-map to set search point. Fix default marker icons. `invalidateSize` on tab switch (mobile).
- [x] All coordinate conversion goes through `geo.js`.
**Done when:** markers land in the right place in Jaipur (not the ocean), map and list stay in sync, attribution visible, works on a phone-width viewport.

## M4 — Listing details
- [x] Details page per Fig. 4: gallery (up to 6), summary, deposit, sharing/food, amenities, location map, rating + review count, reviews list (paginated).
- [x] Owner phone shown only if returned (mock returns it when logged in). No contact data in public cards.
- [x] Not-found handling for non-active listings.
**Done when:** every field of the contract's `Listing` renders correctly; a pending listing URL shows not-found to the public.

## M5 — Shortlist and compare
- [x] Shortlist toggle on cards/details (seeker only; logged-out → login → return). My Shortlist page with remove and empty state.
- [x] `CompareContext`, "Add to compare", tray, `/compare` page with the 8 compared attributes, hard max of 3, remove/replace.
**Done when:** duplicate save is handled gracefully; the 4th compare add is blocked with a message; compare shows rent, deposit, distance, sharing, gender, food, amenities, rating.

## M6 — Inquiries and reviews (seeker side)
- [x] Send-inquiry form (message only), rate-limit message on `429`, My Inquiries (sent) page with status.
- [x] Review form (1–5 stars + comment), one per listing, edit own review, TC10 duplicate message. Average rating and count update after submit.
**Done when:** TC10 passes; the average on the card and details changes after a review is added, edited or removed.

## M7 — Owner dashboard
- [x] Sidebar: My listings · Add listing · Inquiries · Profile (Fig. 5).
- [x] My listings with status badges and rejection reason; edit and delete (with confirmation).
- [x] Add/Edit listing form with all fields, photo uploader (max 6, type/size check, progress, failure state, remove/replace), map pin picker with address geocode, "Submit for approval". Edit shows the "may return to pending review" notice. TC5 validation.
- [x] Received inquiries with seeker contact and status control (new → contacted → closed).
**Done when:** an owner can create a listing (it shows as pending), edit it (back to pending), see a rejection reason, delete it, and manage inquiry status.

## M8 — Admin panel
- [x] Overview with the six counts.
- [x] Pending listings → review page (photos, details, map) → Approve / Reject (reason required).
- [x] Active/rejected listing views.
- [x] Users list with activate/deactivate (confirmation; cannot deactivate self). Remove inappropriate review action.
- [x] No reporting UI unless the contract adds a reports endpoint.
**Done when:** TC9 passes — approved listing becomes active and appears in public search; a deactivated user is rejected on next call and logged out with a clear message.

## M9 — Polish and QA
- [x] Walk the 7 end-to-end demos in `FRONTEND.md` §12 on desktop and phone width.
- [x] Empty/loading/error states on every data screen. Failed-upload and expired-token paths.
- [x] `web-design-guidelines` review pass: accessibility, keyboard, focus, labels, contrast, responsive. Check against `DESIGN.md`.
- [x] `vercel-react-best-practices` pass: avoid needless re-renders, route-level code splitting, image sizing.
- [x] Build, lint and test all clean; format check clean.
**Done when:** all of the above, plus no console errors during the demo flows.

## M10 — Contract handoff
The backend is built later, by the backend developer, from `API_CONTRACT.md`. This milestone makes the contract complete and trustworthy.
- [ ] **Contract audit:** compare every function in `src/api/` and every mock handler against `API_CONTRACT.md`. Fix any drift in the contract (or the mock), and list every difference found.
- [ ] Make sure every endpoint has a realistic request and response example, and every error code the frontend handles is listed.
- [ ] Export sample responses from the mock into `docs/api-samples/` (one JSON file per endpoint, including error cases).
- [ ] Add a short **"Notes for the backend developer"** section to `API_CONTRACT.md`: route order (`/listings/mine` and `/listings/near` before `/listings/:id`), the 2dsphere index on `location`, coordinate order (`[lng, lat]`), rules the server must enforce (ownership, role checks, active-only visibility, one review per user per listing, re-pending on edit), rate limits, CORS origin, and image upload handling (multipart, limits).
- [ ] List the environment variables the frontend expects (`VITE_API_BASE_URL`, `VITE_USE_MOCK`, anything else) in `.env.example` and in the contract.
- [ ] Optionally generate a Postman collection from the contract.
- [ ] Later, when the real backend exists: set `VITE_API_BASE_URL`, turn on real calls one resource at a time (auth → listings → shortlist → inquiries → reviews → admin), verify CORS, the `Authorization` header, multipart upload, coordinate order, `429`s and expired-token `401`s, re-run TC1–TC10 and the 7 demos, and deploy (Vercel/Netlify), confirming the deployed frontend calls the deployed backend. Fix mismatches in `src/api/` or by agreeing a contract change with the backend developer. Never patch components.
**Done when:** a backend developer could build the API from `API_CONTRACT.md` alone, and the frontend works unchanged with `VITE_USE_MOCK=false` once their server matches it.