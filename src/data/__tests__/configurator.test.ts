import { describe, expect, it } from 'vitest';
import { calculateMaintenancePlan } from '../configurator';

describe('calculateMaintenancePlan', () => {
  it('returns valid: false when no systems are selected', () => {
    const result = calculateMaintenancePlan({
      buildingType: 'business-center',
      areaTier: '5k-20k',
      systems: [],
    });

    expect(result.valid).toBe(false);
    expect(result.pprChecklist).toEqual([]);
  });

  it('ignores disabled fire-safety system when passed alone or mixed', () => {
    const onlyDisabled = calculateMaintenancePlan({
      buildingType: 'warehouse',
      areaTier: 'under-5k',
      systems: ['fire-safety'],
    });
    expect(onlyDisabled.valid).toBe(false);

    const mixed = calculateMaintenancePlan({
      buildingType: 'business-center',
      areaTier: '20k-50k',
      systems: ['power', 'mechanics', 'fire-safety'],
    });
    expect(mixed.valid).toBe(true);
    expect(mixed.summaryNote).not.toMatch(/пожар/i);
    for (const group of mixed.pprChecklist) {
      for (const item of group.items) {
        expect(item).not.toMatch(/пожар/i);
      }
    }
  });

  it('computes brigade, visits, and PPR checklist without any currency symbols or prices', () => {
    const result = calculateMaintenancePlan({
      buildingType: 'industrial',
      areaTier: 'over-50k',
      systems: ['power', 'mechanics', 'automation', 'skud', 'cctv'],
    });

    expect(result.valid).toBe(true);
    expect(result.teamSizeLabel.length).toBeGreaterThan(5);
    expect(result.visitFrequency.length).toBeGreaterThan(5);
    expect(result.responseSla.length).toBeGreaterThan(5);
    expect(result.pprChecklist).toHaveLength(3);
    expect(result.pprChecklist.every((g) => g.items.length > 0)).toBe(true);

    const serialized = JSON.stringify(result);
    expect(serialized).not.toMatch(/[₽$€]/);
    expect(serialized).not.toMatch(/\bруб\.?\b/i);
  });
});
