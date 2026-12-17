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
  power: '#92400E',
  mechanics: '#0E5A70',
  automation: '#065F46',
  skud: '#9A3412',
  cctv: '#1E40AF',
  sks: '#3F6212',
  'fire-safety': '#991B1B',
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
    gridCell: '#253650',
    gridSection: '#446085',
    shadowColor: '#000000',
    shadowOpacity: 0.56,
    systemBodyBase: '#182231',
    systemBodyMix: 0.18,
    emissiveScale: 1.0,
  },
  light: {
    background: '#B8BDC4',
    fog: '#B8BDC4',
    hemiSky: '#ECEEF1',
    hemiGround: '#8E959F',
    hemiIntensity: 1.2,
    keyColor: '#F9FAFB',
    keyIntensity: 2.35,
    rimColor: '#C5CAD1',
    rimIntensity: 0.72,
    fillColor: '#AEB4BC',
    fillIntensity: 0.62,
    slab: '#D8DCE1',
    plinth: '#A6ACB5',
    column: '#A8AEB7',
    facadeGlass: '#7F8792',
    spandrel: '#9BA1AA',
    coreShaft: '#B2B8C0',
    mullion: '#606770',
    canopyGlass: '#727A85',
    railMetal: '#464C54',
    ductShell: '#9EA4AD',
    edgeSolid: '#2E333B',
    edgeXray: '#373D46',
    subtleEdge: '#4E545E',
    gridCell: '#878E98',
    gridSection: '#565D67',
    shadowColor: '#1D2025',
    shadowOpacity: 0.4,
    systemBodyBase: '#262A30',
    systemBodyMix: 0.24,
    emissiveScale: 0.72,
  },
};
