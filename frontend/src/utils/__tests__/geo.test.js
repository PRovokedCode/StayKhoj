import { describe, expect, it } from 'vitest';
import {
  isValidCoords,
  parseNominatimCoords,
  toGeoJson,
  toLeaflet,
} from '../geo.js';

describe('geo utilities', () => {
  it('validates coordinate ranges and types', () => {
    expect(isValidCoords(26.8537, 75.8123)).toBe(true);
    expect(isValidCoords(-90, -180)).toBe(true);
    expect(isValidCoords(90, 180)).toBe(true);
    expect(isValidCoords(0, 0)).toBe(true);

    expect(isValidCoords(90.01, 75)).toBe(false);
    expect(isValidCoords(-90.01, 75)).toBe(false);
    expect(isValidCoords(26, 180.01)).toBe(false);
    expect(isValidCoords(26, -180.01)).toBe(false);
    expect(isValidCoords(NaN, 75)).toBe(false);
    expect(isValidCoords(Infinity, 75)).toBe(false);
    expect(isValidCoords('26.85', '75.81')).toBe(false);
    expect(isValidCoords(null, 75)).toBe(false);
  });

  it('round-trips coordinates between Leaflet [lat, lng] and GeoJSON [lng, lat]', () => {
    const lat = 26.8537;
    const lng = 75.8123;

    const geoJson = toGeoJson(lat, lng);
    expect(geoJson).toEqual({
      type: 'Point',
      coordinates: [lng, lat],
    });

    expect(toLeaflet(geoJson.coordinates)).toEqual([lat, lng]);
  });

  it('returns null for invalid GeoJSON inputs in toLeaflet and throws RangeError in toGeoJson', () => {
    expect(toLeaflet(null)).toBeNull();
    expect(toLeaflet([75.81])).toBeNull();
    expect(toLeaflet([75.81, 95])).toBeNull();
    expect(toLeaflet(['75.81', '26.85'])).toBeNull();

    expect(() => toGeoJson(91, 75.81)).toThrow(RangeError);
    expect(() => toGeoJson(26.85, -181)).toThrow(RangeError);
    expect(() => toGeoJson('bad', 75.81)).toThrow(RangeError);
  });

  it('parses Nominatim string coordinates safely', () => {
    expect(parseNominatimCoords('26.7733', '75.8433')).toEqual({
      lat: 26.7733,
      lng: 75.8433,
    });
    expect(parseNominatimCoords('', '75.8433')).toBeNull();
    expect(parseNominatimCoords('26.7733', null)).toBeNull();
    expect(parseNominatimCoords('99', '75.8433')).toBeNull();
    expect(parseNominatimCoords('abc', '75.8433')).toBeNull();
  });
});
