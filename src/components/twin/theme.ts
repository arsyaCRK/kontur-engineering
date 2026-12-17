import type { SystemSlug } from '../../config/features';
import { useTheme, type ThemeMode } from '../../context/ThemeContext';

/**
 * Safely reads the current theme mode from ThemeContext, defaulting to 'dark'
 * when twin components are rendered standalone (e.g. isolated unit tests).
 */
export function useSafeTheme(): ThemeMode {
  try {
    return useTheme().theme;
  } catch {
    return 'dark';
  }
}

const LIGHT_READABLE_SYSTEM_COLORS: Record<SystemSlug, string> = {
  power: '#B45309',
  mechanics: '#0E7490',
  automation: '#047857',
  skud: '#C2410C',
  cctv: '#1D4ED8',
  sks: '#4D7C0F',
  'fire-safety': '#B91C1C',
};

/**
 * Returns WCAG AA (>= 4.5:1) readable text color for a system slug on the active theme surface.
 */
export function getReadableSystemColor(
  slug: SystemSlug,
  theme: ThemeMode,
  fallbackHex: string,
): string {
  if (theme === 'light') {
    return LIGHT_READABLE_SYSTEM_COLORS[slug] ?? fallbackHex;
  }
  return fallbackHex;
}

export interface TwinSceneThemePalette {
  background: string;
  fog: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fillColor: string;
  fillIntensity: number;
  slab: string;
  plinth: string;
  column: string;
  facadeGlass: string;
  spandrel: string;
  coreShaft: string;
  mullion: string;
  canopyGlass: string;
  railMetal: string;
  ductShell: string;
  edgeSolid: string;
  edgeXray: string;
  subtleEdge: string;
  gridCell: string;
  gridSection: string;
  shadowColor: string;
  shadowOpacity: number;
  systemBodyBase: string;
  systemBodyMix: number;
  emissiveScale: number;
}

export const TWIN_THEME_PALETTES: Record<ThemeMode, TwinSceneThemePalette> = {
  dark: {
    background: '#0A0D12',
    fog: '#0A0D12',
    hemiSky: '#CBD5E1',
    hemiGround: '#0F172A',
    hemiIntensity: 0.68,
    keyColor: '#F8FAFC',
    keyIntensity: 2.15,
    rimColor: '#38BDF8',
    rimIntensity: 1.25,
    fillColor: '#94A3B8',
    fillIntensity: 0.45,
    slab: '#192230',
    plinth: '#121923',
    column: '#28364A',
    facadeGlass: '#1D3550',
    spandrel: '#151E2C',
    coreShaft: '#182434',
    mullion: '#33465E',
    canopyGlass: '#264B6E',
    railMetal: '#475C78',
    ductShell: '#1E2A3A',
    edgeSolid: '#3B506D',
    edgeXray: '#344963',
    subtleEdge: '#27374D',
    gridCell: '#1B2638',
    gridSection: '#2F435E',
    shadowColor: '#000000',
    shadowOpacity: 0.56,
    systemBodyBase: '#182231',
    systemBodyMix: 0.18,
    emissiveScale: 1.0,
  },
  light: {
    background: '#E6ECF3',
    fog: '#E6ECF3',
    hemiSky: '#FFFFFF',
    hemiGround: '#CBD5E1',
    hemiIntensity: 1.25,
    keyColor: '#FFFDF8',
    keyIntensity: 2.45,
    rimColor: '#7DD3FC',
    rimIntensity: 0.72,
    fillColor: '#E2E8F0',
    fillIntensity: 0.65,
    slab: '#F8FAFC',
    plinth: '#DCE4EE',
    column: '#D6E0EC',
    facadeGlass: '#93C5FD',
    spandrel: '#CBD5E1',
    coreShaft: '#E2E8F0',
    mullion: '#94A3B8',
    canopyGlass: '#7DD3FC',
    railMetal: '#64748B',
    ductShell: '#CBD5E1',
    edgeSolid: '#475569',
    edgeXray: '#475569',
    subtleEdge: '#64748B',
    gridCell: '#CBD5E1',
    gridSection: '#94A3B8',
    shadowColor: '#334155',
    shadowOpacity: 0.34,
    systemBodyBase: '#273449',
    systemBodyMix: 0.24,
    emissiveScale: 0.68,
  },
};
