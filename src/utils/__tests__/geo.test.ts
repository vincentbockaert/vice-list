import { describe, expect, it } from 'vitest';
import { computeRouteDistanceKm, haversineKm, kmToMiles } from '../geo';

describe('geo utilities', () => {
  it('computes distance between two Miami landmarks', () => {
    const brickell = { lat: 25.7652, lng: -80.1918 };
    const oceanDrive = { lat: 25.7806, lng: -80.1304 };
    const dist = haversineKm(brickell, oceanDrive);
    expect(dist).toBeGreaterThan(5.5);
    expect(dist).toBeLessThan(7.5);
  });

  it('returns 0 for fewer than 2 route stops', () => {
    expect(computeRouteDistanceKm([])).toBe(0);
    expect(computeRouteDistanceKm([{ lat: 25.76, lng: -80.19 }])).toBe(0);
  });

  it('sums multi-stop route distances accurately', () => {
    const a = { lat: 25.7652, lng: -80.1918 };
    const b = { lat: 25.8007, lng: -80.1991 };
    const c = { lat: 25.7806, lng: -80.1304 };
    const total = computeRouteDistanceKm([a, b, c]);
    expect(total).toBeCloseTo(haversineKm(a, b) + haversineKm(b, c), 5);
    expect(kmToMiles(10)).toBeCloseTo(6.21371, 4);
  });
});
