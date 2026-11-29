import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getReceivedInquiries,
  updateInquiryStatus,
} from '../../api/inquiries.js';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import FormAlert from '../../components/FormAlert.jsx';
import Loader from '../../components/Loader.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { PAGINATION } from '../../constants/config.js';
import {
  INQUIRY_STATUS_LABELS,
  INQUIRY_STATUS_OPTIONS,
} from '../../constants/enums.js';

const FILTER_OPTIONS = [
  { value: '', label: 'All' },
  ...INQUIRY_STATUS_OPTIONS,
];

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatInquiryDate(isoString) {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date);
}

export default function OwnerInquiriesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [inquiries, setInquiries] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const loadInquiries = useCallback(
    async (signalObj) => {
      setIsLoading(true);
      setApiError(null);

      try {
        const { data, meta: responseMeta } = await getReceivedInquiries({
          status: statusFilter || undefined,
          page,
          limit: PAGINATION.DEFAULT_LIMIT,
        });

        if (signalObj?.cancelled) {
          return;
        }

        const items = Array.isArray(data) ? data : [];
        setInquiries(items);
        setMeta(
          responseMeta || {
            page,
            limit: PAGINATION.DEFAULT_LIMIT,
            total: items.length,
            totalPages: items.length > 0 ? 1 : 0,
          }
        );
      } catch (error) {
        if (!signalObj?.cancelled) {
          setApiError(error);
        }
      } finally {
        if (!signalObj?.cancelled) {
          setIsLoading(false);
        }
      }
    },
    [statusFilter, page]
  );

  useEffect(() => {
    const signalObj = { cancelled: false };
    loadInquiries(signalObj);
    return () => {
      signalObj.cancelled = true;
    };
  }, [loadInquiries, retryCounter]);

  function handleSelectFilter(nextStatus) {
    setStatusFilter(nextStatus);
    setPage(1);
    setActionError('');
  }

  async function handleStatusChange(inquiryId, nextStatus) {
    setUpdatingId(inquiryId);
    setActionError('');

    try {
      const { data: updated } = await updateInquiryStatus(inquiryId, nextStatus);
      setInquiries((prev) => {
        const mapped = prev.map((item) =>
          item._id === inquiryId ? updated : item
        );
        return statusFilter
          ? mapped.filter((item) => item.status === statusFilter)
          : mapped;
      });
    } catch (error) {
      setActionError(error.message || 'Could not update inquiry status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section aria-labelledby="owner-inquiries-heading" className="space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Seeker requests
        </span>
        <h1
          id="owner-inquiries-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          Received inquiries
        </h1>
      </div>

      <FormAlert message={actionError} />

      <div
        role="group"
        aria-label="Filter inquiries by status"
        className="flex flex-wrap items-center gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const isSelected = statusFilter === option.value;
          return (
            <button
              key={option.value || 'all'}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectFilter(option.value)}
              className={`min-h-[44px] border-2 border-ink px-3.5 py-1.5 font-mono text-label uppercase ${
                isSelected ? 'bg-ink text-cream' : 'bg-cream text-ink'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {isLoading ? <Loader count={2} label="Loading received inquiries…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="INQUIRIES ERROR"
          title="Unable to load inquiries"
          message={apiError.message || 'Could not fetch inquiries for your listings.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && inquiries.length === 0 ? (
        <EmptyState
          kicker="NO INQUIRIES"
          title={
            statusFilter
              ? `No ${INQUIRY_STATUS_LABELS[statusFilter]?.toLowerCase() || statusFilter} inquiries`
              : 'No inquiries received yet'
          }
          message={
            statusFilter
              ? 'Try another status filter to see inquiries at other stages.'
              : 'When seekers contact you about your active PG listings, their messages and contact details appear here.'
          }
          actionLabel={statusFilter ? 'Show all inquiries' : 'View My listings'}
          onAction={statusFilter ? () => handleSelectFilter('') : undefined}
          actionTo={statusFilter ? undefined : '/owner/listings'}
        />
      ) : null}

      {!isLoading && !apiError && inquiries.length > 0 ? (
        <>
          <p className="font-mono text-label uppercase text-ink-2 tabular-nums">
            Showing {inquiries.length} of {meta.total} inquir
            {meta.total === 1 ? 'y' : 'ies'}
          </p>

          <div className="space-y-4">
            {inquiries.map((inquiry) => {
              const listingTitle = inquiry.listing?.title || 'Listing unavailable';
              const listingId = inquiry.listing?._id;
              const seeker = inquiry.seeker || {};
              const formattedDate = formatInquiryDate(inquiry.createdAt);
              const selectId = `inquiry-status-${inquiry._id}`;
              const isRowUpdating = updatingId === inquiry._id;

              return (
                <article
                  key={inquiry._id}
                  className="nb-card p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h2 className="font-body text-[1.25rem] font-semibold leading-[1.3] text-ink">
                        {listingId ? (
                          <Link
                            to={`/listings/${listingId}`}
                            className="underline decoration-2 underline-offset-4"
                          >
                            {listingTitle}
                          </Link>
                        ) : (
                          listingTitle
                        )}
                      </h2>
                      {formattedDate ? (
                        <p className="font-mono text-kicker uppercase text-ink-2">
                          Received {formattedDate}
                        </p>
                      ) : null}
                    </div>

                    <StatusBadge type="inquiry" status={inquiry.status} />
                  </div>

                  <div className="border-2 border-ink bg-cream-2 p-3 space-y-1.5">
                    <span className="inline-block bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
                      SEEKER CONTACT
                    </span>
                    <p className="text-body-strong text-ink">
                      {seeker.name || 'Unknown Seeker'}
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-body text-ink">
                      {seeker.email ? (
                        <a
                          href={`mailto:${seeker.email}`}
                          className="underline decoration-2 underline-offset-4"
                        >
                          {seeker.email}
                        </a>
                      ) : null}
                      {seeker.phone ? (
                        <a
                          href={`tel:${seeker.phone}`}
                          className="font-mono underline decoration-2 underline-offset-4 tabular-nums"
                        >
                          {seeker.phone}
                        </a>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-body text-ink whitespace-pre-line">
                    {inquiry.message}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-3">
                    <label
                      htmlFor={selectId}
                      className="font-mono text-label uppercase text-ink"
                    >
                      Inquiry status
                    </label>
                    <div className="flex items-center gap-3">
                      <select
                        id={selectId}
                        value={inquiry.status}
                        disabled={isRowUpdating}
                        onChange={(event) =>
                          handleStatusChange(inquiry._id, event.target.value)
                        }
                        className="nb-input w-auto min-w-[170px]"
                      >
                        {INQUIRY_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {isRowUpdating ? (
                        <span className="font-mono text-kicker uppercase text-ink-2">
                          Saving…
                        </span>
                      ) : null}
                    </div>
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
    </section>
  );
}
