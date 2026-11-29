import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { getAdminListings, getPendingListings } from '../../api/admin.js';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Loader from '../../components/Loader.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { PAGINATION } from '../../constants/config.js';
import {
  LISTING_STATUS_LABELS,
  LISTING_STATUSES,
} from '../../constants/enums.js';
import { formatRent } from '../../utils/format.js';

const VALID_TABS = ['pending', 'active', 'rejected', 'all'];

const TAB_OPTIONS = [
  { value: LISTING_STATUSES.PENDING, label: 'Pending' },
  { value: LISTING_STATUSES.ACTIVE, label: 'Active' },
  { value: LISTING_STATUSES.REJECTED, label: 'Rejected' },
  { value: 'all', label: 'All' },
];

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function formatShortDate(isoString) {
  if (!isoString) {
    return '—';
  }
  const parsed = new Date(isoString);
  return Number.isNaN(parsed.getTime()) ? '—' : dateFormatter.format(parsed);
}

export default function AdminListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const rawStatus = searchParams.get('status') || LISTING_STATUSES.PENDING;
  const activeTab = VALID_TABS.includes(rawStatus)
    ? rawStatus
    : LISTING_STATUSES.PENDING;

  const rawPage = Number(searchParams.get('page') || '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [listings, setListings] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadListings() {
      setIsLoading(true);
      setApiError(null);

      try {
        const result =
          activeTab === LISTING_STATUSES.PENDING
            ? await getPendingListings({
                page,
                limit: PAGINATION.DEFAULT_LIMIT,
              })
            : await getAdminListings({
                status: activeTab === 'all' ? undefined : activeTab,
                page,
                limit: PAGINATION.DEFAULT_LIMIT,
              });

        if (cancelled) {
          return;
        }

        const items = Array.isArray(result.data) ? result.data : [];
        setListings(items);
        setMeta(
          result.meta || {
            page,
            limit: PAGINATION.DEFAULT_LIMIT,
            total: items.length,
            totalPages: items.length > 0 ? 1 : 0,
          },
        );
      } catch (error) {
        if (!cancelled) {
          setApiError(error);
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
  }, [activeTab, page, retryCounter]);

  function handleSelectTab(nextStatus) {
    setSearchParams({ status: nextStatus, page: '1' });
  }

  function handlePageChange(nextPage) {
    setSearchParams({ status: activeTab, page: String(nextPage) });
  }

  const headingLabel =
    activeTab === 'all'
      ? 'All listings'
      : `${LISTING_STATUS_LABELS[activeTab] || activeTab} listings`;

  return (
    <section aria-labelledby="admin-listings-heading" className="space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Listing moderation
        </span>
        <h1
          id="admin-listings-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          {headingLabel}
        </h1>
      </div>

      <div
        role="group"
        aria-label="Filter listings by status"
        className="flex flex-wrap items-center gap-2"
      >
        {TAB_OPTIONS.map((tab) => {
          const isSelected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectTab(tab.value)}
              className={`min-h-[44px] border-2 border-ink px-3.5 py-1.5 font-mono text-label uppercase ${
                isSelected ? 'bg-ink text-cream' : 'bg-cream text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {isLoading ? <Loader count={3} label="Loading listings queue…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="MODERATION ERROR"
          title="Unable to load listings"
          message={apiError.message || 'Could not load admin listings.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && listings.length === 0 ? (
        <EmptyState
          kicker="QUEUE CLEAR"
          title={
            activeTab === LISTING_STATUSES.PENDING
              ? 'No listings awaiting approval'
              : `No ${activeTab === 'all' ? '' : `${activeTab} `}listings found`
          }
          message={
            activeTab === LISTING_STATUSES.PENDING
              ? 'All submitted PGs have been reviewed. Check Active or Rejected listings to inspect past decisions.'
              : 'Switch tabs above to view listings in another status.'
          }
          actionLabel={
            activeTab === 'all' ? 'Back to Overview' : 'View all listings'
          }
          onAction={
            activeTab === 'all' ? undefined : () => handleSelectTab('all')
          }
          actionTo={activeTab === 'all' ? '/admin' : undefined}
        />
      ) : null}

      {!isLoading && !apiError && listings.length > 0 ? (
        <>
          <p className="font-mono text-label uppercase text-ink-2 tabular-nums">
            Showing {listings.length} of {meta.total} listing
            {meta.total === 1 ? '' : 's'}
            {activeTab === LISTING_STATUSES.PENDING ? ' · Oldest first' : ''}
          </p>

          <div className="hidden md:block overflow-x-auto border-[3px] border-ink bg-cream-2 shadow-sm">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-[3px] border-ink bg-ink text-cream font-display text-[0.875rem] uppercase">
                  <th scope="col" className="px-4 py-3">
                    Listing
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Owner
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Rent
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Submitted
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => (
                  <tr
                    key={listing._id}
                    className="border-b-2 border-ink last:border-b-0 bg-cream-2 align-top"
                  >
                    <td className="px-4 py-3 space-y-1">
                      <p className="font-body text-body-strong text-ink">
                        {listing.title}
                      </p>
                      <p className="text-body text-ink-2">{listing.address}</p>
                    </td>
                    <td className="px-4 py-3 text-body text-ink">
                      {listing.owner?.name || 'Unknown Owner'}
                    </td>
                    <td className="px-4 py-3 font-body text-body-strong text-ink whitespace-nowrap tabular-nums">
                      {formatRent(listing.rent)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge type="listing" status={listing.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-kicker uppercase text-ink-2 whitespace-nowrap tabular-nums">
                      {formatShortDate(listing.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/listings/${listing._id}`}
                        state={{ fromSearch: location.search }}
                        className="nb-btn bg-yellow text-ink"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 md:hidden">
            {listings.map((listing) => (
              <article key={listing._id} className="nb-card p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-body text-[1.15rem] font-semibold leading-[1.3] text-ink">
                    {listing.title}
                  </h2>
                  <StatusBadge type="listing" status={listing.status} />
                </div>

                <p className="text-body text-ink-2">{listing.address}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-body text-ink">
                  <span className="font-bold tabular-nums">
                    {formatRent(listing.rent)}
                  </span>
                  <span className="font-mono text-kicker uppercase text-ink-2">
                    Owner: {listing.owner?.name || 'Unknown Owner'}
                  </span>
                </div>

                {listing.status === LISTING_STATUSES.REJECTED &&
                listing.rejectionReason ? (
                  <p className="border-2 border-ink bg-orange p-2.5 text-body text-ink">
                    {listing.rejectionReason}
                  </p>
                ) : null}

                <div className="flex items-center justify-between gap-3 border-t-2 border-ink pt-3">
                  <span className="font-mono text-kicker uppercase text-ink-2">
                    {formatShortDate(listing.createdAt)}
                  </span>
                  <Link
                    to={`/admin/listings/${listing._id}`}
                    state={{ fromSearch: location.search }}
                    className="nb-btn bg-yellow text-ink"
                  >
                    Review
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={handlePageChange}
          />
        </>
      ) : null}
    </section>
  );
}
