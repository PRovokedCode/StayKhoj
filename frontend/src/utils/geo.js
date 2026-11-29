/**
 * Validates geographic coordinates.
 * @param {number} lat - Latitude (-90..90)
 * @param {number} lng - Longitude (-180..180)
 * @returns {boolean}
 */
export function isValidCoords(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Converts GeoJSON [lng, lat] coordinates to Leaflet [lat, lng] order.
 * @param {[number, number]} geoJsonCoords
 * @returns {[number, number] | null}
 */
export function toLeaflet(geoJsonCoords) {
  if (!Array.isArray(geoJsonCoords) || geoJsonCoords.length < 2) {
    return null;
  }
  const [lng, lat] = geoJsonCoords;
  if (!isValidCoords(lat, lng)) {
    return null;
  }
  return [lat, lng];
}

/**
 * Converts Leaflet/UI (lat, lng) to a GeoJSON Point object with [lng, lat] order.
 * @param {number} lat
 * @param {number} lng
 * @returns {{ type: 'Point', coordinates: [number, number] }}
 */
export function toGeoJson(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!isValidCoords(numLat, numLng)) {
    throw new RangeError(`Invalid coordinates: lat=${lat}, lng=${lng}`);
  }
  return {
    type: 'Point',
    coordinates: [numLng, numLat],
  };
}

/**
 * Parses Nominatim string coordinates ("lat", "lon") into validated numbers.
 * @param {string | number} latValue
 * @param {string | number} lonValue
 * @returns {{ lat: number, lng: number } | null}
 */
export function parseNominatimCoords(latValue, lonValue) {
  if (
    latValue === '' ||
    latValue == null ||
    lonValue === '' ||
    lonValue == null
  ) {
    return null;
  }
  const lat = Number(latValue);
  const lng = Number(lonValue);
  if (!isValidCoords(lat, lng)) {
    return null;
  }
  return { lat, lng };
}
