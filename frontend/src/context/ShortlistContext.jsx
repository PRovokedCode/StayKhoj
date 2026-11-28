import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { addShortlist, getShortlist, removeShortlist } from '../api/shortlist.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { PAGINATION } from '../constants/config.js';
import { ERROR_CODES, ROLES } from '../constants/enums.js';

const ShortlistContext = createContext(null);

export function ShortlistProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const isSeeker = isAuthenticated && user?.role === ROLES.SEEKER;

  const [shortlistedIds, setShortlistedIds] = useState(() => new Set());
  const [pendingIds, setPendingIds] = useState(() => new Set());

  const refreshShortlistIds = useCallback(async () => {
    if (!isSeeker) {
      setShortlistedIds(new Set());
      return;
    }

    try {
      const { data } = await getShortlist({
        page: 1,
        limit: PAGINATION.MAX_LIMIT,
      });
      const ids = new Set(
        (Array.isArray(data) ? data : [])
          .map((item) => item?.listing?._id)
          .filter(Boolean)
      );
      setShortlistedIds(ids);
    } catch {
      // ShortlistPage surfaces explicit fetch errors; keep badge cache silent
    }
  }, [isSeeker]);

  useEffect(() => {
    refreshShortlistIds();
  }, [refreshShortlistIds]);

  const isShortlisted = useCallback(
    (listingId) => shortlistedIds.has(listingId),
    [shortlistedIds]
  );

  const isToggling = useCallback(
    (listingId) => pendingIds.has(listingId),
    [pendingIds]
  );

  const toggleShortlist = useCallback(
    async (listingId) => {
      if (!isSeeker || !listingId || pendingIds.has(listingId)) {
        return { saved: shortlistedIds.has(listingId) };
      }

      const wasSaved = shortlistedIds.has(listingId);

      setPendingIds((prev) => {
        const next = new Set(prev);
        next.add(listingId);
        return next;
      });

      try {
        if (wasSaved) {
          await removeShortlist(listingId);
          setShortlistedIds((prev) => {
            const next = new Set(prev);
            next.delete(listingId);
            return next;
          });
          return { saved: false };
        }

        await addShortlist(listingId);
        setShortlistedIds((prev) => {
          const next = new Set(prev);
          next.add(listingId);
          return next;
        });
        return { saved: true };
      } catch (error) {
        if (!wasSaved && error?.code === ERROR_CODES.ALREADY_SHORTLISTED) {
          setShortlistedIds((prev) => {
            const next = new Set(prev);
            next.add(listingId);
            return next;
          });
          return { saved: true, alreadySaved: true };
        }
        throw error;
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(listingId);
          return next;
        });
      }
    },
    [isSeeker, pendingIds, shortlistedIds]
  );

  const syncRemoved = useCallback((listingId) => {
    setShortlistedIds((prev) => {
      if (!prev.has(listingId)) {
        return prev;
      }
      const next = new Set(prev);
      next.delete(listingId);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      shortlistedIds,
      isShortlisted,
      isToggling,
      toggleShortlist,
      refreshShortlistIds,
      syncRemoved,
    }),
    [
      shortlistedIds,
      isShortlisted,
      isToggling,
      toggleShortlist,
      refreshShortlistIds,
      syncRemoved,
    ]
  );

  return (
    <ShortlistContext.Provider value={value}>
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) {
    throw new Error('useShortlist must be used inside ShortlistProvider');
  }
  return ctx;
}
