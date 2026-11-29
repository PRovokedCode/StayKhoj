import { Link } from 'react-router-dom';
import { getAmenityLabel } from '../constants/amenities.js';
import {
  FOOD_OPTION_LABELS,
  GENDER_PREFERENCE_LABELS,
  SHARING_TYPE_LABELS,
} from '../constants/enums.js';
import { formatCurrency, formatDistance, formatRent } from '../utils/format.js';
import { CloseIcon } from './Icons.jsx';

function getBestSet(entries, selector, mode = 'min') {
  const values = entries
    .map((entry) => ({ id: entry.listing._id, value: selector(entry) }))
    .filter(
      (item) => typeof item.value === 'number' && Number.isFinite(item.value),
    );

  if (values.length < 2) {
    return new Set();
  }

  const nums = values.map((v) => v.value);
  const target = mode === 'min' ? Math.min(...nums) : Math.max(...nums);
  const allEqual = nums.every((v) => v === target);
  if (allEqual) {
    return new Set();
  }

  return new Set(values.filter((v) => v.value === target).map((v) => v.id));
}

export default function CompareTable({ entries = [], onRemove }) {
  const bestRentIds = getBestSet(entries, (e) => e.listing.rent, 'min');
  const bestDistanceIds = getBestSet(entries, (e) => e.distanceKm, 'min');
  const bestRatingIds = getBestSet(
    entries,
    (e) => (e.listing.reviewCount > 0 ? e.listing.avgRating : null),
    'max',
  );

  const rows = [
    {
      key: 'rent',
      label: 'Monthly rent',
      bestIds: bestRentIds,
      render: ({ listing }) => (
        <span className="font-display text-display-sm text-ink tabular-nums">
          {formatRent(listing.rent)}
        </span>
      ),
    },
    {
      key: 'deposit',
      label: 'Security deposit',
      bestIds: new Set(),
      render: ({ listing }) => (
        <span className="tabular-nums">{formatCurrency(listing.deposit)}</span>
      ),
    },
    {
      key: 'distance',
      label: 'Distance',
      bestIds: bestDistanceIds,
      render: ({ distanceKm }) =>
        typeof distanceKm === 'number' ? (
          <span className="font-mono text-label uppercase tabular-nums">
            {formatDistance(distanceKm)}
          </span>
        ) : (
          <span className="text-ink-2">Not set</span>
        ),
    },
    {
      key: 'sharing',
      label: 'Sharing type',
      bestIds: new Set(),
      render: ({ listing }) =>
        SHARING_TYPE_LABELS[listing.sharingType] || listing.sharingType,
    },
    {
      key: 'gender',
      label: 'Gender preference',
      bestIds: new Set(),
      render: ({ listing }) =>
        GENDER_PREFERENCE_LABELS[listing.genderPreference] ||
        listing.genderPreference,
    },
    {
      key: 'food',
      label: 'Food',
      bestIds: new Set(),
      render: ({ listing }) => FOOD_OPTION_LABELS[listing.food] || listing.food,
    },
    {
      key: 'amenities',
      label: 'Amenities',
      bestIds: new Set(),
      render: ({ listing }) => {
        const list = Array.isArray(listing.amenities) ? listing.amenities : [];
        if (list.length === 0) {
          return <span className="text-ink-2">None</span>;
        }
        return (
          <ul className="flex flex-wrap gap-1.5">
            {list.map((amenity) => (
              <li
                key={amenity}
                className="rounded-pill border-2 border-ink bg-cream px-2 py-0.5 font-mono text-kicker uppercase text-ink"
              >
                {getAmenityLabel(amenity)}
              </li>
            ))}
          </ul>
        );
      },
    },
    {
      key: 'rating',
      label: 'Rating',
      bestIds: bestRatingIds,
      render: ({ listing }) =>
        listing.reviewCount > 0 ? (
          <span className="font-mono text-label uppercase tabular-nums">
            {Number(listing.avgRating).toFixed(1)} ★ ({listing.reviewCount})
          </span>
        ) : (
          <span className="text-ink-2">No reviews</span>
        ),
    },
  ];

  return (
    <div className="overflow-x-auto border-[3px] border-ink bg-cream-2 shadow-md">
      <table className="w-full min-w-[600px] border-collapse text-left">
        <thead>
          <tr className="bg-ink text-cream">
            <th
              scope="col"
              className="sticky left-0 z-10 w-44 border-b-2 border-r-2 border-cream/30 bg-ink p-4 font-display text-[0.875rem] uppercase text-cream"
            >
              Attribute
            </th>
            {entries.map(({ listing }) => (
              <th
                key={listing._id}
                scope="col"
                className="border-b-2 border-r-2 last:border-r-0 border-cream/30 p-4 align-top"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/listings/${listing._id}`}
                    className="font-body text-body-strong text-cream underline decoration-2 underline-offset-4"
                  >
                    {listing.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemove(listing._id)}
                    aria-label={`Remove ${listing.title} from compare`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center border-2 border-cream bg-ink text-cream"
                  >
                    <CloseIcon size={12} />
                  </button>
                </div>
                <p className="mt-1 font-body text-[0.875rem] font-normal text-cream/80">
                  {listing.address}
                </p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b-2 last:border-b-0 border-ink">
              <th
                scope="row"
                className="sticky left-0 z-10 border-r-2 border-ink bg-cream p-4 font-mono text-label uppercase text-ink"
              >
                {row.label}
              </th>
              {entries.map((entry) => {
                const isBest = row.bestIds.has(entry.listing._id);
                return (
                  <td
                    key={`${row.key}-${entry.listing._id}`}
                    className={`border-r-2 last:border-r-0 border-ink p-4 text-body text-ink align-top ${
                      isBest ? 'bg-yellow' : 'bg-cream-2'
                    }`}
                  >
                    {row.render(entry)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
