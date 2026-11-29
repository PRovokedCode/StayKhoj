import { Link, Outlet, useLocation } from 'react-router-dom';

function isNavItemActive(key, pathname, statusParam) {
  if (key === 'overview') {
    return pathname === '/admin';
  }
  if (key === 'pending') {
    return (
      pathname === '/admin/listings' &&
      (!statusParam || statusParam === 'pending')
    );
  }
  if (key === 'all-listings') {
    return (
      (pathname === '/admin/listings' &&
        (statusParam === 'all' ||
          statusParam === 'active' ||
          statusParam === 'rejected')) ||
      pathname.startsWith('/admin/listings/')
    );
  }
  if (key === 'users') {
    return pathname === '/admin/users';
  }
  return false;
}

const ADMIN_NAV_ITEMS = [
  { key: 'overview', to: '/admin', label: 'Overview' },
  {
    key: 'pending',
    to: '/admin/listings?status=pending',
    label: 'Pending queue',
  },
  {
    key: 'all-listings',
    to: '/admin/listings?status=all',
    label: 'All listings',
  },
  { key: 'users', to: '/admin/users', label: 'Users' },
];

export default function AdminLayout() {
  const { pathname, search } = useLocation();
  const statusParam = new URLSearchParams(search).get('status');

  return (
    <div className="border-[3px] border-ink bg-cream shadow-md lg:flex lg:min-h-[580px]">
      <aside
        aria-label="Admin dashboard navigation"
        className="border-b-[3px] border-ink bg-cream-2 p-4 lg:w-[236px] lg:shrink-0 lg:border-b-0 lg:border-r-[3px] lg:p-5"
      >
        <div className="mb-3 space-y-1 lg:mb-5">
          <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
            Moderation
          </span>
          <p className="font-display text-display-sm uppercase text-ink">
            Admin panel
          </p>
        </div>

        <nav aria-label="Admin sections">
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-2">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = isNavItemActive(item.key, pathname, statusParam);
              return (
                <li key={item.key}>
                  <Link
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex min-h-[44px] items-center px-3 py-2 font-mono text-label uppercase transition-colors duration-100 ${
                      isActive
                        ? 'border-2 border-ink bg-yellow text-ink underline decoration-[3px] underline-offset-4 shadow-sm'
                        : 'border-2 border-transparent text-ink hover:border-ink hover:bg-cream'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </div>
    </div>
  );
}
