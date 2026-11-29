import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { MAX_COMPARE_ITEMS } from '../constants/config.js';

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [compareItems, setCompareItems] = useState([]);
  const [compareNotice, setCompareNotice] = useState('');

  const clearCompareNotice = useCallback(() => {
    setCompareNotice('');
  }, []);

  const isInCompare = useCallback(
    (listingId) => compareItems.some((item) => item.id === listingId),
    [compareItems],
  );

  const addToCompare = useCallback(
    (listing, distanceKm = null) => {
      if (!listing?._id) {
        return false;
      }

      if (compareItems.some((item) => item.id === listing._id)) {
        setCompareNotice('');
        return true;
      }

      if (compareItems.length >= MAX_COMPARE_ITEMS) {
        setCompareNotice(
          `Compare limit reached (${MAX_COMPARE_ITEMS}/${MAX_COMPARE_ITEMS}). Remove one PG to add another.`,
        );
        return false;
      }

      const resolvedDistance =
        typeof distanceKm === 'number'
          ? distanceKm
          : typeof listing.distanceKm === 'number'
            ? listing.distanceKm
            : null;

      setCompareItems((prev) => {
        if (
          prev.some((item) => item.id === listing._id) ||
          prev.length >= MAX_COMPARE_ITEMS
        ) {
          return prev;
        }
        return [
          ...prev,
          {
            id: listing._id,
            title: listing.title || 'PG listing',
            distanceKm: resolvedDistance,
          },
        ];
      });
      setCompareNotice('');
      return true;
    },
    [compareItems],
  );

  const removeFromCompare = useCallback((listingId) => {
    setCompareItems((prev) => prev.filter((item) => item.id !== listingId));
    setCompareNotice('');
  }, []);

  const removeUnavailableItems = useCallback((unavailableIds) => {
    if (!unavailableIds || unavailableIds.length === 0) {
      return;
    }
    const dropSet = new Set(unavailableIds);
    setCompareItems((prev) => prev.filter((item) => !dropSet.has(item.id)));
    setCompareNotice(
      'One or more selected PGs are no longer active and were removed from comparison.',
    );
  }, []);

  const clearCompare = useCallback(() => {
    setCompareItems([]);
    setCompareNotice('');
  }, []);

  const value = useMemo(
    () => ({
      compareItems,
      compareCount: compareItems.length,
      isFull: compareItems.length >= MAX_COMPARE_ITEMS,
      compareNotice,
      setCompareNotice,
      clearCompareNotice,
      isInCompare,
      addToCompare,
      removeFromCompare,
      removeUnavailableItems,
      clearCompare,
    }),
    [
      compareItems,
      compareNotice,
      clearCompareNotice,
      isInCompare,
      addToCompare,
      removeFromCompare,
      removeUnavailableItems,
      clearCompare,
    ],
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
