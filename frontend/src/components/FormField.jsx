export default function FormField({ id, label, error, hint, children }) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div
      className={`space-y-2 ${error ? 'border-l-[3px] border-l-orange pl-3' : ''}`.trim()}
    >
      <label
        htmlFor={id}
        className="block font-mono text-label uppercase text-ink"
      >
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-body text-ink-2">
          {hint}
        </p>
      ) : null}
      {error ? (
        <div
          id={errorId}
          role="alert"
          className="flex flex-wrap items-center gap-2 border-2 border-ink bg-orange px-3 py-2 text-body text-ink"
        >
          <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
            ERROR
          </span>
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
