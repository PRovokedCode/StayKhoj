import { Link } from "react-router-dom";

export default function MyListingsPage() {
  return (
    <section
      aria-labelledby="owner-listings-heading"
      className="mx-auto max-w-[760px] nb-card p-4 sm:p-6 space-y-4"
    >
      <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
        Milestone M7
      </span>
      <h1
        id="owner-listings-heading"
        className="font-display text-display-md uppercase text-ink"
      >
        My listings
      </h1>
      <p className="max-w-[70ch] text-body text-ink-2">
        Owner listing management will be built in Milestone M7.
      </p>
      <div className="pt-1">
        <Link to="/owner/profile" className="nb-btn bg-cream text-ink">
          Manage owner profile
        </Link>
      </div>
    </section>
  );
}
