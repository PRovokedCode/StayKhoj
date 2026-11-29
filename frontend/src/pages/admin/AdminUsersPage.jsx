import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getUsers, updateUserStatus } from '../../api/admin.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import FormAlert from '../../components/FormAlert.jsx';
import { CloseIcon } from '../../components/Icons.jsx';
import Loader from '../../components/Loader.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { PAGINATION } from '../../constants/config.js';
import { ROLE_LABELS, ROLES } from '../../constants/enums.js';

const ROLE_FILTERS = [
  { value: '', label: 'All roles' },
  { value: ROLES.SEEKER, label: 'Seekers' },
  { value: ROLES.OWNER, label: 'Owners' },
  { value: ROLES.ADMIN, label: 'Admins' },
];

const ACTIVE_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
});

function formatJoinedDate(isoString) {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawRole = searchParams.get('role') || '';
  const roleFilter = Object.values(ROLES).includes(rawRole) ? rawRole : '';

  const rawActive = searchParams.get('isActive') || '';
  const activeFilter =
    rawActive === 'true' || rawActive === 'false' ? rawActive : '';

  const rawPage = Number(searchParams.get('page') || '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [retryCounter, setRetryCounter] = useState(0);

  const [pendingToggleUser, setPendingToggleUser] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setIsLoading(true);
      setApiError(null);

      try {
        const { data, meta: responseMeta } = await getUsers({
          role: roleFilter || undefined,
          isActive:
            activeFilter === '' ? undefined : activeFilter === 'true',
          page,
          limit: PAGINATION.DEFAULT_LIMIT,
        });

        if (cancelled) {
          return;
        }

        const items = Array.isArray(data) ? data : [];
        setUsers(items);
        setMeta(
          responseMeta || {
            page,
            limit: PAGINATION.DEFAULT_LIMIT,
            total: items.length,
            totalPages: items.length > 0 ? 1 : 0,
          }
        );
      } catch (error) {
        if (!cancelled) {
          setApiError(error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [roleFilter, activeFilter, page, retryCounter]);

  function updateFilters(nextRole, nextActive, nextPage = 1) {
    const params = {};
    if (nextRole) {
      params.role = nextRole;
    }
    if (nextActive) {
      params.isActive = nextActive;
    }
    params.page = String(nextPage);
    setActionError('');
    setSearchParams(params);
  }

  async function handleConfirmStatusChange() {
    if (!pendingToggleUser) {
      return;
    }

    const nextIsActive = !pendingToggleUser.isActive;
    setIsUpdatingStatus(true);
    setActionError('');
    setNotice('');

    try {
      const { data: updatedUser } = await updateUserStatus(
        pendingToggleUser._id,
        nextIsActive
      );

      setPendingToggleUser(null);
      setNotice(
        `${updatedUser.name} is now ${updatedUser.isActive ? 'active' : 'inactive'}.`
      );
      setUsers((prev) => {
        const updatedList = prev.map((item) =>
          item._id === updatedUser._id ? updatedUser : item
        );
        if (activeFilter !== '') {
          const expectedActive = activeFilter === 'true';
          return updatedList.filter(
            (item) => Boolean(item.isActive) === expectedActive
          );
        }
        return updatedList;
      });
    } catch (error) {
      setActionError(error.message || 'Could not update user account status.');
      setPendingToggleUser(null);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  return (
    <section aria-labelledby="admin-users-heading" className="space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Account directory
        </span>
        <h1
          id="admin-users-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          Users
        </h1>
      </div>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start justify-between gap-3 border-[3px] border-ink bg-yellow p-3.5 text-ink shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2 text-body">
            <span className="bg-ink px-1.5 py-0.5 font-mono text-kicker uppercase text-cream">
              DONE
            </span>
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notice"
            className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center border-2 border-ink bg-cream text-ink"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ) : null}

      <FormAlert message={actionError} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter users by role"
          className="flex flex-wrap items-center gap-2"
        >
          {ROLE_FILTERS.map((opt) => {
            const isSelected = roleFilter === opt.value;
            return (
              <button
                key={opt.value || 'all-roles'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFilters(opt.value, activeFilter, 1)}
                className={`min-h-[44px] border-2 border-ink px-3.5 py-1.5 font-mono text-label uppercase ${
                  isSelected ? 'bg-ink text-cream' : 'bg-cream text-ink'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Filter users by account status"
          className="flex flex-wrap items-center gap-2"
        >
          {ACTIVE_FILTERS.map((opt) => {
            const isSelected = activeFilter === opt.value;
            return (
              <button
                key={opt.value || 'all-status'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFilters(roleFilter, opt.value, 1)}
                className={`min-h-[44px] border-2 border-ink px-3.5 py-1.5 font-mono text-label uppercase ${
                  isSelected ? 'bg-ink text-cream' : 'bg-cream-2 text-ink'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? <Loader count={3} label="Loading users…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="USERS ERROR"
          title="Unable to load users"
          message={apiError.message || 'Could not fetch registered users.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && users.length === 0 ? (
        <EmptyState
          kicker="NO USERS"
          title="No users match these filters"
          message="Try clearing the role or status filter to view all registered accounts."
          actionLabel="Show all users"
          onAction={() => updateFilters('', '', 1)}
        />
      ) : null}

      {!isLoading && !apiError && users.length > 0 ? (
        <>
          <p className="font-mono text-label uppercase text-ink-2 tabular-nums">
            Showing {users.length} of {meta.total} user
            {meta.total === 1 ? '' : 's'}
          </p>

          <div className="hidden md:block overflow-x-auto border-[3px] border-ink bg-cream-2 shadow-sm">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-[3px] border-ink bg-ink text-cream font-display text-[0.875rem] uppercase">
                  <th scope="col" className="px-4 py-3">
                    Name &amp; contact
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Joined
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((rowUser) => {
                  const isSelf = currentUser?._id === rowUser._id;
                  const roleLabel = ROLE_LABELS[rowUser.role] || rowUser.role;

                  return (
                    <tr
                      key={rowUser._id}
                      className="border-b-2 border-ink last:border-b-0 bg-cream-2 align-top"
                    >
                      <td className="px-4 py-3 space-y-1">
                        <p className="font-body text-body-strong text-ink">
                          {rowUser.name}
                          {isSelf ? (
                            <span className="ml-2 inline-block border-2 border-ink bg-yellow px-1.5 py-0.5 font-mono text-kicker uppercase text-ink">
                              You
                            </span>
                          ) : null}
                        </p>
                        <p className="text-body text-ink-2">{rowUser.email}</p>
                        {rowUser.phone ? (
                          <p className="font-mono text-kicker text-ink-2 tabular-nums">
                            {rowUser.phone}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded-pill border-2 border-ink bg-cream px-3 py-0.5 font-mono text-kicker uppercase text-ink">
                          {roleLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          type="user"
                          status={rowUser.isActive ? 'active' : 'inactive'}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-kicker uppercase text-ink-2 whitespace-nowrap tabular-nums">
                        {formatJoinedDate(rowUser.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSelf ? (
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            className="nb-btn bg-cream text-ink"
                          >
                            Current admin
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingToggleUser(rowUser)}
                            className={`nb-btn ${
                              rowUser.isActive
                                ? 'bg-orange text-ink'
                                : 'bg-green-dark text-cream'
                            }`}
                          >
                            {rowUser.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 md:hidden">
            {users.map((rowUser) => {
              const isSelf = currentUser?._id === rowUser._id;
              const roleLabel = ROLE_LABELS[rowUser.role] || rowUser.role;

              return (
                <article key={rowUser._id} className="nb-card p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="font-body text-[1.15rem] font-semibold leading-[1.3] text-ink">
                      {rowUser.name}
                      {isSelf ? ' (You)' : ''}
                    </h2>
                    <StatusBadge
                      type="user"
                      status={rowUser.isActive ? 'active' : 'inactive'}
                    />
                  </div>

                  <p className="text-body text-ink-2">{rowUser.email}</p>
                  {rowUser.phone ? (
                    <p className="font-mono text-kicker text-ink-2 tabular-nums">
                      {rowUser.phone}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink pt-3">
                    <span className="rounded-pill border-2 border-ink bg-cream-2 px-3 py-0.5 font-mono text-kicker uppercase text-ink">
                      {roleLabel}
                    </span>

                    {isSelf ? (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="nb-btn bg-cream text-ink"
                      >
                        Current admin
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingToggleUser(rowUser)}
                        className={`nb-btn ${
                          rowUser.isActive
                            ? 'bg-orange text-ink'
                            : 'bg-green-dark text-cream'
                        }`}
                      >
                        {rowUser.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={(nextPage) =>
              updateFilters(roleFilter, activeFilter, nextPage)
            }
          />
        </>
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(pendingToggleUser)}
        title={
          pendingToggleUser?.isActive
            ? 'Deactivate user account?'
            : 'Reactivate user account?'
        }
        message={
          pendingToggleUser
            ? pendingToggleUser.isActive
              ? `Deactivate "${pendingToggleUser.name}" (${pendingToggleUser.email})? Their next API request will be rejected and their session logged out.`
              : `Reactivate "${pendingToggleUser.name}" (${pendingToggleUser.email}) so they can log in again?`
            : ''
        }
        confirmLabel={
          pendingToggleUser?.isActive ? 'Deactivate user' : 'Reactivate user'
        }
        cancelLabel="Cancel"
        isPending={isUpdatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => {
          if (!isUpdatingStatus) {
            setPendingToggleUser(null);
          }
        }}
      />
    </section>
  );
}
