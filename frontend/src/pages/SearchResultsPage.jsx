import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { searchListings, searchNearListings } from '../api/listings.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import FilterPanel from '../components/FilterPanel.jsx';
import { FilterIcon } from '../components/Icons.jsx';
import ListingCard from '../components/ListingCard.jsx';
import Loader from '../components/Loader.jsx';
import LocationSearchBar from '../components/LocationSearchBar.jsx';
import MapView from '../components/MapView.jsx';
import Pagination from '../components/Pagination.jsx';
import { DEFAULT_RADIUS_KM, PAGINATION } from '../constants/config.js';
import {
  LISTING_STATUSES,
  SORT_OPTION_LABELS,
  SORT_OPTIONS,
} from '../constants/enums.js';
import { haversineKm } from '../utils/distance.js';
import { isValidCoords } from '../utils/geo.js';

function parseSearchState(searchParams) {
  const q = searchParams.get('q') || '';
  const rawLat = searchParams.get('lat');
  const rawLng = searchParams.get('lng');
  const lat = rawLat !== null && rawLat !== '' ? Number(rawLat) : NaN;
  const lng = rawLng !== null && rawLng !== '' ? Number(rawLng) : NaN;
  const hasGeo = isValidCoords(lat, lng);

  const rawRadius = Number(searchParams.get('radius'));
  const radius =
    Number.isFinite(rawRadius) && rawRadius > 0 ? rawRadius : DEFAULT_RADIUS_KM;

  const minRent = searchParams.get('minRent') || '';
  const maxRent = searchParams.get('maxRent') || '';
  const sharingType = searchParams.get('sharingType') || '';
  const genderPreference = searchParams.get('genderPreference') || '';
  const food = searchParams.get('food') || '';
  const amenitiesRaw = searchParams.get('amenities') || '';
  const amenities = amenitiesRaw
    ? amenitiesRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const requestedSort = searchParams.get('sort') || '';
  const allowedSorts = hasGeo
    ? [
        SORT_OPTIONS.DISTANCE,
        SORT_OPTIONS.RENT_ASC,
        SORT_OPTIONS.RENT_DESC,
        SORT_OPTIONS.RATING,
      ]
    : [SORT_OPTIONS.RENT_ASC, SORT_OPTIONS.RENT_DESC, SORT_OPTIONS.RATING];

  const defaultSort = hasGeo ? SORT_OPTIONS.DISTANCE : SORT_OPTIONS.RENT_ASC;
  const sort = allowedSorts.includes(requestedSort)
    ? requestedSort
    : defaultSort;

  const rawPage = Number(searchParams.get('page'));
  const page =
    Number.isInteger(rawPage) && rawPage >= 1
      ? rawPage
      : PAGINATION.DEFAULT_PAGE;

  return {
    q,
    hasGeo,
    searchCenter: hasGeo ? { lat, lng } : null,
    radius,
    filters: {
      minRent,
      maxRent,
      sharingType,
      genderPreference,
      food,
      amenities,
    },
    sort,
    page,
  };
}

function buildSearchParamsFromState(nextState) {
  const params = new URLSearchParams();
  if (nextState.q) params.set('q', nextState.q);
  if (nextState.searchCenter) {
    params.set('lat', String(nextState.searchCenter.lat));
    params.set('lng', String(nextState.searchCenter.lng));
    params.set('radius', String(nextState.radius || DEFAULT_RADIUS_KM));
  }
  if (nextState.filters.minRent)
    params.set('minRent', nextState.filters.minRent);
  if (nextState.filters.maxRent)
    params.set('maxRent', nextState.filters.maxRent);
  if (nextState.filters.sharingType) {
    params.set('sharingType', nextState.filters.sharingType);
  }
  if (nextState.filters.genderPreference) {
    params.set('genderPreference', nextState.filters.genderPreference);
  }
  if (nextState.filters.food) params.set('food', nextState.filters.food);
  if (nextState.filters.amenities?.length > 0) {
    params.set('amenities', nextState.filters.amenities.join(','));
  }
  if (nextState.sort) params.set('sort', nextState.sort);
  params.set('page', String(nextState.page || 1));
  return params;
}

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const state = useMemo(() => parseSearchState(searchParams), [searchParams]);

  const [listings, setListings] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.SEARCH_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [selectedListingId, setSelectedListingId] = useState(null);
  const [mobileView, setMobileView] = useState('list');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadListings() {
      setIsLoading(true);
      setApiError(null);

      const queryParams = {
        minRent: state.filters.minRent || undefined,
        maxRent: state.filters.maxRent || undefined,
        sharingType: state.filters.sharingType || undefined,
        genderPreference: state.filters.genderPreference || undefined,
        food: state.filters.food || undefined,
        amenities:
          state.filters.amenities.length > 0
            ? state.filters.amenities
            : undefined,
        sort: state.sort,
        page: state.page,
        limit: PAGINATION.SEARCH_LIMIT,
      };

      try {
        const result = state.hasGeo
          ? await searchNearListings({
              lat: state.searchCenter.lat,
              lng: state.searchCenter.lng,
              radius: state.radius,
              ...queryParams,
            })
          : await searchListings(queryParams);

        if (!cancelled) {
          const activeOnly = Array.isArray(result.data)
            ? result.data.filter(
                (item) => item.status === LISTING_STATUSES.ACTIVE,
              )
            : [];
          setListings(activeOnly);
          setMeta(
            result.meta || {
              page: state.page,
              limit: PAGINATION.SEARCH_LIMIT,
              total: activeOnly.length,
              totalPages: activeOnly.length > 0 ? 1 : 0,
            },
          );
        }
      } catch (error) {
        if (!cancelled) {
          setApiError(error);
          setListings([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadListings();

    return () => {
      cancelled = true;
    };
  }, [state, retryCounter]);

  const updateUrlState = useCallback(
    (patch) => {
      const next = {
        ...state,
        ...patch,
        filters: {
          ...state.filters,
          ...(patch.filters || {}),
        },
      };
      setSearchParams(buildSearchParamsFromState(next));
    },
    [state, setSearchParams],
  );

  function handleLocationResolved({ label, lat, lng, radius }) {
    updateUrlState({
      q: label,
      searchCenter: { lat, lng },
      radius,
      sort: SORT_OPTIONS.DISTANCE,
      page: 1,
    });
  }

  function handleBrowseAll(radius) {
    updateUrlState({
      q: '',
      searchCenter: null,
      radius,
      sort:
        state.sort === SORT_OPTIONS.DISTANCE
          ? SORT_OPTIONS.RENT_ASC
          : state.sort,
      page: 1,
    });
  }

  function handleChangeFilters(filterPatch) {
    updateUrlState({
      filters: filterPatch,
      page: 1,
    });
  }

  function handleResetFilters() {
    updateUrlState({
      filters: {
        minRent: '',
        maxRent: '',
        sharingType: '',
        genderPreference: '',
        food: '',
        amenities: [],
      },
      page: 1,
    });
  }

  function handleWidenRadius() {
    updateUrlState({
      radius: 5,
      page: 1,
    });
  }

  function handleMapPick(lat, lng) {
    updateUrlState({
      q: 'Map pin',
      searchCenter: {
        lat: Number(lat.toFixed(5)),
        lng: Number(lng.toFixed(5)),
      },
      sort: SORT_OPTIONS.DISTANCE,
      page: 1,
    });
  }

  const sortOptions = state.hasGeo
    ? [
        SORT_OPTIONS.DISTANCE,
        SORT_OPTIONS.RENT_ASC,
        SORT_OPTIONS.RENT_DESC,
        SORT_OPTIONS.RATING,
      ]
    : [SORT_OPTIONS.RENT_ASC, SORT_OPTIONS.RENT_DESC, SORT_OPTIONS.RATING];

  const hasActiveFilters = Boolean(
    state.filters.minRent ||
    state.filters.maxRent ||
    state.filters.sharingType ||
    state.filters.genderPreference ||
    state.filters.food ||
    state.filters.amenities.length > 0,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          PG Discovery
        </span>
        <h1 className="font-display text-display-lg uppercase text-ink">
          {state.hasGeo && state.q
            ? `PGs near ${state.q}`
            : state.hasGeo
              ? 'Nearby PGs'
              : 'All active PGs'}
        </h1>
      </div>

      <LocationSearchBar
        initialQuery={state.q}
        initialRadius={state.radius}
        onLocationResolved={handleLocationResolved}
        onBrowseAll={handleBrowseAll}
        showClearLocation={state.hasGeo}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-[3px] border-ink bg-cream p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showMobileFilters}
            onClick={() => setShowMobileFilters((prev) => !prev)}
            className="nb-btn bg-cream text-ink lg:hidden gap-2"
          >
            <FilterIcon size={16} />
            <span>{showMobileFilters ? 'Hide filters' : 'Filters'}</span>
          </button>

          <div
            role="group"
            aria-label="Mobile results view"
            className="inline-flex lg:hidden"
          >
            <button
              type="button"
              aria-pressed={mobileView === 'list'}
              onClick={() => setMobileView('list')}
              className={`min-h-[44px] border-[3px] border-ink px-4 py-2 font-mono text-label uppercase ${
                mobileView === 'list'
                  ? 'bg-ink text-cream'
                  : 'bg-cream text-ink'
              }`}
            >
              List
            </button>
            <button
              type="button"
              aria-pressed={mobileView === 'map'}
              onClick={() => setMobileView('map')}
              className={`min-h-[44px] border-[3px] border-l-0 border-ink px-4 py-2 font-mono text-label uppercase ${
                mobileView === 'map' ? 'bg-ink text-cream' : 'bg-cream text-ink'
              }`}
            >
              Map
            </button>
          </div>
        </div>

        <p className="font-mono text-label uppercase text-ink tabular-nums">
          {isLoading
            ? 'Loading…'
            : `${meta.total} ${meta.total === 1 ? 'listing' : 'listings'} found`}
        </p>

        <div className="flex items-center gap-2">
          <label
            htmlFor="results-sort"
            className="font-mono text-label uppercase text-ink"
          >
            Sort
          </label>
          <select
            id="results-sort"
            name="sort"
            value={state.sort}
            onChange={(e) => updateUrlState({ sort: e.target.value, page: 1 })}
            className="nb-input w-auto min-w-[180px]"
          >
            {sortOptions.map((option) => (
              <option key={option} value={option}>
                {SORT_OPTION_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_330px] xl:grid-cols-[256px_minmax(0,1fr)_360px] gap-6 items-start">
        <div
          className={`${showMobileFilters ? 'block' : 'hidden'} lg:block lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto`}
        >
          <FilterPanel
            filters={state.filters}
            onChangeFilters={handleChangeFilters}
            onResetFilters={handleResetFilters}
          />
        </div>

        <div
          className={`${
            mobileView === 'list' ? 'block' : 'hidden'
          } lg:block space-y-6`}
        >
          {isLoading ? <Loader count={3} label="Searching PGs…" /> : null}

          {!isLoading && apiError ? (
            <ErrorState
              kicker="API ERROR"
              title="Unable to load PG listings"
              message={
                apiError.message ||
                'Something went wrong while fetching listings.'
              }
              onRetry={() => setRetryCounter((n) => n + 1)}
            />
          ) : null}

          {!isLoading && !apiError && listings.length === 0 ? (
            <EmptyState
              kicker="NO RESULTS"
              title={
                state.hasGeo
                  ? `Nothing within ${state.radius} km`
                  : 'No PGs match your filters'
              }
              message={
                state.hasGeo
                  ? state.radius < 5
                    ? `Nothing matched within ${state.radius} km. Try widening the radius to 5 km or clearing some filters.`
                    : `Nothing matched within ${state.radius} km. Try clearing some filters or picking another location.`
                  : 'No active listings match your current filters. Clear filters to see all PGs.'
              }
              actions={
                <>
                  {state.hasGeo && state.radius < 5 ? (
                    <button
                      type="button"
                      onClick={handleWidenRadius}
                      className="nb-btn bg-green-dark text-cream"
                    >
                      Widen radius to 5 km
                    </button>
                  ) : null}
                  {hasActiveFilters ? (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="nb-btn bg-cream text-ink"
                    >
                      Clear filters
                    </button>
                  ) : null}
                </>
              }
            />
          ) : null}

          {!isLoading && !apiError && listings.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5">
                {listings.map((listing) => {
                  const coords = listing.location?.coordinates;
                  const fallbackDist =
                    state.hasGeo &&
                    typeof listing.distanceKm !== 'number' &&
                    Array.isArray(coords)
                      ? haversineKm(
                          state.searchCenter.lat,
                          state.searchCenter.lng,
                          coords[1],
                          coords[0],
                        )
                      : null;

                  return (
                    <ListingCard
                      key={listing._id}
                      listing={listing}
                      layout="horizontal"
                      fallbackDistanceKm={fallbackDist}
                      searchCenter={state.searchCenter}
                      isHighlighted={selectedListingId === listing._id}
                      onHighlight={() => setSelectedListingId(listing._id)}
                      onClearHighlight={() =>
                        setSelectedListingId((current) =>
                          current === listing._id ? null : current,
                        )
                      }
                    />
                  );
                })}
              </div>

              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                total={meta.total}
                showWhenSinglePage
                onPageChange={(nextPage) => updateUrlState({ page: nextPage })}
              />
            </>
          ) : null}
        </div>

        <div
          className={`${mobileView === 'map' ? 'block' : 'hidden'} lg:block lg:sticky lg:top-6`}
        >
          <MapView
            listings={listings}
            searchCenter={state.searchCenter}
            radiusKm={state.radius}
            selectedListingId={selectedListingId}
            onSelectListing={setSelectedListingId}
            onMapPick={handleMapPick}
            onOpenListing={(id) => {
              const target = state.searchCenter
                ? `/listings/${id}?lat=${encodeURIComponent(state.searchCenter.lat)}&lng=${encodeURIComponent(state.searchCenter.lng)}`
                : `/listings/${id}`;
              navigate(target);
            }}
            isVisible={mobileView === 'map'}
          />
        </div>
      </div>
    </div>
  );
}
