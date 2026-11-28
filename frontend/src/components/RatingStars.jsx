import { StarIcon } from './Icons.jsx';

export default function RatingStars({
  avgRating = 0,
  reviewCount = 0,
  compact = false,
  label = null,
}) {
  const numericRating = Number(avgRating) || 0;
  const count = Number(reviewCount) || 0;

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-label uppercase text-ink tabular-nums">
        <StarIcon filled={count > 0} size={14} />
        <span>{count > 0 ? numericRating.toFixed(1) : 'NEW'}</span>
        {count > 0 ? <span className="text-ink-2">({count})</span> : null}
      </span>
    );
  }

  const roundedStars = Math.round(numericRating);
  const displayLabel =
    label ??
    (count > 0
      ? `${numericRating.toFixed(1)} (${count} ${count === 1 ? 'review' : 'reviews'})`
      : 'No reviews yet');

  return (
    <div className="inline-flex items-center gap-2 font-mono text-label uppercase text-ink tabular-nums">
      <div className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIcon key={star} filled={star <= roundedStars} size={15} />
        ))}
      </div>
      <span>{displayLabel}</span>
    </div>
  );
}
