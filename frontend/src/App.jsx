import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import RequireAuth from './auth/RequireAuth.jsx';
import RequireRole from './auth/RequireRole.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import AppLayout from './components/AppLayout.jsx';
import OwnerLayout from './components/OwnerLayout.jsx';
import { ROLES } from './constants/enums.js';
import { CompareProvider } from './context/CompareContext.jsx';
import { ShortlistProvider } from './context/ShortlistContext.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage.jsx'));
const ListingDetailsPage = lazy(() => import('./pages/ListingDetailsPage.jsx'));
const ComparePage = lazy(() => import('./pages/ComparePage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const ShortlistPage = lazy(() => import('./pages/ShortlistPage.jsx'));
const SentInquiriesPage = lazy(
  () => import('./pages/seeker/SentInquiriesPage.jsx'),
);
const MyListingsPage = lazy(() => import('./pages/owner/MyListingsPage.jsx'));
const ListingFormPage = lazy(() => import('./pages/owner/ListingFormPage.jsx'));
const OwnerInquiriesPage = lazy(
  () => import('./pages/owner/OwnerInquiriesPage.jsx'),
);
const OverviewPage = lazy(() => import('./pages/admin/OverviewPage.jsx'));
const AdminListingsPage = lazy(
  () => import('./pages/admin/AdminListingsPage.jsx'),
);
const AdminListingReviewPage = lazy(
  () => import('./pages/admin/AdminListingReviewPage.jsx'),
);
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

function PageFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-[760px] border-[3px] border-ink bg-cream-2 p-6 font-mono text-label uppercase text-ink shadow-sm"
    >
      Loading…
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ShortlistProvider>
        <CompareProvider>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route path="/listings/:id" element={<ListingDetailsPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route element={<RequireAuth />}>
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>

                <Route element={<RequireRole allowedRoles={[ROLES.SEEKER]} />}>
                  <Route path="/shortlist" element={<ShortlistPage />} />
                  <Route
                    path="/inquiries/sent"
                    element={<SentInquiriesPage />}
                  />
                </Route>

                <Route element={<RequireRole allowedRoles={[ROLES.OWNER]} />}>
                  <Route element={<OwnerLayout />}>
                    <Route
                      path="/owner/listings"
                      element={<MyListingsPage />}
                    />
                    <Route
                      path="/owner/listings/new"
                      element={<ListingFormPage />}
                    />
                    <Route
                      path="/owner/listings/:id/edit"
                      element={<ListingFormPage />}
                    />
                    <Route
                      path="/owner/inquiries"
                      element={<OwnerInquiriesPage />}
                    />
                    <Route path="/owner/profile" element={<ProfilePage />} />
                  </Route>
                </Route>

                <Route element={<RequireRole allowedRoles={[ROLES.ADMIN]} />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<OverviewPage />} />
                    <Route
                      path="/admin/listings"
                      element={<AdminListingsPage />}
                    />
                    <Route
                      path="/admin/listings/:id"
                      element={<AdminListingReviewPage />}
                    />
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </CompareProvider>
      </ShortlistProvider>
    </AuthProvider>
  );
}
