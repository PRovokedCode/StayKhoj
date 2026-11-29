import { describe, expect, it } from 'vitest';
import { haversineKm } from '../distance.js';

describe('haversineKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineKm(26.7733, 75.8433, 26.7733, 75.8433)).toBe(0);
  });

  it('computes expected distances between known Jaipur localities', () => {
    // Sitapura (lst_001) to nearby Green Nest PG (lst_002): ~0.78 km
    const sitapuraShortHop = haversineKm(26.7733, 75.8433, 26.7793, 75.8473);
    expect(sitapuraShortHop).toBeCloseTo(0.777, 2);

    // Sitapura to Malviya Nagar: ~9.46 km
    const sitapuraToMalviya = haversineKm(26.7733, 75.8433, 26.8537, 75.8123);
    expect(sitapuraToMalviya).toBeCloseTo(9.46, 1);

    // Malviya Nagar to Vaishali Nagar: ~10.67 km
    const malviyaToVaishali = haversineKm(26.8537, 75.8123, 26.9124, 75.7273);
    expect(malviyaToVaishali).toBeCloseTo(10.67, 1);
  });

  it('is symmetric between point pairs', () => {
    const ab = haversineKm(26.8537, 75.8123, 26.9124, 75.7273);
    const ba = haversineKm(26.9124, 75.7273, 26.8537, 75.8123);
    expect(ab).toBeCloseTo(ba, 10);
  });

  it('returns null when either coordinate pair is invalid', () => {
    expect(haversineKm(95, 75.8, 26.8, 75.8)).toBeNull();
    expect(haversineKm(26.8, 75.8, 26.8, 185)).toBeNull();
    expect(haversineKm(NaN, 75.8, 26.8, 75.8)).toBeNull();
  });
});
