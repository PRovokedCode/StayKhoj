import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { deleteListing, getMyListings } from '../../api/listings.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import FormAlert from '../../components/FormAlert.jsx';
import { CloseIcon } from '../../components/Icons.jsx';
import Loader from '../../components/Loader.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { PAGINATION } from '../../constants/config.js';
import {
  FOOD_OPTION_LABELS,
  GENDER_PREFERENCE_LABELS,
  LISTING_STATUS_LABELS,
  LISTING_STATUSES,
  SHARING_TYPE_LABELS,
} from '../../constants/enums.js';
import { formatRent } from '../../utils/format.js';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All' },
  {
    value: LISTING_STATUSES.PENDING,
    label: LISTING_STATUS_LABELS[LISTING_STATUSES.PENDING],
  },
  {
    value: LISTING_STATUSES.ACTIVE,
    label: LISTING_STATUS_LABELS[LISTING_STATUSES.ACTIVE],
  },
  {
    value: LISTING_STATUSES.REJECTED,
    label: LISTING_STATUS_LABELS[LISTING_STATUSES.REJECTED],
  },
];

export default function MyListingsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const routeNotice = location.state?.notice || '';
  const [notice, setNotice] = useState(routeNotice);
  const [prevRouteNotice, setPrevRouteNotice] = useState(routeNotice);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [listings, setListings] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [retryCounter, setRetryCounter] = useState(0);

  const [pendingDelete, setPendingDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (prevRouteNotice !== routeNotice) {
    setPrevRouteNotice(routeNotice);
    if (routeNotice) {
      setNotice(routeNotice);
    }
  }

  useEffect(() => {
    if (location.state?.notice) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    let cancelled = false;

    async function loadListings() {
      setIsLoading(true);
      setApiError(null);

      try {
        const { data, meta: responseMeta } = await getMyListings({
          status: statusFilter || undefined,
          page,
          limit: PAGINATION.DEFAULT_LIMIT,
        });

        if (cancelled) {
          return;
        }

        const items = Array.isArray(data) ? data : [];
        setListings(items);
        setMeta(
          responseMeta || {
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
  }, [statusFilter, page, retryCounter]);

  function handleSelectStatus(nextStatus) {
    setStatusFilter(nextStatus);
    setPage(1);
    setActionError('');
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    setActionError('');

    try {
      await deleteListing(pendingDelete._id);
      const deletedTitle = pendingDelete.title;
      setPendingDelete(null);
      setNotice(`Deleted "${deletedTitle}".`);

      if (listings.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        setRetryCounter((prev) => prev + 1);
      }
    } catch (error) {
      setActionError(error.message || 'Could not delete this listing.');
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section aria-labelledby="owner-listings-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
            Owner inventory
          </span>
          <h1
            id="owner-listings-heading"
            className="font-display text-display-lg uppercase text-ink"
          >
            My listings
          </h1>
        </div>

        <Link
          to="/owner/listings/new"
          className="nb-btn bg-green-dark text-cream"
        >
          Add listing
        </Link>
      </div>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start justify-between gap-3 border-[3px] border-ink bg-yellow p-3.5 text-ink shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2 text-body">
            <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
              UPDATED
            </span>
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
            className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center border-2 border-ink bg-cream text-ink"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ) : null}

      <FormAlert message={actionError} />

      <div
        role="group"
        aria-label="Filter listings by status"
        className="flex flex-wrap items-center gap-2"
      >
        {STATUS_FILTER_OPTIONS.map((option) => {
          const isSelected = statusFilter === option.value;
          return (
            <button
              key={option.value || 'all'}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectStatus(option.value)}
              className={`min-h-[44px] border-2 border-ink px-3.5 py-1.5 font-mono text-label uppercase ${
                isSelected ? 'bg-ink text-cream' : 'bg-cream text-ink'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {isLoading ? <Loader count={3} label="Loading your listings…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="LISTINGS ERROR"
          title="Unable to load your listings"
          message={apiError.message || 'Could not fetch your PG listings.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && listings.length === 0 ? (
        <EmptyState
          kicker="NO LISTINGS"
          title={
            statusFilter
              ? `No ${LISTING_STATUS_LABELS[statusFilter]?.toLowerCase() || statusFilter} listings`
              : 'You have not posted any PGs yet'
          }
          message={
            statusFilter
              ? 'Try another status filter or add a new PG listing.'
              : 'Create your first PG listing to submit it for admin verification.'
          }
          actionLabel={statusFilter ? 'Show all listings' : 'Add listing'}
          onAction={statusFilter ? () => handleSelectStatus('') : undefined}
          actionTo={statusFilter ? undefined : '/owner/listings/new'}
        />
      ) : null}

      {!isLoading && !apiError && listings.length > 0 ? (
        <>
          <p className="font-mono text-label uppercase text-ink-2 tabular-nums">
            Showing {listings.length} of {meta.total} listing
            {meta.total === 1 ? '' : 's'}
          </p>

          <div className="space-y-4">
            {listings.map((listing) => {
              const firstPhoto = listing.images?.[0];
              const sharingText =
                SHARING_TYPE_LABELS[listing.sharingType] || listing.sharingType;
              const genderText =
                GENDER_PREFERENCE_LABELS[listing.genderPreference] ||
                listing.genderPreference;
              const foodText = FOOD_OPTION_LABELS[listing.food] || listing.food;

              return (
                <article
                  key={listing._id}
                  className="nb-card p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="aspect-[4/3] w-full shrink-0 border-[3px] border-ink bg-cream-2 overflow-hidden sm:w-[168px]">
                      {firstPhoto ? (
                        <img
                          src={firstPhoto}
                          alt={listing.title}
                          width="800"
                          height="600"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center p-3 text-center font-mono text-kicker uppercase text-ink-2">
                          No photo
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-body text-[1.25rem] font-semibold leading-[1.3] text-ink">
                          {listing.title}
                        </h2>
                        <StatusBadge type="listing" status={listing.status} />
                      </div>

                      <p className="font-display text-display-sm text-ink tabular-nums">
                        {formatRent(listing.rent)}
                      </p>

                      <p className="text-body text-ink-2">{listing.address}</p>

                      <p className="font-mono text-kicker uppercase text-ink-2">
                        {sharingText} sharing · {genderText} · {foodText}
                      </p>
                    </div>
                  </div>

                  {listing.status === LISTING_STATUSES.REJECTED ? (
                    <div
                      role="note"
                      aria-label="Rejection reason"
                      className="border-[3px] border-ink bg-orange p-3 text-ink space-y-1.5"
                    >
                      <span className="inline-block bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
                        REJECTED
                      </span>
                      <p className="text-body text-ink">
                        {listing.rejectionReason ||
                          'This listing was rejected by the admin team. Review the details and resubmit.'}
                      </p>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-3 border-t-2 border-ink pt-3">
                    <Link
                      to={`/owner/listings/${listing._id}/edit`}
                      className="nb-btn bg-cream text-ink"
                    >
                      Edit
                    </Link>

                    {listing.status === LISTING_STATUSES.ACTIVE ? (
                      <Link
                        to={`/listings/${listing._id}`}
                        className="nb-btn bg-cream-2 text-ink"
                      >
                        View public page
                      </Link>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setPendingDelete(listing)}
                      className="nb-btn bg-orange text-ink sm:ml-auto"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Delete listing?"
        message={
          pendingDelete
            ? `Permanently delete "${pendingDelete.title}"? Inquiries and reviews linked to it will no longer be visible.`
            : ''
        }
        confirmLabel="Delete listing"
        cancelLabel="Keep listing"
        isPending={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) {
            setPendingDelete(null);
          }
        }}
      />
    </section>
  );
}
