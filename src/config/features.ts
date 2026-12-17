export const FEATURE_FLAGS = {
  fireSafety: false,
} as const;

export type SystemSlug =
  | 'skud'
  | 'cctv'
  | 'automation'
  | 'mechanics'
  | 'power'
  | 'sks'
  | 'fire-safety';

export type ViewMode = 'xray' | 'exploded' | 'solid';

const ALL_SYSTEM_SLUGS: ReadonlySet<string> = new Set<SystemSlug>([
  'skud',
  'cctv',
  'automation',
  'mechanics',
  'power',
  'sks',
  'fire-safety',
]);

export function isSystemEnabled(slug: string): slug is SystemSlug {
  if (!ALL_SYSTEM_SLUGS.has(slug)) {
    return false;
  }
  if (slug === 'fire-safety') {
    return FEATURE_FLAGS.fireSafety;
  }
  return true;
}
