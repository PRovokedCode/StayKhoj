import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSentInquiries } from '../../api/inquiries.js';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Loader from '../../components/Loader.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { PAGINATION } from '../../constants/config.js';

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatInquiryDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return Number.isNaN(d.getTime()) ? '' : dateFormatter.format(d);
}

export default function SentInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadSent() {
      setIsLoading(true);
      setApiError(null);

      try {
        const { data, meta: responseMeta } = await getSentInquiries({
          page,
          limit: PAGINATION.DEFAULT_LIMIT,
        });
        if (!cancelled) {
          setInquiries(Array.isArray(data) ? data : []);
          setMeta(
            responseMeta || {
              page,
              limit: PAGINATION.DEFAULT_LIMIT,
              total: Array.isArray(data) ? data.length : 0,
              totalPages: Array.isArray(data) && data.length > 0 ? 1 : 0,
            },
          );
        }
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

    loadSent();

    return () => {
      cancelled = true;
    };
  }, [page, retryCounter]);

  return (
    <div className="mx-auto max-w-[840px] space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Sent messages
        </span>
        <h1 className="font-display text-display-lg uppercase text-ink">
          My Inquiries
        </h1>
      </div>

      {isLoading ? <Loader count={2} label="Loading sent inquiries…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="INQUIRIES ERROR"
          title="Unable to load your inquiries"
          message={apiError.message || 'Could not fetch sent inquiries.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && inquiries.length === 0 ? (
        <EmptyState
          kicker="NO INQUIRIES"
          title="No inquiries sent yet"
          message="Open any active PG listing and click Send inquiry to message the owner."
          actions={
            <Link to="/search" className="nb-btn bg-green-dark text-cream">
              Browse PGs
            </Link>
          }
        />
      ) : null}

      {!isLoading && !apiError && inquiries.length > 0 ? (
        <>
          <ul className="space-y-4">
            {inquiries.map((inquiry) => (
              <li key={inquiry._id} className="nb-card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-3">
                  <div className="space-y-1">
                    <h2 className="font-body text-body-strong text-ink">
                      <Link
                        to={`/listings/${inquiry.listing?._id}`}
                        className="underline decoration-2 underline-offset-4"
                      >
                        {inquiry.listing?.title || 'PG Listing'}
                      </Link>
                    </h2>
                    <p className="font-mono text-kicker uppercase text-ink-2">
                      Owner: {inquiry.owner?.name || 'PG Owner'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge type="inquiry" status={inquiry.status} />
                    <span className="font-mono text-kicker uppercase text-ink-2">
                      {formatInquiryDate(inquiry.createdAt)}
                    </span>
                  </div>
                </div>

                <p className="max-w-[70ch] text-body text-ink whitespace-pre-line">
                  {inquiry.message}
                </p>
              </li>
            ))}
          </ul>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
