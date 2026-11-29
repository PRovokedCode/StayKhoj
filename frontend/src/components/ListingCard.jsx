import { Link } from 'react-router-dom';
import {
  FOOD_OPTION_LABELS,
  GENDER_PREFERENCE_LABELS,
  SHARING_TYPE_LABELS,
} from '../constants/enums.js';
import { formatCurrency, formatDistance } from '../utils/format.js';
import ListingActions from './ListingActions.jsx';
import RatingStars from './RatingStars.jsx';

export default function ListingCard({
  listing,
  fallbackDistanceKm = null,
  searchCenter = null,
  isHighlighted = false,
  layout = 'vertical',
  onHighlight = null,
  onClearHighlight = null,
  onShortlistChanged = null,
}) {
  const isHorizontal = layout === 'horizontal';
  const thumbnail = Array.isArray(listing.images) ? listing.images[0] : null;
  const distanceKm =
    typeof listing.distanceKm === 'number'
      ? listing.distanceKm
      : fallbackDistanceKm;
  const distanceLabel =
    typeof distanceKm === 'number' ? formatDistance(distanceKm) : '';
  const detailsHref = searchCenter
    ? `/listings/${listing._id}?lat=${encodeURIComponent(searchCenter.lat)}&lng=${encodeURIComponent(searchCenter.lng)}`
    : `/listings/${listing._id}`;

  return (
    <article
      onMouseEnter={onHighlight || undefined}
      onMouseLeave={onClearHighlight || undefined}
      onFocus={onHighlight || undefined}
      onBlur={onClearHighlight || undefined}
      className={`nb-card flex ${isHorizontal ? 'flex-col sm:flex-row' : 'flex-col'} ${isHighlighted ? 'nb-card-selected' : ''}`.trim()}
    >
      <Link
        to={detailsHref}
        className={`block bg-cream-2 ${
          isHorizontal
            ? 'border-b-[3px] border-ink sm:w-[196px] xl:w-[216px] sm:shrink-0 sm:border-b-0 sm:border-r-[3px]'
            : 'border-b-[3px] border-ink'
        }`}
      >
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={`${listing.title} photo`}
            width="800"
            height="600"
            loading="lazy"
            className={
              isHorizontal
                ? 'aspect-[4/3] w-full object-cover sm:aspect-auto sm:h-full'
                : 'aspect-[4/3] w-full object-cover'
            }
          />
        ) : (
          <div
            className={`flex items-center justify-center bg-cream-2 font-mono text-label uppercase text-ink-2 ${
              isHorizontal
                ? 'aspect-[4/3] sm:aspect-auto sm:h-full sm:min-h-[180px]'
                : 'aspect-[4/3]'
            }`}
          >
            NO PHOTO
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4">
        <div className="space-y-2">
          <h3 className="font-body text-body-strong text-ink line-clamp-2">
            <Link
              to={detailsHref}
              className="underline decoration-2 underline-offset-4"
            >
              {listing.title}
            </Link>
          </h3>

          <p className="text-body text-ink-2 truncate">{listing.address}</p>

          <div className="flex flex-wrap items-baseline gap-2 pt-1">
            <span className="font-display text-stat text-ink tabular-nums">
              {formatCurrency(listing.rent)}
            </span>
            <span className="font-mono text-label uppercase text-ink-2">
              / month
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {distanceLabel ? (
              <span className="font-mono text-label uppercase text-ink tabular-nums">
                {distanceLabel}
              </span>
            ) : (
              <span className="font-mono text-label uppercase text-ink-2">
                Active PG
              </span>
            )}
            <RatingStars
              avgRating={listing.avgRating}
              reviewCount={listing.reviewCount}
              compact
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {listing.sharingType ? (
              <span className="rounded-pill border-2 border-ink bg-cream px-2.5 py-0.5 font-mono text-kicker uppercase text-ink">
                {SHARING_TYPE_LABELS[listing.sharingType] ||
                  listing.sharingType}
              </span>
            ) : null}
            {listing.genderPreference ? (
              <span className="rounded-pill border-2 border-ink bg-cream px-2.5 py-0.5 font-mono text-kicker uppercase text-ink">
                {GENDER_PREFERENCE_LABELS[listing.genderPreference] ||
                  listing.genderPreference}
              </span>
            ) : null}
            {listing.food ? (
              <span className="rounded-pill border-2 border-ink bg-cream px-2.5 py-0.5 font-mono text-kicker uppercase text-ink">
                {FOOD_OPTION_LABELS[listing.food] || listing.food}
              </span>
            ) : null}
          </div>
        </div>

        <div className="pt-1">
          <ListingActions
            listing={listing}
            distanceKm={distanceKm}
            detailsHref={detailsHref}
            onShortlistChanged={onShortlistChanged}
          />
        </div>
      </div>
    </article>
  );
}
