export default function OverviewPage() {
  return (
    <section
      aria-labelledby="admin-overview-heading"
      className="mx-auto max-w-[760px] nb-card p-4 sm:p-6 space-y-4"
    >
      <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
        Milestone M8
      </span>
      <h1
        id="admin-overview-heading"
        className="font-display text-display-md uppercase text-ink"
      >
        Admin overview
      </h1>
      <p className="max-w-[70ch] text-body text-ink-2">
        Admin counts, listing moderation, and user management will be built in Milestone M8.
      </p>
    </section>
  );
}
