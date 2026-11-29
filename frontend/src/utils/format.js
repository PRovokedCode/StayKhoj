const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

/**
 * Formats an integer rupee amount using Indian grouping (e.g. "Rs. 5,500").
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return 'Rs. —';
  }
  return `Rs. ${inrFormatter.format(Math.round(amount))}`;
}

/**
 * Formats monthly rent (e.g. "Rs. 5,500 / month").
 * @param {number} amount
 * @returns {string}
 */
export function formatRent(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return 'Rs. — / month';
  }
  return `${formatCurrency(amount)} / month`;
}

/**
 * Formats a distance in km for display (e.g. "0.8 km away").
 * @param {number} distanceKm
 * @returns {string}
 */
export function formatDistance(distanceKm) {
  if (
    typeof distanceKm !== 'number' ||
    !Number.isFinite(distanceKm) ||
    distanceKm < 0
  ) {
    return '';
  }
  const rounded = Number(distanceKm.toFixed(1));
  return `${rounded} km away`;
}
