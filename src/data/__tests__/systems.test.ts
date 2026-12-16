import { describe, expect, it } from 'vitest';
import { FEATURE_FLAGS, isSystemEnabled } from '../../config/features';
import { getVisibleCases } from '../cases';
import { getSystemBySlug, getVisibleSystems } from '../systems';

describe('systems & cases feature flag gating', () => {
  it('keeps fireSafety disabled by default', () => {
    expect(FEATURE_FLAGS.fireSafety).toBe(false);
    expect(isSystemEnabled('fire-safety')).toBe(false);
    expect(isSystemEnabled('power')).toBe(true);
    expect(isSystemEnabled('unknown-system')).toBe(false);
  });

  it('returns 5 visible systems excluding fire-safety', () => {
    const visible = getVisibleSystems();
    expect(visible).toHaveLength(5);
    expect(visible.map((s) => s.slug)).not.toContain('fire-safety');
    expect(visible.map((s) => s.slug)).toEqual(
      expect.arrayContaining(['power', 'mechanics', 'automation', 'skud', 'cctv'])
    );
  });

  it('returns undefined for disabled or unknown slugs and valid definition for enabled slug', () => {
    expect(getSystemBySlug('fire-safety')).toBeUndefined();
    expect(getSystemBySlug('non-existent')).toBeUndefined();

    const power = getSystemBySlug('power');
    expect(power).toBeDefined();
    expect(power?.color).toBe('#F59E0B');
    expect(power?.ppr.monthly.length).toBeGreaterThan(0);
    expect(power?.poiTelemetry.length).toBeGreaterThan(0);
  });

  it('strips disabled system tags from visible case studies', () => {
    const cases = getVisibleCases();
    expect(cases.length).toBeGreaterThanOrEqual(4);
    for (const item of cases) {
      expect(item.systems).not.toContain('fire-safety');
    }

    expect(getVisibleCases('fire-safety')).toEqual([]);
    const powerCases = getVisibleCases('power');
    expect(powerCases.length).toBeGreaterThan(0);
    expect(powerCases.every((c) => c.systems.includes('power'))).toBe(true);
  });
});
