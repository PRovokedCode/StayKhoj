import ErrorState from './ErrorState.jsx';
import Pagination from './Pagination.jsx';
import RatingStars from './RatingStars.jsx';

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function formatReviewDate(isoString) {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return dateFormatter.format(date);
}

export default function ReviewList({
  reviews = [],
  meta = null,
  isLoading = false,
  error = null,
  onRetry = null,
  onPageChange = null,
  canModerate = false,
  deletingReviewId = null,
  onDeleteReview = null,
}) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border-2 border-ink bg-cream-2 p-4 font-mono text-label uppercase text-ink-2 motion-safe:animate-pulse"
      >
        Loading reviews…
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        kicker="REVIEWS ERROR"
        title="Unable to load reviews"
        message={error.message || 'Could not load reviews for this listing.'}
        onRetry={onRetry}
      />
    );
  }

  if (!reviews || reviews.length === 0) {
    return (
      <div className="border-[3px] border-ink bg-cream-2 p-4 space-y-1">
        <p className="font-mono text-label uppercase text-ink">
          No reviews yet
        </p>
        <p className="text-body text-ink-2">
          Be the first seeker to share feedback on this PG.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-4">
        {reviews.map((review) => (
          <li
            key={review._id}
            className="border-[3px] border-ink bg-cream p-4 shadow-sm space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-body-strong text-ink">
                {review.user?.name || 'Seeker'}
              </span>
              <span className="font-mono text-kicker uppercase text-ink-2">
                {formatReviewDate(review.createdAt)}
              </span>
            </div>

            <RatingStars
              avgRating={review.rating}
              reviewCount={1}
              label={`${review.rating} / 5`}
            />

            <p className="max-w-[70ch] text-body text-ink">{review.comment}</p>

            {canModerate && onDeleteReview ? (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={deletingReviewId === review._id}
                  onClick={() => onDeleteReview(review)}
                  className="min-h-[44px] border-2 border-ink bg-orange px-3 py-1 font-mono text-kicker uppercase text-ink disabled:opacity-50"
                >
                  {deletingReviewId === review._id
                    ? 'Removing…'
                    : 'Remove review'}
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {meta && meta.totalPages > 1 && onPageChange ? (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          onPageChange={onPageChange}
        />
      ) : null}
    </div>
  );
}
