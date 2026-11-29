import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { reviewListing } from '../../api/admin.js';
import { getListingById } from '../../api/listings.js';
import { deleteReview, getListingReviews } from '../../api/reviews.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import FormAlert from '../../components/FormAlert.jsx';
import FormField from '../../components/FormField.jsx';
import ListingLocationMap from '../../components/ListingLocationMap.jsx';
import Loader from '../../components/Loader.jsx';
import PhotoGallery from '../../components/PhotoGallery.jsx';
import RatingStars from '../../components/RatingStars.jsx';
import ReviewList from '../../components/ReviewList.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getAmenityLabel } from '../../constants/amenities.js';
import { PAGINATION } from '../../constants/config.js';
import {
  FOOD_OPTION_LABELS,
  GENDER_PREFERENCE_LABELS,
  LISTING_STATUSES,
  SHARING_TYPE_LABELS,
} from '../../constants/enums.js';
import { formatCurrency, formatRent } from '../../utils/format.js';

export default function AdminListingReviewPage() {
  const { id } = useParams();
  const location = useLocation();
  const reasonRef = useRef(null);

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [isRejectFormOpen, setIsRejectFormOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [actionError, setActionError] = useState('');
  const [decisionNotice, setDecisionNotice] = useState(null);
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [reviewsMeta, setReviewsMeta] = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(null);
  const [reviewPaging, setReviewPaging] = useState({ id, page: 1 });
  const [reviewRetryCounter, setReviewRetryCounter] = useState(0);

  const [pendingDeleteReview, setPendingDeleteReview] = useState(null);
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [reviewNotice, setReviewNotice] = useState('');

  const reviewPage = reviewPaging.id === id ? reviewPaging.page : 1;

  useEffect(() => {
    let cancelled = false;

    async function fetchListing() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const { data } = await getListingById(id);
        if (!cancelled) {
          setListing(data || null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error);
        }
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
  }, [id, retryCounter]);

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
          setReviewsError(error);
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

  const backTarget = `/admin/listings${location.state?.fromSearch || ''}`;

  async function handleApprove() {
    if (!listing || isSubmittingDecision) {
      return;
    }

    setIsSubmittingDecision(true);
    setActionError('');
    setReasonError('');
    setDecisionNotice(null);

    try {
      const { data } = await reviewListing(listing._id, {
        decision: 'approve',
      });
      setListing(data);
      setIsRejectFormOpen(false);
      setRejectionReason('');
      setDecisionNotice({
        variant: 'success',
        message:
          'Listing approved. Status is now Active and visible in public search.',
      });
    } catch (error) {
      setActionError(error.message || 'Could not approve this listing.');
    } finally {
      setIsSubmittingDecision(false);
    }
  }

  function handleOpenRejectForm() {
    setIsRejectFormOpen(true);
    setReasonError('');
    setActionError('');
    setTimeout(() => {
      reasonRef.current?.focus();
    }, 0);
  }

  async function handleRejectSubmit(event) {
    event.preventDefault();
    if (!listing || isSubmittingDecision) {
      return;
    }

    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      setReasonError('Enter a rejection reason to show the owner.');
      reasonRef.current?.focus();
      return;
    }

    setIsSubmittingDecision(true);
    setActionError('');
    setReasonError('');
    setDecisionNotice(null);

    try {
      const { data } = await reviewListing(listing._id, {
        decision: 'reject',
        reason: trimmed,
      });
      setListing(data);
      setIsRejectFormOpen(false);
      setRejectionReason('');
      setDecisionNotice({
        variant: 'warning',
        message:
          'Listing rejected. The rejection reason is now visible to the owner.',
      });
    } catch (error) {
      if (error.fields?.reason) {
        setReasonError(error.fields.reason);
      }
      setActionError(error.message || 'Could not reject this listing.');
    } finally {
      setIsSubmittingDecision(false);
    }
  }

  async function handleConfirmDeleteReview() {
    if (!pendingDeleteReview) {
      return;
    }

    const targetId = pendingDeleteReview._id;
    setDeletingReviewId(targetId);
    setActionError('');
    setReviewNotice('');

    try {
      await deleteReview(targetId);
      setPendingDeleteReview(null);
      setReviewNotice(
        'Removed review and recalculated listing average rating.',
      );
      setReviewRetryCounter((n) => n + 1);
      const { data: refreshedListing } = await getListingById(id);
      setListing(refreshedListing || null);
    } catch (error) {
      setActionError(error.message || 'Could not remove review.');
      setPendingDeleteReview(null);
    } finally {
      setDeletingReviewId(null);
    }
  }

  if (isLoading) {
    return <Loader count={3} label="Loading listing for review…" />;
  }

  if (loadError || !listing) {
    return (
      <div className="space-y-4">
        <ErrorState
          kicker="REVIEW ERROR"
          title="Unable to load listing"
          message={loadError?.message || 'Listing could not be found.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
        <Link to={backTarget} className="nb-btn bg-cream text-ink">
          Back to listings
        </Link>
      </div>
    );
  }

  const amenities = Array.isArray(listing.amenities) ? listing.amenities : [];

  return (
    <section aria-labelledby="admin-review-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTarget}
          className="inline-flex min-h-[44px] items-center font-mono text-label uppercase text-ink underline decoration-2 underline-offset-4"
        >
          ← Back to listings
        </Link>

        <StatusBadge type="listing" status={listing.status} />
      </div>

      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Listing verification
        </span>
        <h1
          id="admin-review-heading"
          className="font-body text-[1.75rem] font-bold leading-[1.2] text-ink"
        >
          {listing.title}
        </h1>
        <p className="text-body text-ink-2">{listing.address}</p>
      </div>

      {decisionNotice ? (
        <div
          role="status"
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-3 border-[3px] border-ink p-4 shadow-sm ${
            decisionNotice.variant === 'success'
              ? 'bg-green-dark text-cream'
              : 'bg-yellow text-ink'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 text-body">
            <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
              DONE
            </span>
            <span>{decisionNotice.message}</span>
          </div>
          {listing.status === LISTING_STATUSES.ACTIVE ? (
            <Link
              to={`/listings/${listing._id}`}
              className="nb-btn bg-cream text-ink"
            >
              View public page
            </Link>
          ) : null}
        </div>
      ) : null}

      <FormAlert message={actionError} />

      {listing.status === LISTING_STATUSES.REJECTED &&
      listing.rejectionReason ? (
        <div
          role="note"
          className="border-[3px] border-ink bg-orange p-4 text-ink space-y-1.5"
        >
          <span className="inline-block bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
            REJECTED
          </span>
          <p className="text-body text-ink">{listing.rejectionReason}</p>
        </div>
      ) : null}

      <div className="border-[3px] border-ink bg-cream-2 p-5 shadow-sm space-y-4">
        <div className="space-y-1">
          <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
            Moderation decision
          </span>
          <p className="text-body text-ink-2">
            Inspect photos, details, and map coordinates before approving or
            rejecting this PG listing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={
              isSubmittingDecision || listing.status === LISTING_STATUSES.ACTIVE
            }
            onClick={handleApprove}
            className="nb-btn bg-green-dark text-cream"
          >
            {listing.status === LISTING_STATUSES.ACTIVE
              ? 'Approved (Active)'
              : isSubmittingDecision
                ? 'Updating…'
                : 'Approve listing'}
          </button>

          <button
            type="button"
            disabled={isSubmittingDecision}
            onClick={handleOpenRejectForm}
            className="nb-btn bg-orange text-ink"
          >
            {listing.status === LISTING_STATUSES.REJECTED
              ? 'Update rejection reason'
              : 'Reject listing'}
          </button>
        </div>

        {isRejectFormOpen ? (
          <form
            noValidate
            onSubmit={handleRejectSubmit}
            className="border-t-2 border-ink pt-4 space-y-4"
          >
            <FormField
              id="rejection-reason"
              label="Rejection reason (required)"
              error={reasonError}
              hint="Shown to the owner so they know what to fix before resubmitting."
            >
              <textarea
                ref={reasonRef}
                id="rejection-reason"
                name="reason"
                rows={3}
                value={rejectionReason}
                onChange={(event) => {
                  setRejectionReason(event.target.value);
                  if (reasonError) {
                    setReasonError('');
                  }
                }}
                placeholder="e.g., Photos do not match the listed address. Please upload clear room photos."
                aria-invalid={Boolean(reasonError)}
                aria-describedby={
                  reasonError
                    ? 'rejection-reason-error'
                    : 'rejection-reason-hint'
                }
                className="nb-input min-h-[100px] resize-y"
              />
            </FormField>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isSubmittingDecision}
                className="nb-btn bg-orange text-ink"
              >
                {isSubmittingDecision ? 'Rejecting…' : 'Confirm rejection'}
              </button>
              <button
                type="button"
                disabled={isSubmittingDecision}
                onClick={() => {
                  setIsRejectFormOpen(false);
                  setReasonError('');
                }}
                className="nb-btn bg-cream text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}
      </div>

      <PhotoGallery images={listing.images} title={listing.title} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="nb-card p-5 space-y-4">
          <h2 className="font-display text-display-sm uppercase text-ink">
            Property details
          </h2>

          <dl className="grid grid-cols-2 gap-4 text-body">
            <div>
              <dt className="font-mono text-kicker uppercase text-ink-2">
                Monthly rent
              </dt>
              <dd className="font-bold text-ink tabular-nums">
                {formatRent(listing.rent)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-kicker uppercase text-ink-2">
                Security deposit
              </dt>
              <dd className="font-bold text-ink tabular-nums">
                {formatCurrency(listing.deposit ?? 0)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-kicker uppercase text-ink-2">
                Sharing type
              </dt>
              <dd className="text-ink">
                {SHARING_TYPE_LABELS[listing.sharingType] ||
                  listing.sharingType}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-kicker uppercase text-ink-2">
                Gender preference
              </dt>
              <dd className="text-ink">
                {GENDER_PREFERENCE_LABELS[listing.genderPreference] ||
                  listing.genderPreference}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-kicker uppercase text-ink-2">
                Food
              </dt>
              <dd className="text-ink">
                {FOOD_OPTION_LABELS[listing.food] || listing.food}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-kicker uppercase text-ink-2">
                Owner
              </dt>
              <dd className="text-ink">
                {listing.owner?.name || 'Unknown Owner'}
                {listing.owner?.phone ? ` · ${listing.owner.phone}` : ''}
              </dd>
            </div>
          </dl>

          <div className="border-t-2 border-ink pt-3 space-y-2">
            <p className="font-mono text-kicker uppercase text-ink-2">
              Description
            </p>
            <p className="max-w-[70ch] text-body text-ink whitespace-pre-line">
              {listing.description || 'No description provided.'}
            </p>
          </div>

          <div className="border-t-2 border-ink pt-3 space-y-2">
            <p className="font-mono text-kicker uppercase text-ink-2">
              Amenities
            </p>
            {amenities.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {amenities.map((item) => (
                  <span
                    key={item}
                    className="rounded-pill border-2 border-ink bg-cream-2 px-3 py-1 font-mono text-kicker uppercase text-ink"
                  >
                    {getAmenityLabel(item)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-body text-ink-2">None listed.</p>
            )}
          </div>
        </div>

        <div className="nb-card p-5 space-y-4">
          <h2 className="font-display text-display-sm uppercase text-ink">
            Submitted location
          </h2>
          <ListingLocationMap
            coordinates={listing.location?.coordinates}
            title={listing.title}
            address={listing.address}
          />
        </div>
      </div>

      <div className="nb-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-ink pb-3">
          <h2 className="font-display text-display-sm uppercase text-ink">
            Reviews moderation
          </h2>
          <RatingStars
            avgRating={listing.avgRating}
            reviewCount={listing.reviewCount}
          />
        </div>

        {reviewNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="border-2 border-ink bg-green-dark p-3 text-body text-cream"
          >
            {reviewNotice}
          </div>
        ) : null}

        <ReviewList
          reviews={reviews}
          meta={reviewsMeta}
          isLoading={reviewsLoading}
          error={reviewsError}
          onRetry={() => setReviewRetryCounter((n) => n + 1)}
          onPageChange={(nextPage) => setReviewPaging({ id, page: nextPage })}
          canModerate
          deletingReviewId={deletingReviewId}
          onDeleteReview={(review) => setPendingDeleteReview(review)}
        />
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteReview)}
        title="Remove review?"
        message={
          pendingDeleteReview
            ? `Permanently delete this review by ${pendingDeleteReview.user?.name || 'seeker'}? The listing rating will recalculate.`
            : ''
        }
        confirmLabel="Remove review"
        cancelLabel="Cancel"
        isPending={Boolean(deletingReviewId)}
        onConfirm={handleConfirmDeleteReview}
        onCancel={() => {
          if (!deletingReviewId) {
            setPendingDeleteReview(null);
          }
        }}
      />
    </section>
  );
}
