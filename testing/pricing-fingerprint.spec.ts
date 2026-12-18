import { describe, expect, it } from 'vitest';
import {
  computePricingGrid,
  computeReferenceCents,
  fnv1a32,
} from './pricing-grid.helper';

describe('pricing reference fingerprint', () => {
  it('FP-01 exhaustive reference grid', { timeout: 60000 }, () => {
    // Validate FNV-1a 32-bit implementation against published reference vectors first.
    expect(fnv1a32('')).toBe('811c9dc5');
    expect(fnv1a32('a')).toBe('e40c292c');
    expect(fnv1a32('foobar')).toBe('bf9cf968');

    const result = computePricingGrid();
    expect(result.total).toBe(9996401);
    expect(result.mismatches).toBe(1690798);
    expect(result.down).toBe(1690798);
    expect(result.up).toBe(0);
    expect(result.fingerprint).toBe('c257d4f8');
  });

  it.each([
    { width: 1200, height: 1000, expectedCents: 1800000 },
    { width: 301, height: 301, expectedCents: 135902 },
  ])(
    'FP-02 reference oracle ($width x $height)',
    { timeout: 60000 },
    ({ width, height, expectedCents }) => {
      expect(computeReferenceCents(width, height)).toBe(expectedCents);
    },
  );
});
