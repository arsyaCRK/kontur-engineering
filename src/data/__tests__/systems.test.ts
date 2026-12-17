import { describe, expect, it } from 'vitest';
import { FEATURE_FLAGS, isSystemEnabled } from '../../config/features';
import { SITE_CONFIG } from '../../config/site';
import { getVisibleCases } from '../cases';
import { getSystemBySlug, getVisibleSystems } from '../systems';

describe('systems & cases feature flag gating and content rules', () => {
  it('keeps fireSafety disabled by default and enables 6 systems including sks', () => {
    expect(FEATURE_FLAGS.fireSafety).toBe(false);
    expect(isSystemEnabled('fire-safety')).toBe(false);
    expect(isSystemEnabled('power')).toBe(true);
    expect(isSystemEnabled('sks')).toBe(true);
    expect(isSystemEnabled('unknown-system')).toBe(false);
  });

  it('returns 6 visible systems including sks and excluding fire-safety', () => {
    const visible = getVisibleSystems();
    expect(visible).toHaveLength(6);
    expect(visible.map((s) => s.slug)).not.toContain('fire-safety');
    expect(visible.map((s) => s.slug)).toEqual(
      expect.arrayContaining(['power', 'mechanics', 'automation', 'skud', 'cctv', 'sks'])
    );
  });

  it('returns undefined for disabled or unknown slugs and valid definitions for sks, automation, mechanics', () => {
    expect(getSystemBySlug('fire-safety')).toBeUndefined();
    expect(getSystemBySlug('non-existent')).toBeUndefined();

    const power = getSystemBySlug('power');
    expect(power).toBeDefined();
    expect(power?.color).toBe('#F59E0B');

    const sks = getSystemBySlug('sks');
    expect(sks).toBeDefined();
    expect(sks?.code).toBe('SYS-SKS-06');
    expect(sks?.color).toBe('#84CC16');
    expect(sks?.iconName).toBe('network');
    expect(sks?.poiTelemetry.length).toBeGreaterThanOrEqual(2);

    const automation = getSystemBySlug('automation');
    expect(automation?.summary).toContain('BACnet/IP, Modbus RTU/TCP, KNX');
    expect(automation?.scope.join(' ')).toContain('BACnet/IP, Modbus RTU/TCP, KNX');

    const mechanics = getSystemBySlug('mechanics');
    const mechanicsText = JSON.stringify(mechanics);
    expect(mechanicsText).toMatch(/сплит/i);
    expect(mechanicsText).toMatch(/прецизионн/i);
  });

  it('strips disabled system tags from visible case studies and includes sks cases', () => {
    const cases = getVisibleCases();
    expect(cases.length).toBeGreaterThanOrEqual(4);
    for (const item of cases) {
      expect(item.systems).not.toContain('fire-safety');
    }

    expect(getVisibleCases('fire-safety')).toEqual([]);
    const sksCases = getVisibleCases('sks');
    expect(sksCases.length).toBeGreaterThan(0);
    expect(sksCases.every((c) => c.systems.includes('sks'))).toBe(true);
  });

  it('contains zero case-insensitive occurrences of "аудит" or "обследование" across systems, cases, and site config', () => {
    const systemsSerialized = JSON.stringify(getVisibleSystems());
    const casesSerialized = JSON.stringify(getVisibleCases());
    const siteSerialized = JSON.stringify(SITE_CONFIG);

    for (const payload of [systemsSerialized, casesSerialized, siteSerialized]) {
      expect(payload).not.toMatch(/аудит/i);
      expect(payload).not.toMatch(/обследован/i);
    }

    expect(systemsSerialized).not.toContain('24/7');
    expect(casesSerialized).not.toContain('24/7');
    expect(JSON.stringify(SITE_CONFIG.slaMetrics)).not.toContain('24/7');
    expect(SITE_CONFIG.tagline).not.toMatch(/комплексн/i);
  });
});
