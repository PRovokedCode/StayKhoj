export default function ErrorState({
  kicker = 'ERROR',
  title = 'Could not load results',
  message,
  onRetry = null,
  retryLabel = 'Try again',
  extraAction = null,
}) {
  return (
    <div role="alert" className="nb-card bg-orange p-4 sm:p-6 space-y-4">
      <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
        {kicker}
      </span>
      <h2 className="font-display text-display-sm uppercase text-ink">
        {title}
      </h2>
      <p className="max-w-[70ch] text-body text-ink">{message}</p>
      {onRetry || extraAction ? (
        <div className="flex flex-wrap gap-3 pt-1">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="nb-btn bg-cream text-ink"
            >
              {retryLabel}
            </button>
          ) : null}
          {extraAction}
        </div>
      ) : null}
    </div>
  );
}
