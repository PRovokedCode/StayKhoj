import { Link, useLocation } from 'react-router-dom';
import { MAX_COMPARE_ITEMS } from '../constants/config.js';
import { useCompare } from '../context/CompareContext.jsx';
import { CloseIcon } from './Icons.jsx';

export default function CompareTray() {
  const {
    compareItems,
    compareCount,
    compareNotice,
    clearCompareNotice,
    removeFromCompare,
    clearCompare,
  } = useCompare();
  const location = useLocation();

  if (compareCount === 0 && !compareNotice) {
    return null;
  }

  if (location.pathname === '/compare' && !compareNotice) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Compare tray"
      className="sticky bottom-0 z-[1000] border-t-[3px] border-ink bg-cream text-ink shadow-lg"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-3 sm:px-6 lg:px-8 space-y-2">
        {compareNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 border-2 border-ink bg-yellow px-3 py-1.5 text-body text-ink"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
                HEADS UP
              </span>
              <span>{compareNotice}</span>
            </div>
            <button
              type="button"
              onClick={clearCompareNotice}
              aria-label="Dismiss compare notice"
              className="inline-flex min-h-[36px] items-center px-2 font-mono text-label uppercase text-ink underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {compareCount > 0 && location.pathname !== '/compare' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block border-2 border-ink bg-yellow px-2.5 py-1 font-mono text-label uppercase text-ink tabular-nums">
                Compare ({compareCount}/{MAX_COMPARE_ITEMS})
              </span>

              {compareItems.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-2 border-2 border-ink bg-cream-2 pl-3 pr-1 py-1 text-body text-ink max-w-[220px]"
                >
                  <span className="truncate">{item.title}</span>
                  <button
                    type="button"
                    onClick={() => removeFromCompare(item.id)}
                    aria-label={`Remove ${item.title} from compare`}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center border-2 border-ink bg-cream text-ink"
                  >
                    <CloseIcon size={12} />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="nb-btn bg-cream text-ink"
              >
                Clear
              </button>
              <Link to="/compare" className="nb-btn bg-green-dark text-cream">
                Compare ({compareCount}/{MAX_COMPARE_ITEMS})
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
