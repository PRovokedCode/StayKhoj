/** Official V1 UI amenity options from API_CONTRACT.md §1.4 */
export const AMENITIES = [
  'Wi-Fi',
  'AC',
  'laundry',
  'power backup',
  'parking',
];

export const AMENITY_LABELS = {
  'Wi-Fi': 'Wi-Fi',
  AC: 'AC',
  laundry: 'Laundry',
  'power backup': 'Power backup',
  parking: 'Parking',
};

/**
 * Formats an amenity string for display, preserving unknown API values as-is.
 * @param {string} amenity
 * @returns {string}
 */
export function getAmenityLabel(amenity) {
  return AMENITY_LABELS[amenity] ?? amenity;
}
