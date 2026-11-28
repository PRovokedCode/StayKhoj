import axios from 'axios';
import { mockGeocodePlace } from '../mock/handlers/geocode.js';
import { parseNominatimCoords } from '../utils/geo.js';

const USE_MOCK =
  (import.meta.env
    ? import.meta.env.VITE_USE_MOCK
    : typeof process !== 'undefined'
      ? process.env?.VITE_USE_MOCK
      : undefined) === 'true';

const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

/**
 * Geocodes a place query via Nominatim (on explicit user submit only).
 * Uses a dedicated Axios call (not apiClient) so no app JWT is sent to OSM.
 * @param {string} query
 * @returns {Promise<Array<{ label: string, lat: number, lng: number }>>}
 */
export async function geocodePlace(query) {
  if (USE_MOCK) {
    return mockGeocodePlace(query);
  }

  const trimmed = typeof query === 'string' ? query.trim() : '';
  if (!trimmed) {
    return [];
  }

  const response = await axios.get(NOMINATIM_SEARCH_URL, {
    params: {
      q: trimmed,
      format: 'jsonv2',
      limit: 5,
      addressdetails: 1,
    },
    timeout: 10000,
  });

  const rows = Array.isArray(response.data) ? response.data : [];
  return rows
    .map((item) => {
      const coords = parseNominatimCoords(item.lat, item.lon);
      if (!coords) {
        return null;
      }
      return {
        label: item.display_name || trimmed,
        lat: coords.lat,
        lng: coords.lng,
      };
    })
    .filter(Boolean);
}
