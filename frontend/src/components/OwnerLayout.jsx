import { NavLink, Outlet } from 'react-router-dom';

const OWNER_NAV_ITEMS = [
  { to: '/owner/listings', label: 'My listings', end: true },
  { to: '/owner/listings/new', label: 'Add listing', end: true },
  { to: '/owner/inquiries', label: 'Inquiries', end: true },
  { to: '/owner/profile', label: 'Profile', end: true },
];

function sidebarLinkClass({ isActive }) {
  return `inline-flex min-h-[44px] items-center px-3 py-2 font-mono text-label uppercase transition-colors duration-100 ${
    isActive
      ? 'border-2 border-ink bg-yellow text-ink underline decoration-[3px] underline-offset-4 shadow-sm'
      : 'border-2 border-transparent text-ink hover:border-ink hover:bg-cream'
  }`;
}

export default function OwnerLayout() {
  return (
    <div className="border-[3px] border-ink bg-cream shadow-md lg:flex lg:min-h-[580px]">
      <aside
        aria-label="Owner dashboard navigation"
        className="border-b-[3px] border-ink bg-cream-2 p-4 lg:w-[236px] lg:shrink-0 lg:border-b-0 lg:border-r-[3px] lg:p-5"
      >
        <div className="mb-3 space-y-1 lg:mb-5">
          <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
            Owner portal
          </span>
          <p className="font-display text-display-sm uppercase text-ink">
            Dashboard
          </p>
        </div>

        <nav aria-label="Owner sections">
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-2">
            {OWNER_NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={sidebarLinkClass}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </div>
    </div>
  );
}
