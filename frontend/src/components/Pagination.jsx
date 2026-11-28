export default function Pagination({ page, totalPages, total, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-4 border-[3px] border-ink bg-cream p-4 shadow-sm"
    >
      <p className="font-mono text-label uppercase text-ink tabular-nums">
        Page {page} of {totalPages} ({total} {total === 1 ? 'result' : 'results'})
      </p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="nb-btn bg-cream text-ink"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="nb-btn bg-cream text-ink"
        >
          Next
        </button>
      </div>
    </nav>
  );
}
