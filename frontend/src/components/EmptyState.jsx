export default function EmptyState({
  kicker = 'NO RESULTS',
  title,
  message,
  actions = null,
}) {
  return (
    <div className="nb-card p-4 sm:p-6 space-y-4">
      <span className="inline-block border-2 border-ink bg-yellow px-2 py-0.5 font-mono text-kicker uppercase text-ink">
        {kicker}
      </span>
      <h2 className="font-display text-display-sm uppercase text-ink">
        {title}
      </h2>
      <p className="max-w-[70ch] text-body text-ink-2">{message}</p>
      {actions ? (
        <div className="flex flex-wrap gap-3 pt-1">{actions}</div>
      ) : null}
    </div>
  );
}
