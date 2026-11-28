export default function FormAlert({
  variant = "info",
  children,
  className = "",
}) {
  if (!children) {
    return null;
  }

  const configByVariant = {
    success: {
      boxClass: 'bg-green-dark text-cream',
      kickerClass: 'bg-ink text-cream',
      kicker: 'DONE',
      role: 'status',
    },
    warning: {
      boxClass: 'bg-yellow text-ink',
      kickerClass: 'bg-ink text-cream',
      kicker: 'HEADS UP',
      role: 'status',
    },
    error: {
      boxClass: 'bg-orange text-ink',
      kickerClass: 'bg-ink text-cream',
      kicker: 'ERROR',
      role: 'alert',
    },
    info: {
      boxClass: 'bg-cream text-ink',
      kickerClass: 'bg-ink text-cream',
      kicker: 'INFO',
      role: 'status',
    },
  };

  const config = configByVariant[variant] || configByVariant.info;

  return (
    <div
      role={config.role}
      aria-live="polite"
      className={`border-[3px] border-ink px-4 py-3 shadow-sm ${config.boxClass} ${className}`.trim()}
    >
      <div className="flex flex-col items-start gap-2">
        <span
          className={`inline-block px-2 py-0.5 font-mono text-kicker uppercase ${config.kickerClass}`}
        >
          {config.kicker}
        </span>
        <p className="text-body">{children}</p>
      </div>
    </div>
  );
}
