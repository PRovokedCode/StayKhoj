import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDistance, formatRent } from '../format.js';

describe('format utilities', () => {
  it('formats INR currency amounts with Indian grouping', () => {
    expect(formatCurrency(5500)).toBe('Rs. 5,500');
    expect(formatCurrency(125000)).toBe('Rs. 1,25,000');
    expect(formatCurrency(0)).toBe('Rs. 0');
    expect(formatCurrency(5499.6)).toBe('Rs. 5,500');
  });

  it('handles non-finite values in formatCurrency and formatRent', () => {
    expect(formatCurrency(NaN)).toBe('Rs. —');
    expect(formatCurrency(Infinity)).toBe('Rs. —');
    expect(formatCurrency(null)).toBe('Rs. —');
    expect(formatRent(undefined)).toBe('Rs. — / month');
    expect(formatRent(8500)).toBe('Rs. 8,500 / month');
  });

  it('formats distances to one decimal place and ignores invalid values', () => {
    expect(formatDistance(0)).toBe('0 km away');
    expect(formatDistance(0.84)).toBe('0.8 km away');
    expect(formatDistance(2.04)).toBe('2 km away');
    expect(formatDistance(3.75)).toBe('3.8 km away');
    expect(formatDistance(-1)).toBe('');
    expect(formatDistance(NaN)).toBe('');
    expect(formatDistance(null)).toBe('');
  });
});
