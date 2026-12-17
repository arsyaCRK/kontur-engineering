import { describe, expect, it } from 'vitest';
import {
  AREA_TIERS,
  BUILDING_TYPES,
  calculateMaintenancePlan,
} from '../configurator';

describe('calculateMaintenancePlan', () => {
  it('exposes all 6 building types (including data-center and other) and 5 area tiers (including under-1k and 1k-5k)', () => {
    expect(BUILDING_TYPES.map((b) => b.value)).toEqual(
      expect.arrayContaining([
        'business-center',
        'warehouse',
        'industrial',
        'mixed-use',
        'data-center',
        'other',
      ])
    );
    expect(BUILDING_TYPES.find((b) => b.value === 'data-center')?.label).toBe('ЦОД');
    expect(BUILDING_TYPES.find((b) => b.value === 'other')?.label).toBe('Другое');

    expect(AREA_TIERS.map((a) => a.value)).toEqual([
      'under-1k',
      '1k-5k',
      '5k-20k',
      '20k-50k',
      'over-50k',
    ]);
    expect(AREA_TIERS[0]?.label).toBe('до 1 000 м²');
    expect(AREA_TIERS[1]?.label).toBe('1 000 – 5 000 м²');
  });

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
      areaTier: 'under-1k',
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

  it('supports data-center and other building types across under-1k and 1k-5k tiers without currency or audit wording', () => {
    const dcPlan = calculateMaintenancePlan({
      buildingType: 'data-center',
      areaTier: '1k-5k',
      systems: ['power', 'mechanics', 'sks', 'automation'],
    });
    expect(dcPlan.valid).toBe(true);
    expect(dcPlan.summaryNote).toContain('ЦОД');
    expect(dcPlan.summaryNote).toContain('1 000 – 5 000 м²');
    expect(dcPlan.summaryNote).toContain('СКС');

    const otherPlan = calculateMaintenancePlan({
      buildingType: 'other',
      areaTier: 'under-1k',
      systems: ['sks', 'skud'],
    });
    expect(otherPlan.valid).toBe(true);
    expect(otherPlan.summaryNote).toContain('Другое');
    expect(otherPlan.summaryNote).toContain('до 1 000 м²');

    const serialized = JSON.stringify([dcPlan, otherPlan, BUILDING_TYPES, AREA_TIERS]);
    expect(serialized).not.toMatch(/[₽$€]/);
    expect(serialized).not.toMatch(/\bруб\.?\b/i);
    expect(serialized).not.toMatch(/аудит/i);
  });

  it('computes brigade, visits, and PPR checklist without any currency symbols or prices', () => {
    const result = calculateMaintenancePlan({
      buildingType: 'industrial',
      areaTier: 'over-50k',
      systems: ['power', 'mechanics', 'automation', 'skud', 'cctv', 'sks'],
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
    expect(serialized).not.toMatch(/аудит/i);
  });
});
