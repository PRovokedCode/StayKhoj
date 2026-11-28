import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { MAX_COMPARE_ITEMS } from '../constants/config.js';
import { ROLES } from '../constants/enums.js';
import { useCompare } from '../context/CompareContext.jsx';
import { useShortlist } from '../context/ShortlistContext.jsx';
import { HeartIcon } from './Icons.jsx';

export default function ListingActions({
  listing,
  distanceKm = null,
  detailsHref = null,
  onShortlistChanged = null,
}) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { isShortlisted, isToggling, toggleShortlist } = useShortlist();
  const { isInCompare, isFull, addToCompare, removeFromCompare } = useCompare();

  const [actionError, setActionError] = useState('');

  const showShortlist = !isAuthenticated || user?.role === ROLES.SEEKER;
  const saved = showShortlist && isAuthenticated && isShortlisted(listing._id);
  const toggling = isToggling(listing._id);

  const inCompare = isInCompare(listing._id);
  const compareBlocked = !inCompare && isFull;

  async function handleShortlistClick() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setActionError('');
    try {
      const result = await toggleShortlist(listing._id);
      onShortlistChanged?.(listing._id, result.saved);
    } catch (error) {
      setActionError(error?.message || 'Unable to update shortlist.');
    }
  }

  function handleCompareClick() {
    setActionError('');
    if (inCompare) {
      removeFromCompare(listing._id);
      return;
    }
    addToCompare(listing, distanceKm);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {showShortlist ? (
          <button
            type="button"
            disabled={toggling}
            aria-pressed={saved}
            onClick={handleShortlistClick}
            className={`nb-btn gap-1.5 flex-1 ${
              saved ? 'bg-yellow text-ink' : 'bg-cream text-ink'
            }`}
          >
            <HeartIcon filled={saved} size={15} />
            <span>
              {toggling ? 'Saving…' : saved ? 'Shortlisted' : 'Shortlist'}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          disabled={compareBlocked}
          aria-pressed={inCompare}
          onClick={handleCompareClick}
          className={`nb-btn flex-1 ${
            inCompare
              ? 'bg-ink text-cream'
              : compareBlocked
                ? 'bg-cream-2 text-ink-2'
                : 'bg-yellow text-ink'
          }`}
        >
          {inCompare
            ? 'In compare'
            : compareBlocked
              ? `Compare full (${MAX_COMPARE_ITEMS}/${MAX_COMPARE_ITEMS})`
              : 'Add to compare'}
        </button>

        {detailsHref ? (
          <Link to={detailsHref} className="nb-btn bg-cream text-ink w-full">
            View details
          </Link>
        ) : null}
      </div>

      {compareBlocked ? (
        <p className="font-mono text-kicker uppercase text-ink-2">
          Max {MAX_COMPARE_ITEMS} PGs in compare. Remove one to add this PG.
        </p>
      ) : null}

      {actionError ? (
        <p
          role="alert"
          className="border-2 border-ink bg-orange px-2.5 py-1.5 text-body text-ink"
        >
          {actionError}
        </p>
      ) : null}
    </div>
  );
}
