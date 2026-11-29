export default function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
  showWhenSinglePage = false,
}) {
  if (!totalPages || (!showWhenSinglePage && totalPages <= 1)) {
    return null;
  }

  const pageNumbers = [];
  for (let p = 1; p <= totalPages; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-4 border-[3px] border-ink bg-cream p-4 shadow-sm"
    >
      <p className="font-mono text-label uppercase text-ink tabular-nums">
        Page {page} of {totalPages}
        {typeof total === 'number'
          ? ` (${total} ${total === 1 ? 'result' : 'results'})`
          : ''}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="nb-btn bg-cream text-ink"
        >
          Previous
        </button>

        {totalPages > 1
          ? pageNumbers.map((pageNum) => {
              const isCurrent = pageNum === page;
              return (
                <button
                  key={pageNum}
                  type="button"
                  aria-label={`Page ${pageNum}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  disabled={isCurrent}
                  onClick={() => onPageChange(pageNum)}
                  className={`min-h-[44px] min-w-[44px] border-[3px] border-ink px-3 font-mono text-label uppercase tabular-nums ${
                    isCurrent
                      ? 'bg-yellow text-ink shadow-sm cursor-default'
                      : 'bg-cream text-ink hover:bg-cream-2'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })
          : null}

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
