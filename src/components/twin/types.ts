import type { SystemSlug } from '../../config/features';

export type TwinViewportMode = 'hero' | 'system' | 'paused';

export interface DigitalTwinViewportProps {
  mode: TwinViewportMode;
  routeSystemSlug?: SystemSlug | null;
}

export const FLOOR_EXPLODE_OFFSETS = {
  basement: -1.0,
  lobby: -0.25,
  floor2: 0.55,
  floor3: 1.35,
  floor4: 2.15,
  roof: 2.95,
} as const;

export function getExplodedOffsetForY(y: number): number {
  if (y < 0) return FLOOR_EXPLODE_OFFSETS.basement;
  if (y < 1.95) return FLOOR_EXPLODE_OFFSETS.lobby;
  if (y < 3.5) return FLOOR_EXPLODE_OFFSETS.floor2;
  if (y < 5.1) return FLOOR_EXPLODE_OFFSETS.floor3;
  if (y < 6.7) return FLOOR_EXPLODE_OFFSETS.floor4;
  return FLOOR_EXPLODE_OFFSETS.roof;
}

export interface ProjectedPoiItem {
  id: string;
  slug: SystemSlug;
  anchorX: number;
  anchorY: number;
  visible: boolean;
  depth: number;
}

export interface PoiOverlayHandle {
  update: (items: ProjectedPoiItem[], viewportWidth: number, viewportHeight: number) => void;
  clear: () => void;
}
