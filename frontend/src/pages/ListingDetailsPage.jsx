import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { getListingById } from '../api/listings.js';
import { deleteReview, getListingReviews } from '../api/reviews.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorState from '../components/ErrorState.jsx';
import InquiryForm from '../components/InquiryForm.jsx';
import ListingActions from '../components/ListingActions.jsx';
import ListingLocationMap from '../components/ListingLocationMap.jsx';
import PhotoGallery from '../components/PhotoGallery.jsx';
import RatingStars from '../components/RatingStars.jsx';
import ReviewForm from '../components/ReviewForm.jsx';
import ReviewList from '../components/ReviewList.jsx';
import { getAmenityLabel } from '../constants/amenities.js';
import { PAGINATION } from '../constants/config.js';
import {
  ERROR_CODES,
  FOOD_OPTION_LABELS,
  GENDER_PREFERENCE_LABELS,
  LISTING_STATUSES,
  ROLES,
  SHARING_TYPE_LABELS,
} from '../constants/enums.js';
import { haversineKm } from '../utils/distance.js';
import { formatCurrency, formatDistance } from '../utils/format.js';
import { isValidCoords, toLeaflet } from '../utils/geo.js';

export default function ListingDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const [silentRefreshCounter, setSilentRefreshCounter] = useState(0);

  const [reviews, setReviews] = useState([]);
  const [reviewsMeta, setReviewsMeta] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(null);
  const [reviewPaging, setReviewPaging] = useState({ id, page: 1 });
  const [reviewRetryCounter, setReviewRetryCounter] = useState(0);
  const [pendingDeleteReview, setPendingDeleteReview] = useState(null);
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [reviewModNotice, setReviewModNotice] = useState('');
  const [reviewModError, setReviewModError] = useState('');

  const reviewPage = reviewPaging.id === id ? reviewPaging.page : 1;

  const searchCenter = useMemo(() => {
    const rawLat = searchParams.get('lat');
    const rawLng = searchParams.get('lng');
    const lat = rawLat !== null && rawLat !== '' ? Number(rawLat) : NaN;
    const lng = rawLng !== null && rawLng !== '' ? Number(rawLng) : NaN;
    if (isValidCoords(lat, lng)) {
      return { lat, lng };
    }
    return null;
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;

    async function fetchListing() {
      setIsLoading(true);
      setIsNotFound(false);
      setApiError(null);

      try {
        const { data } = await getListingById(id);
        if (cancelled) {
          return;
        }
        if (!data || data.status !== LISTING_STATUSES.ACTIVE) {
          setListing(null);
          setIsNotFound(true);
          return;
        }
        setListing(data);
      } catch (error) {
        if (cancelled) {
          return;
        }
        if (error?.code === ERROR_CODES.NOT_FOUND || error?.status === 404) {
          setIsNotFound(true);
        } else {
          setApiError(error);
        }
        setListing(null);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchListing();

    return () => {
      cancelled = true;
    };
  }, [id, retryCounter, isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    async function fetchReviews() {
      setReviewsLoading(true);
      setReviewsError(null);

      try {
        const { data, meta } = await getListingReviews(id, {
          page: reviewPage,
          limit: PAGINATION.DEFAULT_LIMIT,
        });
        if (!cancelled) {
          setReviews(Array.isArray(data) ? data : []);
          setReviewsMeta(meta || null);
        }
      } catch (error) {
        if (!cancelled) {
          if (error?.code === ERROR_CODES.NOT_FOUND || error?.status === 404) {
            setReviews([]);
          } else {
            setReviewsError(error);
          }
        }
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    }

    fetchReviews();

    return () => {
      cancelled = true;
    };
  }, [id, reviewPage, reviewRetryCounter]);

  useEffect(() => {
    if (silentRefreshCounter === 0) {
      return undefined;
    }

    let cancelled = false;
    async function refreshListingSilently() {
      try {
        const { data } = await getListingById(id);
        if (!cancelled && data && data.status === LISTING_STATUSES.ACTIVE) {
          setListing(data);
        }
      } catch {
        // Keep existing listing view if silent refresh fails
      }
    }

    refreshListingSilently();
    return () => {
      cancelled = true;
    };
  }, [id, silentRefreshCounter]);

  function handleReviewSaved() {
    setReviewRetryCounter((n) => n + 1);
    setSilentRefreshCounter((n) => n + 1);
  }

  async function handleConfirmAdminDeleteReview() {
    if (!pendingDeleteReview) {
      return;
    }

    const targetId = pendingDeleteReview._id;
    setDeletingReviewId(targetId);
    setReviewModError('');
    setReviewModNotice('');

    try {
      await deleteReview(targetId);
      setPendingDeleteReview(null);
      setReviewModNotice('Removed inappropriate review.');
      handleReviewSaved();
    } catch (error) {
      setReviewModError(error.message || 'Could not remove review.');
      setPendingDeleteReview(null);
    } finally {
      setDeletingReviewId(null);
    }
  }

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-6">
        <div className="border-2 border-ink bg-cream-2 p-4 font-mono text-label uppercase text-ink-2 motion-safe:animate-pulse">
          Loading listing…
        </div>
        <div className="h-72 border-2 border-ink bg-cream-2 motion-safe:animate-pulse" />
      </div>
    );
  }

  if (isNotFound) {
    return (
      <section
        aria-labelledby="listing-not-found-heading"
        className="mx-auto max-w-[600px] nb-card p-4 sm:p-6 space-y-4"
      >
        <span className="inline-block border-2 border-ink bg-yellow px-2 py-0.5 font-mono text-kicker uppercase text-ink">
          Not found
        </span>
        <h1
          id="listing-not-found-heading"
          className="font-display text-display-md uppercase text-ink"
        >
          Listing not available
        </h1>
        <p className="max-w-[70ch] text-body text-ink-2">
          This PG listing does not exist or is not currently active.
        </p>
        <div className="pt-2">
          <Link to="/search" className="nb-btn bg-green-dark text-cream">
            Browse active PGs
          </Link>
        </div>
      </section>
    );
  }

  if (apiError || !listing) {
    return (
      <div className="mx-auto max-w-[700px]">
        <ErrorState
          kicker="LISTING ERROR"
          title="Could not load PG details"
          message={
            apiError?.message || 'Unable to load this listing right now.'
          }
          onRetry={() => setRetryCounter((n) => n + 1)}
          extraAction={
            <Link to="/search" className="nb-btn bg-cream text-ink">
              Back to search
            </Link>
          }
        />
      </div>
    );
  }

  const listingCoords = toLeaflet(listing.location?.coordinates);
  const distanceKm =
    searchCenter && listingCoords
      ? haversineKm(
          searchCenter.lat,
          searchCenter.lng,
          listingCoords[0],
          listingCoords[1],
        )
      : null;
  const distanceText =
    typeof distanceKm === 'number' ? formatDistance(distanceKm) : '';

  const amenitiesList = Array.isArray(listing.amenities)
    ? listing.amenities
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/search"
          className="inline-flex min-h-[44px] items-center font-mono text-label uppercase text-ink underline decoration-2 underline-offset-4"
        >
          Back to search results
        </Link>

        {listing.status === LISTING_STATUSES.ACTIVE ? (
          <span className="inline-block -rotate-4 border-[3px] border-ink bg-yellow px-3 py-1 font-display text-[0.875rem] uppercase text-ink shadow-sm">
            Admin-verified
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6 items-start">
        <div className="space-y-6">
          <PhotoGallery images={listing.images} title={listing.title} />

          <section
            aria-labelledby="about-pg-heading"
            className="nb-card p-4 sm:p-6 space-y-4"
          >
            <h2
              id="about-pg-heading"
              className="font-display text-display-sm uppercase text-ink"
            >
              About this PG
            </h2>
            <p className="max-w-[70ch] whitespace-pre-line text-body text-ink">
              {listing.description || 'No additional description provided.'}
            </p>
          </section>

          <section
            aria-labelledby="amenities-heading"
            className="nb-card p-4 sm:p-6 space-y-4"
          >
            <h2
              id="amenities-heading"
              className="font-display text-display-sm uppercase text-ink"
            >
              Amenities
            </h2>
            {amenitiesList.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {amenitiesList.map((amenity) => (
                  <li
                    key={amenity}
                    className="rounded-pill border-2 border-ink bg-cream px-3 py-1 font-mono text-label uppercase text-ink"
                  >
                    {getAmenityLabel(amenity)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body text-ink-2">No amenities listed.</p>
            )}
          </section>

          <section
            aria-labelledby="location-heading"
            className="nb-card p-4 sm:p-6 space-y-4"
          >
            <h2
              id="location-heading"
              className="font-display text-display-sm uppercase text-ink"
            >
              Location
            </h2>
            <p className="text-body text-ink-2">{listing.address}</p>
            <ListingLocationMap
              coordinates={listing.location?.coordinates}
              title={listing.title}
              address={listing.address}
            />
          </section>
        </div>

        <aside
          aria-label="Listing summary"
          className="nb-card-featured p-4 sm:p-6 space-y-5 lg:sticky lg:top-6"
        >
          <div className="space-y-2 border-b-[3px] border-ink pb-4">
            <h1 className="font-body text-[1.75rem] font-bold leading-tight text-ink">
              {listing.title}
            </h1>
            <p className="text-body text-ink-2">{listing.address}</p>
            {distanceText ? (
              <p className="font-mono text-label uppercase text-ink tabular-nums">
                {distanceText}
              </p>
            ) : null}
          </div>

          <div className="space-y-2 border-b-[3px] border-ink pb-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display text-stat text-ink tabular-nums">
                {formatCurrency(listing.rent)}
              </span>
              <span className="font-mono text-label uppercase text-ink-2">
                / month
              </span>
            </div>
            <p className="font-mono text-label uppercase text-ink tabular-nums">
              Deposit: {formatCurrency(listing.deposit)}
            </p>
          </div>

          <div className="space-y-3 border-b-[3px] border-ink pb-4">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-pill border-2 border-ink bg-cream px-3 py-1 font-mono text-kicker uppercase text-ink">
                {SHARING_TYPE_LABELS[listing.sharingType] ||
                  listing.sharingType}{' '}
                sharing
              </span>
              <span className="rounded-pill border-2 border-ink bg-cream px-3 py-1 font-mono text-kicker uppercase text-ink">
                {GENDER_PREFERENCE_LABELS[listing.genderPreference] ||
                  listing.genderPreference}
              </span>
              <span className="rounded-pill border-2 border-ink bg-cream px-3 py-1 font-mono text-kicker uppercase text-ink">
                {FOOD_OPTION_LABELS[listing.food] || listing.food}
              </span>
            </div>

            <RatingStars
              avgRating={listing.avgRating}
              reviewCount={listing.reviewCount}
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <p className="font-mono text-label uppercase text-ink-2">
                Listed by
              </p>
              <p className="font-body text-body-strong text-ink">
                {listing.owner?.name || 'PG Owner'}
              </p>

              {isAuthenticated && listing.owner?.phone ? (
                <p className="font-mono text-label uppercase text-ink">
                  Phone:{' '}
                  <a
                    href={`tel:${listing.owner.phone}`}
                    className="underline decoration-2 underline-offset-4"
                  >
                    {listing.owner.phone}
                  </a>
                </p>
              ) : !isAuthenticated ? (
                <p className="text-body text-ink-2">
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="font-bold text-ink underline decoration-2 underline-offset-4"
                  >
                    Log in
                  </Link>{' '}
                  to view owner contact details.
                </p>
              ) : null}
            </div>

            <div className="border-t-[3px] border-ink pt-4 space-y-3">
              <InquiryForm listingId={listing._id} />
              <ListingActions listing={listing} distanceKm={distanceKm} />
            </div>
          </div>
        </aside>
      </div>

      <section
        aria-labelledby="reviews-heading"
        className="nb-card p-4 sm:p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-ink pb-3">
          <h2
            id="reviews-heading"
            className="font-display text-display-sm uppercase text-ink"
          >
            Reviews
          </h2>
          <RatingStars
            avgRating={listing.avgRating}
            reviewCount={listing.reviewCount}
          />
        </div>

        <ReviewForm
          listingId={listing._id}
          existingReview={
            user
              ? reviews.find((rev) => rev.user?._id === user._id) || null
              : null
          }
          onReviewSaved={handleReviewSaved}
        />

        {reviewModError ? (
          <div
            role="alert"
            className="border-2 border-ink bg-orange p-3 text-body text-ink"
          >
            {reviewModError}
          </div>
        ) : null}

        {reviewModNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="border-2 border-ink bg-green-dark p-3 text-body text-cream"
          >
            {reviewModNotice}
          </div>
        ) : null}

        <ReviewList
          reviews={reviews}
          meta={reviewsMeta}
          isLoading={reviewsLoading}
          error={reviewsError}
          onRetry={() => setReviewRetryCounter((n) => n + 1)}
          onPageChange={(nextPage) => setReviewPaging({ id, page: nextPage })}
          canModerate={user?.role === ROLES.ADMIN}
          deletingReviewId={deletingReviewId}
          onDeleteReview={(review) => setPendingDeleteReview(review)}
        />
      </section>

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteReview)}
        title="Remove review?"
        message={
          pendingDeleteReview
            ? `Permanently delete this review by ${pendingDeleteReview.user?.name || 'seeker'}?`
            : ''
        }
        confirmLabel="Remove review"
        cancelLabel="Cancel"
        isPending={Boolean(deletingReviewId)}
        onConfirm={handleConfirmAdminDeleteReview}
        onCancel={() => {
          if (!deletingReviewId) {
            setPendingDeleteReview(null);
          }
        }}
      />
    </div>
  );
}
