import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Edges, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import type { ThemeMode } from '../../context/ThemeContext';
import { TWIN_THEME_PALETTES, useSafeTheme } from './theme';
import { useTwin } from './TwinContext';
import { FLOOR_EXPLODE_OFFSETS } from './types';
import { prefersReducedMotion, subscribeReducedMotion } from './webgl';

const SYSTEM_COLORS: Record<SystemSlug, string> = {
  power: '#F59E0B',
  mechanics: '#22D3EE',
  automation: '#10B981',
  skud: '#F97316',
  cctv: '#3B82F6',
  sks: '#84CC16',
  'fire-safety': '#EF4444',
};

const PERIMETER_COLUMNS: ReadonlyArray<readonly [number, number]> = [
  [-3.55, -2.75],
  [-1.2, -2.75],
  [1.2, -2.75],
  [3.55, -2.75],
  [-3.55, 0],
  [3.55, 0],
  [-3.55, 2.75],
  [-1.2, 2.75],
  [1.2, 2.75],
  [3.55, 2.75],
];

const UPPER_FLOORS = [
  { key: 'floor2', floorNum: 2, baseY: 2.0, offsetKey: 'floor2' as const },
  { key: 'floor3', floorNum: 3, baseY: 3.6, offsetKey: 'floor3' as const },
  { key: 'floor4', floorNum: 4, baseY: 5.2, offsetKey: 'floor4' as const },
] as const;

interface InstanceTransform {
  pos: readonly [number, number, number];
  scale: readonly [number, number, number];
  rot?: readonly [number, number, number];
}

const TEMP_OBJ = new THREE.Object3D();

function InstancedGeometry({
  geometry,
  material,
  transforms,
  castShadow = false,
  receiveShadow = false,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  transforms: readonly InstanceTransform[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < transforms.length; i += 1) {
      const { pos, scale, rot } = transforms[i];
      TEMP_OBJ.position.set(pos[0], pos[1], pos[2]);
      if (rot) {
        TEMP_OBJ.rotation.set(rot[0], rot[1], rot[2]);
      } else {
        TEMP_OBJ.rotation.set(0, 0, 0);
      }
      TEMP_OBJ.scale.set(scale[0], scale[1], scale[2]);
      TEMP_OBJ.updateMatrix();
      mesh.setMatrixAt(i, TEMP_OBJ.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [transforms]);

  if (transforms.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, transforms.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      frustumCulled={false}
    />
  );
}

interface SystemMaterialSet {
  baseColor: THREE.Color;
  body: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  volume: THREE.MeshStandardMaterial;
}

function createSystemMaterials(hex: string, theme: ThemeMode): SystemMaterialSet {
  const palette = TWIN_THEME_PALETTES[theme];
  const color = new THREE.Color(hex);
  const bodyTint = new THREE.Color(palette.systemBodyBase).lerp(color, palette.systemBodyMix);

  return {
    baseColor: color,
    body: new THREE.MeshStandardMaterial({
      color: bodyTint,
      metalness: 0.56,
      roughness: 0.36,
      transparent: true,
      opacity: 0.94,
    }),
    accent: new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.52 * palette.emissiveScale,
      metalness: 0.3,
      roughness: 0.28,
      transparent: true,
      opacity: 0.96,
    }),
    volume: new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.38 * palette.emissiveScale,
      metalness: 0.1,
      roughness: 0.25,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };
}

function createTargetParams(
  slug: SystemSlug,
  activeSystem: SystemSlug | null,
  emissiveScale: number,
): { bodyOpacity: number; accentOpacity: number; emissive: number; volumeOpacity: number } {
  if (activeSystem === null) {
    return {
      bodyOpacity: 0.94,
      accentOpacity: 0.96,
      emissive: 0.52 * emissiveScale,
      volumeOpacity: 0.2,
    };
  }
  if (activeSystem === slug) {
    return {
      bodyOpacity: 1.0,
      accentOpacity: 1.0,
      emissive: 1.12 * emissiveScale,
      volumeOpacity: 0.34,
    };
  }
  return {
    bodyOpacity: 0.14,
    accentOpacity: 0.15,
    emissive: 0.03 * emissiveScale,
    volumeOpacity: 0.02,
  };
}

function colorDistSq(a: THREE.Color, b: THREE.Color): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

/** Build instanced curtain-wall mullions (vertical) & transoms (horizontal) across all 4 facades */
function buildFacadeMullionTransforms(
  yCenter: number,
  height: number,
  includeFrontCenterGap: boolean,
): InstanceTransform[] {
  const items: InstanceTransform[] = [];
  const xPositions = [-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6];
  const zPositions = [-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7];

  // Vertical mullions on Front (+Z) & Rear (-Z)
  for (const x of xPositions) {
    items.push({ pos: [x, yCenter, -3.01], scale: [0.05, height, 0.06] });
    if (!includeFrontCenterGap || Math.abs(x) >= 1.55) {
      items.push({ pos: [x, yCenter, 3.01], scale: [0.05, height, 0.06] });
    }
  }
  // Vertical mullions on West (-X) & East (+X)
  for (const z of zPositions) {
    items.push({ pos: [-3.81, yCenter, z], scale: [0.06, height, 0.05] });
    items.push({ pos: [3.81, yCenter, z], scale: [0.06, height, 0.05] });
  }

  // Horizontal transoms (2 bands per floor) on all 4 facades
  const transomOffsets = [-height * 0.18, height * 0.24];
  for (const dy of transomOffsets) {
    const ty = yCenter + dy;
    items.push({ pos: [0, ty, -3.01], scale: [7.56, 0.045, 0.055] });
    items.push({ pos: [-3.81, ty, 0], scale: [0.055, 0.045, 5.96] });
    items.push({ pos: [3.81, ty, 0], scale: [0.055, 0.045, 5.96] });
    if (includeFrontCenterGap) {
      items.push({ pos: [-2.65, ty, 3.01], scale: [2.25, 0.045, 0.055] });
      items.push({ pos: [2.65, ty, 3.01], scale: [2.25, 0.045, 0.055] });
    } else {
      items.push({ pos: [0, ty, 3.01], scale: [7.56, 0.045, 0.055] });
    }
  }

  return items;
}

export interface BuildingModelProps {
  theme?: ThemeMode;
}

export function BuildingModel({ theme: themeProp }: BuildingModelProps) {
  const safeTheme = useSafeTheme();
  const theme = themeProp ?? safeTheme;
  const palette = TWIN_THEME_PALETTES[theme];

  const { viewMode, activeSystem } = useTwin();
  const invalidate = useThree((state) => state.invalidate);
  const fireSafetyEnabled = isSystemEnabled('fire-safety');

  const reducedMotionRef = useRef<boolean>(prefersReducedMotion());
  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion();
    return subscribeReducedMotion((reduced) => {
      reducedMotionRef.current = reduced;
      invalidate();
    });
  }, [invalidate]);

  useEffect(() => {
    invalidate();
  }, [viewMode, activeSystem, fireSafetyEnabled, theme, invalidate]);

  // Level group refs for damped exploded animation
  const basementRef = useRef<THREE.Group>(null);
  const lobbyRef = useRef<THREE.Group>(null);
  const floor2Ref = useRef<THREE.Group>(null);
  const floor3Ref = useRef<THREE.Group>(null);
  const floor4Ref = useRef<THREE.Group>(null);
  const roofRef = useRef<THREE.Group>(null);

  // Vertical riser refs that stretch seamlessly across exploded levels
  const powerRiserRef = useRef<THREE.Group>(null);
  const mechanicsRiserRef = useRef<THREE.Group>(null);
  const bmsBackboneRef = useRef<THREE.Group>(null);
  const sksRiserRef = useRef<THREE.Group>(null);
  const fireRiserRef = useRef<THREE.Group>(null);

  // Animated mechanical & telemetry elements (8 chiller fans + telemetry/flow pulses)
  const fanBladeRefs = useRef<Array<THREE.Group | null>>([]);
  const bmsPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const flowPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const sksPulseRef = useRef<THREE.Mesh>(null);

  // Shared unit geometry for InstancedMesh repeating elements (disposed on unmount)
  const sharedGeo = useMemo(() => {
    return {
      unitBox: new THREE.BoxGeometry(1, 1, 1),
    };
  }, []);

  useEffect(() => {
    return () => {
      sharedGeo.unitBox.dispose();
    };
  }, [sharedGeo]);

  // Precomputed static instanced transforms for architectural elements (zero runtime allocation)
  const staticInstances = useMemo(() => {
    const basementColumns: InstanceTransform[] = PERIMETER_COLUMNS.map(([cx, cz]) => ({
      pos: [cx, -0.9, cz],
      scale: [0.24, 1.78, 0.24],
    }));

    const lobbyColumns: InstanceTransform[] = PERIMETER_COLUMNS.map(([cx, cz]) => ({
      pos: [cx, 1.0, cz],
      scale: [0.24, 1.9, 0.24],
    }));

    const upperColumns = (y: number): InstanceTransform[] =>
      PERIMETER_COLUMNS.map(([cx, cz]) => ({
        pos: [cx, y + 0.8, cz],
        scale: [0.2, 1.48, 0.2],
      }));

    // Dry-type transformer cooling radiator fins (3 coil banks × 7 fins = 21 fins in 1 draw call)
    const transformerFins: InstanceTransform[] = [];
    for (const cx of [-0.44, 0, 0.44]) {
      for (let i = -3; i <= 3; i += 1) {
        transformerFins.push({
          pos: [cx + i * 0.055, 0.04, 0],
          scale: [0.018, 0.66, 0.48],
        });
      }
    }

    // Roof safety parapet railing balusters & rails (full perimeter in 1 draw call)
    const roofRailings: InstanceTransform[] = [];
    // Horizontal top & mid rails on all 4 sides
    for (const ry of [7.62, 7.45]) {
      roofRailings.push({ pos: [0, ry, 3.04], scale: [7.78, 0.03, 0.03] });
      roofRailings.push({ pos: [0, ry, -3.04], scale: [7.78, 0.03, 0.03] });
      roofRailings.push({ pos: [-3.86, ry, 0], scale: [0.03, 0.03, 6.12] });
      roofRailings.push({ pos: [3.86, ry, 0], scale: [0.03, 0.03, 6.12] });
    }
    // Vertical safety balusters around perimeter
    for (let x = -3.86; x <= 3.87; x += 0.965) {
      roofRailings.push({ pos: [x, 7.51, 3.04], scale: [0.03, 0.28, 0.03] });
      roofRailings.push({ pos: [x, 7.51, -3.04], scale: [0.03, 0.28, 0.03] });
    }
    for (let z = -2.28; z <= 2.29; z += 0.76) {
      roofRailings.push({ pos: [-3.86, 7.51, z], scale: [0.03, 0.28, 0.03] });
      roofRailings.push({ pos: [3.86, 7.51, z], scale: [0.03, 0.28, 0.03] });
    }

    // 42U Telecom rack patch-panel horizontal stripes (2 racks × 7 U-bars = 14 bars in 1 draw call)
    const rackUnitStripes: InstanceTransform[] = [];
    for (const rx of [-0.34, 0.34]) {
      for (let u = 0; u < 7; u += 1) {
        rackUnitStripes.push({
          pos: [rx, -0.34 + u * 0.115, 0.29],
          scale: [0.42, 0.038, 0.025],
        });
      }
    }

    // Precision AC front angled louver grille slats (6 slats in 1 draw call)
    const precisionAcLouvers: InstanceTransform[] = [];
    for (let i = 0; i < 6; i += 1) {
      precisionAcLouvers.push({
        pos: [0, 0.22 - i * 0.1, 0.32],
        scale: [0.64, 0.026, 0.04],
        rot: [0.35, 0, 0],
      });
    }

    // Curtain wall mullions & transoms per level
    const lobbyMullions = buildFacadeMullionTransforms(1.0, 1.86, true);
    const floor2Mullions = buildFacadeMullionTransforms(2.85, 1.44, false);
    const floor3Mullions = buildFacadeMullionTransforms(4.45, 1.44, false);
    const floor4Mullions = buildFacadeMullionTransforms(6.05, 1.44, false);

    return {
      basementColumns,
      lobbyColumns,
      upperColumns2: upperColumns(2.0),
      upperColumns3: upperColumns(3.6),
      upperColumns4: upperColumns(5.2),
      transformerFins,
      roofRailings,
      rackUnitStripes,
      precisionAcLouvers,
      lobbyMullions,
      floor2Mullions,
      floor3Mullions,
      floor4Mullions,
    };
  }, []);

  // Shared architectural & system materials (initial theme applied, smoothly lerped on theme switch)
  const materials = useMemo(() => {
    const p = TWIN_THEME_PALETTES[theme];
    const slab = new THREE.MeshStandardMaterial({
      color: p.slab,
      metalness: 0.22,
      roughness: 0.58,
      transparent: true,
      opacity: 0.86,
    });
    const plinth = new THREE.MeshStandardMaterial({
      color: p.plinth,
      metalness: 0.18,
      roughness: 0.72,
    });
    const column = new THREE.MeshStandardMaterial({
      color: p.column,
      metalness: 0.45,
      roughness: 0.4,
      transparent: true,
      opacity: 0.92,
    });
    const facadeGlass = new THREE.MeshStandardMaterial({
      color: p.facadeGlass,
      metalness: 0.35,
      roughness: 0.14,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const spandrel = new THREE.MeshStandardMaterial({
      color: p.spandrel,
      metalness: 0.42,
      roughness: 0.44,
      transparent: true,
      opacity: 0.48,
    });
    const coreShaft = new THREE.MeshStandardMaterial({
      color: p.coreShaft,
      metalness: 0.25,
      roughness: 0.45,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const mullion = new THREE.MeshStandardMaterial({
      color: p.mullion,
      metalness: 0.62,
      roughness: 0.34,
      transparent: true,
      opacity: 0.5,
    });
    const canopyGlass = new THREE.MeshStandardMaterial({
      color: p.canopyGlass,
      metalness: 0.28,
      roughness: 0.12,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const railMetal = new THREE.MeshStandardMaterial({
      color: p.railMetal,
      metalness: 0.68,
      roughness: 0.32,
    });
    const ductShell = new THREE.MeshStandardMaterial({
      color: p.ductShell,
      metalness: 0.25,
      roughness: 0.78,
    });

    const systems: Record<SystemSlug, SystemMaterialSet> = {
      power: createSystemMaterials(SYSTEM_COLORS.power, theme),
      mechanics: createSystemMaterials(SYSTEM_COLORS.mechanics, theme),
      automation: createSystemMaterials(SYSTEM_COLORS.automation, theme),
      skud: createSystemMaterials(SYSTEM_COLORS.skud, theme),
      cctv: createSystemMaterials(SYSTEM_COLORS.cctv, theme),
      sks: createSystemMaterials(SYSTEM_COLORS.sks, theme),
      'fire-safety': createSystemMaterials(SYSTEM_COLORS['fire-safety'], theme),
    };

    return {
      slab,
      plinth,
      column,
      facadeGlass,
      spandrel,
      coreShaft,
      mullion,
      canopyGlass,
      railMetal,
      ductShell,
      systems,
    };
  }, []);

  // Pre-allocated target Three.Colors for smooth theme transitions
  const themeColorTargets = useMemo(() => {
    const p = TWIN_THEME_PALETTES[theme];
    const sysBase = new THREE.Color(p.systemBodyBase);
    const systemBodyTargets = {} as Record<SystemSlug, THREE.Color>;
    (Object.keys(SYSTEM_COLORS) as SystemSlug[]).forEach((slug) => {
      systemBodyTargets[slug] = sysBase
        .clone()
        .lerp(new THREE.Color(SYSTEM_COLORS[slug]), p.systemBodyMix);
    });

    return {
      slab: new THREE.Color(p.slab),
      plinth: new THREE.Color(p.plinth),
      column: new THREE.Color(p.column),
      facadeGlass: new THREE.Color(p.facadeGlass),
      spandrel: new THREE.Color(p.spandrel),
      coreShaft: new THREE.Color(p.coreShaft),
      mullion: new THREE.Color(p.mullion),
      canopyGlass: new THREE.Color(p.canopyGlass),
      railMetal: new THREE.Color(p.railMetal),
      ductShell: new THREE.Color(p.ductShell),
      systemBodyTargets,
      emissiveScale: p.emissiveScale,
    };
  }, [theme]);

  useEffect(() => {
    return () => {
      materials.slab.dispose();
      materials.plinth.dispose();
      materials.column.dispose();
      materials.facadeGlass.dispose();
      materials.spandrel.dispose();
      materials.coreShaft.dispose();
      materials.mullion.dispose();
      materials.canopyGlass.dispose();
      materials.railMetal.dispose();
      materials.ductShell.dispose();
      (Object.keys(materials.systems) as SystemSlug[]).forEach((slug) => {
        materials.systems[slug].body.dispose();
        materials.systems[slug].accent.dispose();
        materials.systems[slug].volume.dispose();
      });
    };
  }, [materials]);

  // Smoothly interpolate floor separation, shell mode, theme palette, layer dimming, and idle animations
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const reduced = reducedMotionRef.current;
    const lerpAlpha = reduced ? 1 : 1 - Math.exp(-6.5 * delta);
    const themeAlpha = reduced ? 1 : 1 - Math.exp(-5.5 * delta);

    const isExploded = viewMode === 'exploded';
    const isSolid = viewMode === 'solid';

    let needsMoreFrames = false;

    // 1. Floor vertical separation
    const targets = {
      basement: isExploded ? FLOOR_EXPLODE_OFFSETS.basement : 0,
      lobby: isExploded ? FLOOR_EXPLODE_OFFSETS.lobby : 0,
      floor2: isExploded ? FLOOR_EXPLODE_OFFSETS.floor2 : 0,
      floor3: isExploded ? FLOOR_EXPLODE_OFFSETS.floor3 : 0,
      floor4: isExploded ? FLOOR_EXPLODE_OFFSETS.floor4 : 0,
      roof: isExploded ? FLOOR_EXPLODE_OFFSETS.roof : 0,
    };

    const moveGroupY = (ref: React.RefObject<THREE.Group | null>, target: number): number => {
      if (!ref.current) return target;
      ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, target, lerpAlpha);
      if (Math.abs(ref.current.position.y - target) > 0.004) {
        needsMoreFrames = true;
      } else {
        ref.current.position.y = target;
      }
      return ref.current.position.y;
    };

    const bY = moveGroupY(basementRef, targets.basement);
    const lY = moveGroupY(lobbyRef, targets.lobby);
    moveGroupY(floor2Ref, targets.floor2);
    moveGroupY(floor3Ref, targets.floor3);
    const f4Y = moveGroupY(floor4Ref, targets.floor4);
    const rY = moveGroupY(roofRef, targets.roof);

    // Stretch vertical risers cleanly between bottom and top anchors
    const updateRiserSpan = (
      ref: React.RefObject<THREE.Group | null>,
      bottomWorldY: number,
      topWorldY: number,
    ) => {
      if (!ref.current) return;
      const height = Math.max(0.5, topWorldY - bottomWorldY);
      ref.current.position.y = (bottomWorldY + topWorldY) / 2;
      ref.current.scale.y = height;
    };

    updateRiserSpan(powerRiserRef, -1.5 + bY, 6.2 + f4Y);
    updateRiserSpan(mechanicsRiserRef, -1.5 + bY, 7.12 + rY);
    updateRiserSpan(bmsBackboneRef, -1.5 + bY, 7.25 + rY);
    updateRiserSpan(sksRiserRef, 0.4 + lY, 6.2 + f4Y);
    if (fireSafetyEnabled) {
      updateRiserSpan(fireRiserRef, -1.4 + bY, 6.4 + f4Y);
    }

    // 2. Architectural shell viewMode transitions (xray / exploded / solid)
    const targetGlassOpacity = isSolid ? 0.76 : isExploded ? 0.05 : 0.12;
    const targetSpandrelOpacity = isSolid ? 0.96 : isExploded ? 0.28 : 0.48;
    const targetSlabOpacity = isSolid ? 1.0 : isExploded ? 0.94 : 0.86;
    const targetMullionOpacity = isSolid ? 0.96 : isExploded ? 0.24 : 0.5;
    const targetCoreOpacity = isSolid ? 0.5 : 0.18;

    const lerpOpacity = (mat: THREE.Material, target: number) => {
      if (Math.abs(mat.opacity - target) > 0.003) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, target, lerpAlpha);
        if (Math.abs(mat.opacity - target) > 0.003) {
          needsMoreFrames = true;
        } else {
          mat.opacity = target;
        }
      }
    };

    lerpOpacity(materials.facadeGlass, targetGlassOpacity);
    materials.facadeGlass.depthWrite = materials.facadeGlass.opacity > 0.6;
    lerpOpacity(materials.spandrel, targetSpandrelOpacity);
    lerpOpacity(materials.slab, targetSlabOpacity);
    lerpOpacity(materials.mullion, targetMullionOpacity);
    lerpOpacity(materials.coreShaft, targetCoreOpacity);

    // 3. Smooth Light/Dark theme color transitions
    const lerpMatColor = (mat: THREE.MeshStandardMaterial, target: THREE.Color) => {
      if (colorDistSq(mat.color, target) > 0.00001) {
        mat.color.lerp(target, themeAlpha);
        if (colorDistSq(mat.color, target) > 0.00001) {
          needsMoreFrames = true;
        } else {
          mat.color.copy(target);
        }
      }
    };

    lerpMatColor(materials.slab, themeColorTargets.slab);
    lerpMatColor(materials.plinth, themeColorTargets.plinth);
    lerpMatColor(materials.column, themeColorTargets.column);
    lerpMatColor(materials.facadeGlass, themeColorTargets.facadeGlass);
    lerpMatColor(materials.spandrel, themeColorTargets.spandrel);
    lerpMatColor(materials.coreShaft, themeColorTargets.coreShaft);
    lerpMatColor(materials.mullion, themeColorTargets.mullion);
    lerpMatColor(materials.canopyGlass, themeColorTargets.canopyGlass);
    lerpMatColor(materials.railMetal, themeColorTargets.railMetal);
    lerpMatColor(materials.ductShell, themeColorTargets.ductShell);

    // 4. Semantic system highlight / isolation dimming + theme body color sync
    const slugs: SystemSlug[] = fireSafetyEnabled
      ? ['power', 'mechanics', 'automation', 'skud', 'cctv', 'sks', 'fire-safety']
      : ['power', 'mechanics', 'automation', 'skud', 'cctv', 'sks'];

    for (const slug of slugs) {
      const matSet = materials.systems[slug];
      const goal = createTargetParams(slug, activeSystem, themeColorTargets.emissiveScale);

      lerpMatColor(matSet.body, themeColorTargets.systemBodyTargets[slug]);
      lerpOpacity(matSet.body, goal.bodyOpacity);
      lerpOpacity(matSet.accent, goal.accentOpacity);
      lerpOpacity(matSet.volume, goal.volumeOpacity);

      if (Math.abs(matSet.accent.emissiveIntensity - goal.emissive) > 0.004) {
        matSet.accent.emissiveIntensity = THREE.MathUtils.lerp(
          matSet.accent.emissiveIntensity,
          goal.emissive,
          lerpAlpha,
        );
        if (Math.abs(matSet.accent.emissiveIntensity - goal.emissive) > 0.004) {
          needsMoreFrames = true;
        } else {
          matSet.accent.emissiveIntensity = goal.emissive;
        }
      }
    }

    // 5. Idle industrial motion (8 rotating chiller fans & animated telemetry/flow pulses)
    if (!reduced) {
      for (let i = 0; i < fanBladeRefs.current.length; i += 1) {
        const blade = fanBladeRefs.current[i];
        if (blade) {
          blade.rotation.y += delta * (2.8 + (i % 4) * 0.35);
        }
      }

      const elapsed = state.clock.getElapsedTime();
      for (let i = 0; i < bmsPulseRefs.current.length; i += 1) {
        const pulse = bmsPulseRefs.current[i];
        if (pulse) {
          const t = (elapsed * 0.28 + i / 3) % 1;
          pulse.position.y = -0.48 + t * 0.96;
        }
      }

      for (let i = 0; i < flowPulseRefs.current.length; i += 1) {
        const pulse = flowPulseRefs.current[i];
        if (pulse) {
          const t = (elapsed * 0.38 + i * 0.5) % 1;
          pulse.position.y = i === 0 ? 0.48 - t * 0.96 : -0.48 + t * 0.96;
        }
      }

      if (sksPulseRef.current) {
        const t = (elapsed * 0.45) % 1;
        sksPulseRef.current.position.y = -0.46 + t * 0.92;
      }
    }

    if (needsMoreFrames) {
      state.invalidate();
    }
  });

  const edgeColor = viewMode === 'solid' ? palette.edgeSolid : palette.edgeXray;
  const subtleEdge = palette.subtleEdge;

  const systemEdgeOpacity = (slug: SystemSlug): number => {
    if (activeSystem === null) return 0.78;
    return activeSystem === slug ? 1.0 : 0.1;
  };
  const systemEdgeWidth = (slug: SystemSlug): number => (activeSystem === slug ? 1.5 : 1);

  return (
    <group name="kontur-digital-twin">
      {/* Architectural CAD Ground Stage */}
      <Grid
        position={[0, -2.04, 0]}
        args={[42, 42]}
        cellSize={1}
        cellThickness={0.85}
        cellColor={palette.gridCell}
        sectionSize={4}
        sectionThickness={1.45}
        sectionColor={palette.gridSection}
        fadeDistance={36}
        fadeStrength={1.5}
        fadeFrom={0}
        infiniteGrid
      />
      <ContactShadows
        position={[0, -2.02, 0]}
        opacity={theme === 'light' ? 0.36 : 0.52}
        scale={20}
        blur={2.4}
        far={13}
        resolution={256}
        frames={1}
        color="#0F172A"
      />

      {/* Architectural plinth perimeter datum at grade */}
      <mesh position={[0, -2.01, 0]} receiveShadow material={materials.plinth}>
        <boxGeometry args={[9.6, 0.06, 8.0]} />
        <Edges threshold={15} color={subtleEdge} />
      </mesh>

      {/* External Underground 10kV Cable Entry Duct running into Basement Switchgear */}
      <group name="external-10kv-cable-duct" position={[-4.68, -1.52, -1.28]}>
        {/* Concrete protective underground duct channel */}
        <mesh receiveShadow material={materials.ductShell}>
          <boxGeometry args={[1.95, 0.34, 0.78]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        {/* Access inspection manhole cover at site boundary */}
        <mesh position={[-0.82, 0.2, 0]} material={materials.railMetal}>
          <boxGeometry args={[0.42, 0.06, 0.52]} />
        </mesh>
        {/* 3x 10kV HV incoming copper-amber phase cables entering basement */}
        {[-0.18, 0, 0.18].map((dz, idx) => (
          <mesh
            key={`hv-10kv-${idx}`}
            position={[0.16, 0.04, dz]}
            rotation={[0, 0, Math.PI / 2]}
            material={materials.systems.power.accent}
          >
            <cylinderGeometry args={[0.045, 0.045, 2.25, 10]} />
          </mesh>
        ))}
        {/* Amber warning marker strip along underground trench */}
        <mesh position={[-0.08, 0.18, 0]} material={materials.systems.power.accent}>
          <boxGeometry args={[1.45, 0.02, 0.12]} />
        </mesh>
      </group>

      {/* ===================================================================
          VERTICAL CONTINUOUS ENGINEERING RISERS (stretch cleanly when exploded)
          =================================================================== */}
      {/* Power: Vertical Copper-Amber Busbar Riser (-1 .. +4) */}
      <group ref={powerRiserRef} position={[-1.15, 2.35, -0.45]}>
        <mesh material={materials.systems.power.accent}>
          <boxGeometry args={[0.16, 1, 0.24]} />
        </mesh>
        <mesh position={[0.12, 0, 0]} material={materials.systems.power.body}>
          <boxGeometry args={[0.06, 1, 0.26]} />
        </mesh>
      </group>

      {/* Mechanics: Dual Ice-Cyan Insulated Chilled-Water Risers (-1 .. +5) */}
      <group ref={mechanicsRiserRef} position={[1.45, 2.8, -0.65]}>
        <mesh position={[-0.14, 0, 0]} material={materials.systems.mechanics.accent}>
          <cylinderGeometry args={[0.08, 0.08, 1, 14]} />
        </mesh>
        <mesh position={[0.14, 0, 0]} material={materials.systems.mechanics.body}>
          <cylinderGeometry args={[0.08, 0.08, 1, 14]} />
        </mesh>
        {/* Animated chilled-water supply & return flow pulses */}
        <mesh
          ref={(el) => {
            flowPulseRefs.current[0] = el;
          }}
          position={[-0.14, 0, 0]}
          material={materials.systems.mechanics.accent}
        >
          <cylinderGeometry args={[0.12, 0.12, 0.055, 14]} />
        </mesh>
        <mesh
          ref={(el) => {
            flowPulseRefs.current[1] = el;
          }}
          position={[0.14, 0, 0]}
          material={materials.systems.mechanics.accent}
        >
          <cylinderGeometry args={[0.115, 0.115, 0.05, 14]} />
        </mesh>
      </group>

      {/* Automation: Central Emerald Fieldbus Telemetry Backbone (-1 .. +5) */}
      <group ref={bmsBackboneRef} position={[0, 2.86, 0]}>
        <mesh material={materials.systems.automation.accent}>
          <cylinderGeometry args={[0.065, 0.065, 1, 12]} />
        </mesh>
        {[0, 1, 2].map((idx) => (
          <mesh
            key={`bms-pulse-${idx}`}
            ref={(el) => {
              bmsPulseRefs.current[idx] = el;
            }}
            position={[0, -0.3 + idx * 0.3, 0]}
            material={materials.systems.automation.accent}
          >
            <octahedronGeometry args={[0.125, 0]} />
          </mesh>
        ))}
      </group>

      {/* SKS: Vertical Lime-Green Optical Fiber Backbone Riser (+1 .. +4) */}
      <group ref={sksRiserRef} position={[2.68, 3.3, -1.62]}>
        <mesh material={materials.systems.sks.accent}>
          <cylinderGeometry args={[0.055, 0.055, 1, 12]} />
        </mesh>
        <mesh position={[0.09, 0, 0]} material={materials.systems.sks.body}>
          <boxGeometry args={[0.04, 1, 0.16]} />
        </mesh>
        <mesh ref={sksPulseRef} position={[0, 0, 0]} material={materials.systems.sks.accent}>
          <octahedronGeometry args={[0.105, 0]} />
        </mesh>
      </group>

      {/* Conditional Fire-Safety Crimson Vertical Loop (ONLY when enabled!) */}
      {fireSafetyEnabled && (
        <group ref={fireRiserRef} position={[0.55, 2.5, 0.55]}>
          <mesh material={materials.systems['fire-safety'].accent}>
            <cylinderGeometry args={[0.055, 0.055, 1, 12]} />
          </mesh>
        </group>
      )}

      {/* ===================================================================
          LEVEL -1: BASEMENT / ТЕХПОДПОЛЬЕ (Base Y = -1.8 .. 0.0)
          =================================================================== */}
      <group ref={basementRef} name="level-basement">
        {/* Basement foundation slab */}
        <mesh position={[0, -1.9, 0]} castShadow receiveShadow material={materials.slab}>
          <boxGeometry args={[8.0, 0.22, 6.4]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Basement retaining perimeter walls */}
        <mesh position={[0, -0.9, -2.98]} material={materials.facadeGlass}>
          <boxGeometry args={[7.6, 1.78, 0.08]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        <mesh position={[0, -0.9, 2.98]} material={materials.facadeGlass}>
          <boxGeometry args={[7.6, 1.78, 0.08]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        <mesh position={[-3.78, -0.9, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.08, 1.78, 6.0]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        <mesh position={[3.78, -0.9, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.08, 1.78, 6.0]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>

        {/* Basement structural columns (instanced) */}
        <InstancedGeometry
          geometry={sharedGeo.unitBox}
          material={materials.column}
          transforms={staticInstances.basementColumns}
          castShadow
        />

        {/* --- POWER (#F59E0B): Multi-bay ГРЩ, АВР Tie-Breaker, Dry-Type Transformer & Trays --- */}
        <group name="system-power-basement">
          {/* Multi-bay ГРЩ-0.4 кВ Switchgear Bank (5 framed bays with breaker handles & LEDs) */}
          {[-0.92, -0.46, 0, 0.46, 0.92].map((dz, idx) => (
            <group key={`grsh-bay-${idx}`} position={[-2.4, -1.12, 0.65 + dz]}>
              <mesh castShadow material={materials.systems.power.body}>
                <boxGeometry args={[0.84, 1.34, 0.42]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.power}
                  transparent
                  opacity={systemEdgeOpacity('power')}
                  lineWidth={systemEdgeWidth('power')}
                />
              </mesh>
              {/* Recessed framed switchgear door */}
              <mesh position={[0.425, 0, 0]} material={materials.systems.power.body}>
                <boxGeometry args={[0.02, 1.2, 0.34]} />
              </mesh>
              {/* Vertical breaker handle */}
              <mesh position={[0.45, -0.05, 0.1]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.04, 0.22, 0.04]} />
              </mesh>
              {/* Top LED status bar */}
              <mesh position={[0.445, 0.46, 0]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.03, 0.08, 0.28]} />
              </mesh>
              {/* Lower phase indicator strip */}
              <mesh position={[0.445, -0.34, 0]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.025, 0.045, 0.24]} />
              </mesh>
            </group>
          ))}
          {/* Top copper busbar bridges spanning all ГРЩ bays */}
          <mesh position={[-2.4, -0.36, 0.65]} material={materials.systems.power.accent}>
            <boxGeometry args={[0.48, 0.14, 2.38]} />
          </mesh>
          <mesh position={[-2.4, -0.25, 0.65]} material={materials.systems.power.body}>
            <boxGeometry args={[0.56, 0.05, 2.42]} />
          </mesh>

          {/* АВР Tie-Breaker Panel between Input 1 & Input 2 at [-1.1, -1.14, -0.82] */}
          <group position={[-1.1, -1.14, -0.82]}>
            {/* Input 1 bay */}
            <mesh position={[-0.44, 0, 0]} castShadow material={materials.systems.power.body}>
              <boxGeometry args={[0.4, 1.28, 0.72]} />
              <Edges threshold={15} color={SYSTEM_COLORS.power} />
            </mesh>
            {/* Central АВР Tie-Breaker bay */}
            <mesh position={[0, 0.02, 0]} castShadow material={materials.systems.power.body}>
              <boxGeometry args={[0.44, 1.32, 0.76]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.power}
                transparent
                opacity={systemEdgeOpacity('power')}
                lineWidth={systemEdgeWidth('power')}
              />
            </mesh>
            {/* Input 2 bay */}
            <mesh position={[0.44, 0, 0]} castShadow material={materials.systems.power.body}>
              <boxGeometry args={[0.4, 1.28, 0.72]} />
              <Edges threshold={15} color={SYSTEM_COLORS.power} />
            </mesh>
            {/* АВР status LED & tie-switch handle */}
            <mesh position={[0, 0.42, 0.39]} material={materials.systems.power.accent}>
              <boxGeometry args={[0.34, 0.12, 0.03]} />
            </mesh>
            <mesh position={[-0.44, 0.36, 0.37]} material={materials.systems.power.accent}>
              <boxGeometry args={[0.24, 0.07, 0.03]} />
            </mesh>
            <mesh position={[0.44, 0.36, 0.37]} material={materials.systems.power.accent}>
              <boxGeometry args={[0.24, 0.07, 0.03]} />
            </mesh>
            {/* Dual top Input 1 / Input 2 feeder risers + tie bridge */}
            <mesh position={[-0.44, 0.76, 0]} material={materials.systems.power.accent}>
              <cylinderGeometry args={[0.065, 0.065, 0.3, 12]} />
            </mesh>
            <mesh position={[0.44, 0.76, 0]} material={materials.systems.power.accent}>
              <cylinderGeometry args={[0.065, 0.065, 0.3, 12]} />
            </mesh>
            <mesh position={[0, 0.74, 0]} material={materials.systems.power.accent}>
              <boxGeometry args={[0.96, 0.08, 0.18]} />
            </mesh>
          </group>

          {/* Dry-Type Power Transformer (10/0.4 kV) with 3 Coils & Instanced Cooling Radiator Fins */}
          <group position={[-2.68, -1.24, -1.32]}>
            {/* Steel skid base */}
            <mesh position={[0, -0.5, 0]} material={materials.systems.power.body}>
              <boxGeometry args={[1.42, 0.12, 0.88]} />
            </mesh>
            {/* 3 cylindrical HV/LV resin-cast coils */}
            {[-0.44, 0, 0.44].map((cx, idx) => (
              <group key={`tx-coil-${idx}`} position={[cx, 0.04, 0]}>
                <mesh castShadow material={materials.systems.power.body}>
                  <cylinderGeometry args={[0.17, 0.17, 0.82, 16]} />
                </mesh>
                {/* Copper winding accent collar */}
                <mesh position={[0, 0.24, 0]} material={materials.systems.power.accent}>
                  <cylinderGeometry args={[0.185, 0.185, 0.1, 16]} />
                </mesh>
                {/* Top porcelain/amber HV insulator bushing */}
                <mesh position={[0, 0.56, 0]} material={materials.systems.power.accent}>
                  <cylinderGeometry args={[0.045, 0.06, 0.24, 12]} />
                </mesh>
              </group>
            ))}
            {/* Instanced vertical cooling radiator fins */}
            <InstancedGeometry
              geometry={sharedGeo.unitBox}
              material={materials.systems.power.accent}
              transforms={staticInstances.transformerFins}
            />
            {/* Top core clamping yoke */}
            <mesh position={[0, 0.46, 0]} material={materials.systems.power.body}>
              <boxGeometry args={[1.38, 0.1, 0.34]} />
              <Edges threshold={15} color={SYSTEM_COLORS.power} />
            </mesh>
          </group>

          {/* Horizontal cable trays & copper busway bridges linking Transformer -> АВР -> ГРЩ -> Riser */}
          <mesh position={[-1.92, -0.52, -1.08]} rotation={[0, -0.32, 0]} material={materials.systems.power.accent}>
            <boxGeometry args={[1.55, 0.08, 0.28]} />
          </mesh>
          <mesh position={[-1.78, -0.36, -0.1]} rotation={[0, 0.68, 0]} material={materials.systems.power.accent}>
            <boxGeometry args={[0.18, 0.12, 1.85]} />
          </mesh>
        </group>

        {/* --- MECHANICS (#22D3EE): Plate Heat Exchangers + Tie-Bolts, Flanged Headers, Twin Vertical Pumps, Expansion Tank & КНС --- */}
        <group name="system-mechanics-basement">
          {/* ИТП Plate Heat Exchangers with Tie-Bolts & Flanged Headers at [1.98, -1.18, 0.72] */}
          <group position={[1.98, -1.18, 0.72]}>
            {[-0.36, 0.36].map((hx, idx) => (
              <group key={`phe-${idx}`} position={[hx, 0, 0]}>
                <mesh castShadow material={materials.systems.mechanics.body}>
                  <boxGeometry args={[0.42, 1.12, 0.86]} />
                  <Edges
                    threshold={15}
                    color={SYSTEM_COLORS.mechanics}
                    transparent
                    opacity={systemEdgeOpacity('mechanics')}
                    lineWidth={systemEdgeWidth('mechanics')}
                  />
                </mesh>
                {/* Ribbed heat-exchanger plate accents */}
                {[-0.22, 0, 0.22].map((pz, pIdx) => (
                  <mesh key={`plate-${pIdx}`} position={[0, 0, pz]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.44, 0.96, 0.035]} />
                  </mesh>
                ))}
                {/* Horizontal tie-bolts across top & bottom corners */}
                {[-0.18, 0.18].map((bx) =>
                  [-0.44, 0.44].map((by) => (
                    <mesh
                      key={`bolt-${bx}-${by}`}
                      position={[bx, by, 0]}
                      rotation={[Math.PI / 2, 0, 0]}
                      material={materials.railMetal}
                    >
                      <cylinderGeometry args={[0.022, 0.022, 1.02, 8]} />
                    </mesh>
                  )),
                )}
              </group>
            ))}

            {/* Flanged supply/return collector manifold headers (гребёнки) */}
            {[
              { y: 0.7, z: -0.2 },
              { y: 0.46, z: 0.22 },
            ].map((hdr, hIdx) => (
              <group key={`header-${hIdx}`} position={[0, hdr.y, hdr.z]}>
                <mesh rotation={[0, 0, Math.PI / 2]} material={materials.systems.mechanics.accent}>
                  <cylinderGeometry args={[0.08, 0.08, 1.75, 14]} />
                </mesh>
                {/* Bolted manifold flanges */}
                {[-0.72, -0.36, 0, 0.36, 0.72].map((fx, fIdx) => (
                  <mesh
                    key={`flange-${fIdx}`}
                    position={[fx, 0, 0]}
                    rotation={[0, 0, Math.PI / 2]}
                    material={materials.systems.mechanics.body}
                  >
                    <cylinderGeometry args={[0.135, 0.135, 0.045, 14]} />
                  </mesh>
                ))}
              </group>
            ))}

            {/* Twin vertical circulation pumps (vertical motor + lower volute casing) */}
            {[-0.28, 0.28].map((px, pIdx) => (
              <group key={`v-pump-${pIdx}`} position={[px, -0.2, 0.68]}>
                {/* Lower volute casing */}
                <mesh position={[0, -0.28, 0]} material={materials.systems.mechanics.body}>
                  <cylinderGeometry args={[0.2, 0.22, 0.24, 16]} />
                </mesh>
                {/* Vertical electric motor housing */}
                <mesh position={[0, 0.1, 0]} castShadow material={materials.systems.mechanics.accent}>
                  <cylinderGeometry args={[0.145, 0.145, 0.48, 16]} />
                </mesh>
                {/* Top cooling fan cowl */}
                <mesh position={[0, 0.38, 0]} material={materials.systems.mechanics.body}>
                  <cylinderGeometry args={[0.155, 0.14, 0.1, 14]} />
                </mesh>
              </group>
            ))}

            {/* Membrane expansion tank (pressurized vessel with domed cap & tripod legs) */}
            <group position={[1.02, -0.08, -0.15]}>
              <mesh castShadow material={materials.systems.mechanics.body}>
                <cylinderGeometry args={[0.27, 0.27, 0.92, 18]} />
              </mesh>
              <mesh position={[0, 0.46, 0]} material={materials.systems.mechanics.accent}>
                <sphereGeometry args={[0.27, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
              <mesh position={[0, 0.02, 0]} material={materials.systems.mechanics.accent}>
                <torusGeometry args={[0.275, 0.02, 8, 20]} />
              </mesh>
              {[-0.16, 0.16].map((lx, lIdx) => (
                <mesh key={`leg-${lIdx}`} position={[lx, -0.54, 0]} material={materials.railMetal}>
                  <cylinderGeometry args={[0.028, 0.028, 0.22, 8]} />
                </mesh>
              ))}
            </group>
          </group>

          {/* КНС Drainage Sump Station at [2.32, -1.42, -1.28] */}
          <group position={[2.32, -1.42, -1.28]}>
            <mesh material={materials.systems.mechanics.body}>
              <boxGeometry args={[1.18, 0.56, 0.96]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
            </mesh>
            {/* Twin submersible drainage pump columns + check-valve flanges */}
            {[-0.26, 0.26].map((px, idx) => (
              <group key={`kns-pump-${idx}`} position={[px, 0.34, 0]}>
                <mesh material={materials.systems.mechanics.accent}>
                  <cylinderGeometry args={[0.13, 0.16, 0.54, 14]} />
                </mesh>
                <mesh position={[0, 0.32, 0]} material={materials.systems.mechanics.body}>
                  <cylinderGeometry args={[0.1, 0.1, 0.1, 12]} />
                </mesh>
              </group>
            ))}
            {/* Connecting discharge header pipe toward vertical riser */}
            <mesh position={[-0.48, 0.64, 0.34]} rotation={[0, 0.58, Math.PI / 2]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.055, 0.055, 1.32, 12]} />
            </mesh>
          </group>
        </group>

        {/* --- AUTOMATION (#10B981): Basement Fieldbus Branches to ГРЩ & ИТП --- */}
        <group name="system-automation-basement">
          <mesh position={[-1.1, -0.42, 0.2]} rotation={[0, -0.18, 0]} material={materials.systems.automation.accent}>
            <boxGeometry args={[2.2, 0.045, 0.045]} />
          </mesh>
          <mesh position={[1.05, -0.42, 0.35]} rotation={[0, 0.24, 0]} material={materials.systems.automation.accent}>
            <boxGeometry args={[2.1, 0.045, 0.045]} />
          </mesh>
        </group>

        {/* Conditional Fire-Safety Basement Ceiling Detectors */}
        {fireSafetyEnabled && (
          <group name="system-fire-basement">
            {[-2.0, 0, 2.0].map((x, idx) => (
              <mesh key={`fps-b-${idx}`} position={[x, -0.14, 0]} material={materials.systems['fire-safety'].accent}>
                <cylinderGeometry args={[0.11, 0.13, 0.08, 12]} />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* ===================================================================
          LEVEL +1: LOBBY / ВХОДНАЯ ГРУППА (Base Y = 0.0 .. 2.0)
          =================================================================== */}
      <group ref={lobbyRef} name="level-lobby">
        {/* Lobby floor slab */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow material={materials.slab}>
          <boxGeometry args={[7.8, 0.2, 6.2]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Cantilevered Glass-and-Steel Entrance Canopy with Tension Rods over +Z facade */}
        <group name="entrance-canopy" position={[0, 1.82, 3.55]}>
          {/* Steel perimeter fascia frame */}
          <mesh position={[0, 0, 0.56]} castShadow material={materials.railMetal}>
            <boxGeometry args={[4.48, 0.11, 0.09]} />
            <Edges threshold={15} color={edgeColor} />
          </mesh>
          <mesh position={[-2.2, 0, 0]} castShadow material={materials.railMetal}>
            <boxGeometry args={[0.09, 0.11, 1.18]} />
          </mesh>
          <mesh position={[2.2, 0, 0]} castShadow material={materials.railMetal}>
            <boxGeometry args={[0.09, 0.11, 1.18]} />
          </mesh>
          {/* Steel transverse ribs */}
          {[-1.1, 0, 1.1].map((rx, idx) => (
            <mesh key={`canopy-rib-${idx}`} position={[rx, -0.02, 0]} material={materials.railMetal}>
              <boxGeometry args={[0.055, 0.07, 1.14]} />
            </mesh>
          ))}
          {/* Translucent glass canopy roof glazing */}
          <mesh position={[0, 0.03, 0]} material={materials.canopyGlass}>
            <boxGeometry args={[4.34, 0.04, 1.1]} />
            <Edges threshold={15} color={edgeColor} />
          </mesh>
          {/* 4 angled diagonal steel tension rods anchored back to facade spandrel */}
          {[-1.65, -0.55, 0.55, 1.65].map((tx, idx) => (
            <mesh
              key={`tension-rod-${idx}`}
              position={[tx, 0.38, -0.02]}
              rotation={[0.92, 0, 0]}
              material={materials.railMetal}
            >
              <cylinderGeometry args={[0.02, 0.02, 1.18, 8]} />
            </mesh>
          ))}
        </group>

        {/* Lobby double-height perimeter columns (instanced) */}
        <InstancedGeometry
          geometry={sharedGeo.unitBox}
          material={materials.column}
          transforms={staticInstances.lobbyColumns}
          castShadow
        />

        {/* Lobby curtain wall glass */}
        <mesh position={[0, 1.0, -2.96]} material={materials.facadeGlass}>
          <boxGeometry args={[7.5, 1.82, 0.06]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        <mesh position={[-3.76, 1.0, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.06, 1.82, 5.9]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        <mesh position={[3.76, 1.0, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.06, 1.82, 5.9]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        {/* Front glass wings leaving main entrance portal crisp */}
        <mesh position={[-2.65, 1.0, 2.96]} material={materials.facadeGlass}>
          <boxGeometry args={[2.2, 1.82, 0.06]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>
        <mesh position={[2.65, 1.0, 2.96]} material={materials.facadeGlass}>
          <boxGeometry args={[2.2, 1.82, 0.06]} />
          <Edges threshold={15} color={subtleEdge} />
        </mesh>

        {/* Lobby Curtain-Wall Mullions & Transoms (instanced) */}
        <InstancedGeometry
          geometry={sharedGeo.unitBox}
          material={materials.mullion}
          transforms={staticInstances.lobbyMullions}
        />

        {/* Glass Elevator / Stairway Core Shaft with Internal Landings */}
        <group name="core-shaft-lobby" position={[0, 1.0, 0]}>
          <mesh material={materials.coreShaft}>
            <boxGeometry args={[1.68, 1.86, 1.48]} />
            <Edges threshold={15} color={subtleEdge} />
          </mesh>
          {/* Internal mid-landing & angled stair flight visible inside glass core */}
          <mesh position={[0.45, -0.08, -0.25]} material={materials.slab}>
            <boxGeometry args={[0.62, 0.06, 0.72]} />
          </mesh>
          <mesh position={[0.45, -0.45, 0.2]} rotation={[0.62, 0, 0]} material={materials.railMetal}>
            <boxGeometry args={[0.48, 0.05, 0.86]} />
          </mesh>
          {/* Glass elevator car silhouette */}
          <mesh position={[-0.44, -0.22, 0]} material={materials.canopyGlass}>
            <boxGeometry args={[0.62, 1.12, 0.72]} />
            <Edges threshold={15} color={edgeColor} />
          </mesh>
        </group>

        {/* --- SKUD (#F97316): 4 Speed-Gate Turnstile Lanes, Glass Wings, RFID Pedestals & Door Lock Indicators --- */}
        <group name="system-skud-lobby">
          {/* 5 sleek speed-gate housings forming 4 access lanes */}
          {[-1.5, -0.75, 0.0, 0.75, 1.5].map((tx, idx) => (
            <group key={`turnstile-${idx}`} position={[tx, 0.56, 2.38]}>
              <mesh castShadow material={materials.systems.skud.body}>
                <boxGeometry args={[0.15, 0.92, 0.98]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.skud}
                  transparent
                  opacity={systemEdgeOpacity('skud')}
                  lineWidth={systemEdgeWidth('skud')}
                />
              </mesh>
              {/* Top glowing LED entry & RFID reader strip */}
              <mesh position={[0, 0.48, 0.14]} material={materials.systems.skud.accent}>
                <boxGeometry args={[0.16, 0.045, 0.58]} />
              </mesh>
              {/* Front lane status arrow bar */}
              <mesh position={[0, 0.24, 0.5]} material={materials.systems.skud.accent}>
                <boxGeometry args={[0.09, 0.14, 0.025]} />
              </mesh>
            </group>
          ))}

          {/* 4 pairs of translucent glass speed-gate barrier wings */}
          {[-1.125, -0.375, 0.375, 1.125].map((wx, idx) => (
            <group key={`wing-lane-${idx}`} position={[wx, 0.62, 2.38]}>
              <mesh position={[-0.14, 0, 0]} material={materials.systems.skud.volume}>
                <boxGeometry args={[0.24, 0.68, 0.035]} />
              </mesh>
              <mesh position={[0.14, 0, 0]} material={materials.systems.skud.volume}>
                <boxGeometry args={[0.24, 0.68, 0.035]} />
              </mesh>
            </group>
          ))}

          {/* Glowing entry threshold strips */}
          <mesh position={[0, 0.11, 2.86]} material={materials.systems.skud.accent}>
            <boxGeometry args={[3.5, 0.03, 0.09]} />
          </mesh>
          <mesh position={[0, 0.11, 1.72]} material={materials.systems.skud.accent}>
            <boxGeometry args={[3.5, 0.03, 0.07]} />
          </mesh>

          {/* RFID Card Reader Pedestals flanking entrance */}
          {[
            { pos: [1.98, 0.66, 2.08] as const },
            { pos: [-1.98, 0.66, 2.08] as const },
          ].map((ped, idx) => (
            <group key={`rfid-ped-${idx}`} position={[ped.pos[0], ped.pos[1], ped.pos[2]]}>
              <mesh castShadow material={materials.systems.skud.body}>
                <boxGeometry args={[0.26, 1.08, 0.26]} />
                <Edges threshold={15} color={SYSTEM_COLORS.skud} />
              </mesh>
              <mesh position={[0, 0.3, 0.14]} rotation={[-0.25, 0, 0]} material={materials.systems.skud.accent}>
                <boxGeometry args={[0.17, 0.22, 0.03]} />
              </mesh>
            </group>
          ))}

          {/* Perimeter Door Lock Indicators (main entrance portal header + side emergency exits) */}
          <mesh position={[0, 1.74, 2.94]} material={materials.systems.skud.accent}>
            <boxGeometry args={[2.9, 0.06, 0.08]} />
          </mesh>
          <mesh position={[-3.72, 1.56, 1.4]} material={materials.systems.skud.accent}>
            <boxGeometry args={[0.08, 0.08, 0.65]} />
          </mesh>
          <mesh position={[3.72, 1.56, 1.4]} material={materials.systems.skud.accent}>
            <boxGeometry args={[0.08, 0.08, 0.65]} />
          </mesh>
        </group>

        {/* --- CCTV (#3B82F6): Wall-Bracket Bullet Cameras + Lobby Dome Cameras + Volumetric Cobalt FOV Cones --- */}
        <group name="system-cctv-lobby">
          {/* 4 Facade-Corner Wall-Bracket Bullet Cameras */}
          {[
            { pos: [-2.4, 1.72, 2.58] as const, rot: [0.38, 0.42, 0] as const },
            { pos: [2.4, 1.72, 2.58] as const, rot: [0.38, -0.42, 0] as const },
            { pos: [-3.35, 1.74, -2.52] as const, rot: [-0.36, -0.45, 0] as const },
            { pos: [3.35, 1.74, -2.52] as const, rot: [-0.36, 0.45, 0] as const },
          ].map((cam, idx) => (
            <group key={`cctv-bullet-${idx}`} position={[cam.pos[0], cam.pos[1], cam.pos[2]]}>
              {/* Articulated wall mounting bracket */}
              <mesh position={[0, 0.08, -0.14]} material={materials.railMetal}>
                <boxGeometry args={[0.06, 0.06, 0.24]} />
              </mesh>
              {/* Bullet camera cylindrical housing + sunshield */}
              <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.systems.cctv.body}>
                <cylinderGeometry args={[0.085, 0.095, 0.32, 12]} />
              </mesh>
              <mesh position={[0, 0.09, 0.02]} material={materials.systems.cctv.body}>
                <boxGeometry args={[0.16, 0.025, 0.34]} />
              </mesh>
              {/* Cobalt LED status lens ring */}
              <mesh position={[0, -0.01, 0.16]} material={materials.systems.cctv.accent}>
                <sphereGeometry args={[0.068, 12, 12]} />
              </mesh>
              {/* Sleek Translucent Cobalt 3D FOV Pyramid Frustum */}
              <group rotation={[cam.rot[0], cam.rot[1], cam.rot[2]]}>
                <mesh
                  position={[0, -0.94, 0.56]}
                  rotation={[-Math.PI * 0.18, Math.PI / 4, 0]}
                  material={materials.systems.cctv.volume}
                >
                  <coneGeometry args={[1.15, 2.2, 4, 1, true]} />
                  <Edges
                    threshold={12}
                    color="#60A5FA"
                    transparent
                    opacity={systemEdgeOpacity('cctv')}
                    lineWidth={systemEdgeWidth('cctv')}
                  />
                </mesh>
              </group>
            </group>
          ))}

          {/* 2 Lobby Ceiling Dome Cameras with Downward FOV Frustums */}
          {[-1.1, 1.1].map((dx, idx) => (
            <group key={`cctv-dome-${idx}`} position={[dx, 1.82, 1.25]}>
              <mesh material={materials.systems.cctv.body}>
                <cylinderGeometry args={[0.13, 0.13, 0.05, 14]} />
              </mesh>
              <mesh position={[0, -0.05, 0]} material={materials.systems.cctv.accent}>
                <sphereGeometry args={[0.095, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
              </mesh>
              <mesh position={[0, -0.78, 0.2]} rotation={[0.2, Math.PI / 4, 0]} material={materials.systems.cctv.volume}>
                <coneGeometry args={[0.82, 1.48, 4, 1, true]} />
                <Edges
                  threshold={12}
                  color="#60A5FA"
                  transparent
                  opacity={systemEdgeOpacity('cctv') * 0.85}
                  lineWidth={1}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* --- AUTOMATION (#10B981): Lobby Controller Node --- */}
        <mesh position={[0, 1.45, 0.8]} material={materials.systems.automation.accent}>
          <boxGeometry args={[0.24, 0.34, 0.08]} />
        </mesh>

        {/* Conditional Fire-Safety ППКП Console at Lobby Security Post */}
        {fireSafetyEnabled && (
          <group name="system-fire-lobby">
            <mesh position={[0.4, 1.05, 1.65]} castShadow material={materials.systems['fire-safety'].body}>
              <boxGeometry args={[0.56, 0.72, 0.24]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS['fire-safety']}
                transparent
                opacity={systemEdgeOpacity('fire-safety')}
                lineWidth={systemEdgeWidth('fire-safety')}
              />
            </mesh>
            <mesh position={[0.4, 1.18, 1.78]} material={materials.systems['fire-safety'].accent}>
              <boxGeometry args={[0.42, 0.22, 0.03]} />
            </mesh>
          </group>
        )}
      </group>

      {/* ===================================================================
          LEVELS +2, +3, +4: TYPICAL FLOORS + SERVER/CROSS-CONNECT + BMS
          =================================================================== */}
      {UPPER_FLOORS.map((floor, floorIndex) => {
        const refMap = [floor2Ref, floor3Ref, floor4Ref];
        const colMap = [
          staticInstances.upperColumns2,
          staticInstances.upperColumns3,
          staticInstances.upperColumns4,
        ];
        const mullionMap = [
          staticInstances.floor2Mullions,
          staticInstances.floor3Mullions,
          staticInstances.floor4Mullions,
        ];
        const groupRef = refMap[floorIndex];
        const y = floor.baseY;

        return (
          <group key={floor.key} ref={groupRef} name={`level-${floor.key}`}>
            {/* Architectural floor slab */}
            <mesh position={[0, y, 0]} castShadow receiveShadow material={materials.slab}>
              <boxGeometry args={[7.6, 0.16, 6.0]} />
              <Edges threshold={15} color={edgeColor} />
            </mesh>

            {/* Exterior architectural spandrel band */}
            <mesh position={[0, y + 0.14, 2.98]} material={materials.spandrel}>
              <boxGeometry args={[7.64, 0.22, 0.08]} />
            </mesh>
            <mesh position={[0, y + 0.14, -2.98]} material={materials.spandrel}>
              <boxGeometry args={[7.64, 0.22, 0.08]} />
            </mesh>
            <mesh position={[-3.8, y + 0.14, 0]} material={materials.spandrel}>
              <boxGeometry args={[0.08, 0.22, 6.04]} />
            </mesh>
            <mesh position={[3.8, y + 0.14, 0]} material={materials.spandrel}>
              <boxGeometry args={[0.08, 0.22, 6.04]} />
            </mesh>

            {/* Perimeter structural columns (instanced) */}
            <InstancedGeometry
              geometry={sharedGeo.unitBox}
              material={materials.column}
              transforms={colMap[floorIndex]}
              castShadow
            />

            {/* Facade curtain-wall glazing */}
            <mesh position={[0, y + 0.85, 2.97]} material={materials.facadeGlass}>
              <boxGeometry args={[7.5, 1.38, 0.05]} />
              <Edges threshold={15} color={subtleEdge} />
            </mesh>
            <mesh position={[0, y + 0.85, -2.97]} material={materials.facadeGlass}>
              <boxGeometry args={[7.5, 1.38, 0.05]} />
              <Edges threshold={15} color={subtleEdge} />
            </mesh>
            <mesh position={[-3.77, y + 0.85, 0]} material={materials.facadeGlass}>
              <boxGeometry args={[0.05, 1.38, 5.9]} />
              <Edges threshold={15} color={subtleEdge} />
            </mesh>
            <mesh position={[3.77, y + 0.85, 0]} material={materials.facadeGlass}>
              <boxGeometry args={[0.05, 1.38, 5.9]} />
              <Edges threshold={15} color={subtleEdge} />
            </mesh>

            {/* Full 4-facade vertical mullions & horizontal transoms (instanced) */}
            <InstancedGeometry
              geometry={sharedGeo.unitBox}
              material={materials.mullion}
              transforms={mullionMap[floorIndex]}
            />

            {/* Central Glass Elevator / Stairway Core Shaft with Internal Landings */}
            <group position={[0, y + 0.8, 0]}>
              <mesh material={materials.coreShaft}>
                <boxGeometry args={[1.68, 1.48, 1.48]} />
                <Edges threshold={15} color={subtleEdge} />
              </mesh>
              {/* Internal stair landing + diagonal stair flight */}
              <mesh position={[0.45, -0.05, -0.26]} material={materials.slab}>
                <boxGeometry args={[0.62, 0.05, 0.68]} />
              </mesh>
              <mesh position={[0.45, -0.38, 0.18]} rotation={[0.58, 0, 0]} material={materials.railMetal}>
                <boxGeometry args={[0.46, 0.045, 0.78]} />
              </mesh>
            </group>

            {/* --- POWER (#F59E0B): Floor Distribution Panels ЩО/ЩС Tapped Off Vertical Busbar --- */}
            <group name={`system-power-${floor.key}`}>
              {/* Tap-off feeder box connecting vertical busbar to panel */}
              <mesh position={[-1.28, y + 0.74, -0.45]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.24, 0.24, 0.22]} />
              </mesh>
              {/* Floor panel ЩО/ЩС */}
              <mesh position={[-1.52, y + 0.68, -0.45]} castShadow material={materials.systems.power.body}>
                <boxGeometry args={[0.38, 0.86, 0.58]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.power}
                  transparent
                  opacity={systemEdgeOpacity('power')}
                  lineWidth={systemEdgeWidth('power')}
                />
              </mesh>
              <mesh position={[-1.72, y + 0.76, -0.45]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.03, 0.44, 0.34]} />
              </mesh>
              {/* Overhead lighting/power tray branch */}
              <mesh position={[-2.5, y + 1.36, 0.45]} material={materials.systems.power.accent}>
                <boxGeometry args={[1.85, 0.05, 0.16]} />
              </mesh>
            </group>

            {/* --- SKS (#84CC16): 19" 42U Telecom Racks (+2 & +3), Patch-Panels, Active LEDs & Horizontal Cable Trays --- */}
            <group name={`system-sks-${floor.key}`}>
              {floor.floorNum === 2 || floor.floorNum === 3 ? (
                <group position={[2.2, y + 0.68, -1.6]}>
                  {/* Twin 19" 42U Telecom / Cross-Connect Racks */}
                  {[-0.34, 0.34].map((rx, rIdx) => (
                    <group key={`sks-rack-${rIdx}`} position={[rx, 0, 0]}>
                      <mesh castShadow material={materials.systems.sks.body}>
                        <boxGeometry args={[0.56, 1.18, 0.56]} />
                        <Edges
                          threshold={15}
                          color={SYSTEM_COLORS.sks}
                          transparent
                          opacity={systemEdgeOpacity('sks')}
                          lineWidth={systemEdgeWidth('sks')}
                        />
                      </mesh>
                      {/* Top optical ODF splice tray module */}
                      <mesh position={[0, 0.48, 0.29]} material={materials.systems.sks.accent}>
                        <boxGeometry args={[0.46, 0.08, 0.03]} />
                      </mesh>
                      {/* Active link LED status column */}
                      <mesh position={[0.21, 0.05, 0.295]} material={materials.systems.sks.accent}>
                        <boxGeometry args={[0.03, 0.72, 0.02]} />
                      </mesh>
                    </group>
                  ))}
                  {/* Instanced horizontal 1U/2U patch-panel unit stripes */}
                  <InstancedGeometry
                    geometry={sharedGeo.unitBox}
                    material={materials.systems.sks.accent}
                    transforms={staticInstances.rackUnitStripes}
                  />
                  {/* Overhead ladder bridge connecting racks to vertical optical backbone riser */}
                  <mesh position={[0.38, 0.64, 0]} material={materials.systems.sks.accent}>
                    <boxGeometry args={[0.56, 0.045, 0.22]} />
                  </mesh>
                </group>
              ) : (
                /* Compact floor cross-connect wall cabinet on +4 */
                <group position={[2.32, y + 0.74, -1.6]}>
                  <mesh castShadow material={materials.systems.sks.body}>
                    <boxGeometry args={[0.52, 0.72, 0.42]} />
                    <Edges
                      threshold={15}
                      color={SYSTEM_COLORS.sks}
                      transparent
                      opacity={systemEdgeOpacity('sks')}
                      lineWidth={systemEdgeWidth('sks')}
                    />
                  </mesh>
                  <mesh position={[0, 0.14, 0.22]} material={materials.systems.sks.accent}>
                    <boxGeometry args={[0.38, 0.07, 0.025]} />
                  </mesh>
                  <mesh position={[0, -0.06, 0.22]} material={materials.systems.sks.accent}>
                    <boxGeometry args={[0.38, 0.07, 0.025]} />
                  </mesh>
                </group>
              )}

              {/* Horizontal structured Cat 6A cable trays distributing across the floor */}
              <mesh position={[1.1, y + 1.28, -1.62]} material={materials.systems.sks.accent}>
                <boxGeometry args={[3.1, 0.04, 0.16]} />
              </mesh>
              <mesh position={[2.68, y + 1.28, 0.2]} material={materials.systems.sks.accent}>
                <boxGeometry args={[0.16, 0.04, 3.65]} />
              </mesh>
            </group>

            {/* --- MECHANICS (#22D3EE): Overhead HVAC Ducts + Diffuser Branches, Split AC Units & Precision AC on +2 --- */}
            <group name={`system-mechanics-${floor.key}`}>
              {/* Main supply & return rectangular ceiling plenum ducts */}
              <mesh position={[1.65, y + 1.36, 0.78]} material={materials.systems.mechanics.body}>
                <boxGeometry args={[3.4, 0.18, 0.34]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.mechanics}
                  transparent
                  opacity={systemEdgeOpacity('mechanics')}
                  lineWidth={systemEdgeWidth('mechanics')}
                />
              </mesh>
              <mesh position={[1.65, y + 1.36, -0.82]} material={materials.systems.mechanics.body}>
                <boxGeometry args={[3.4, 0.18, 0.3]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.mechanics}
                  transparent
                  opacity={systemEdgeOpacity('mechanics')}
                  lineWidth={systemEdgeWidth('mechanics')}
                />
              </mesh>

              {/* Diffuser branch takeoffs & ceiling diffuser grilles */}
              {[-0.2, 1.25, 2.65].map((dx, dIdx) => (
                <group key={`${floor.key}-diff-${dIdx}`} position={[dx, y + 1.34, 1.55]}>
                  <mesh material={materials.systems.mechanics.body}>
                    <boxGeometry args={[0.16, 0.12, 1.25]} />
                  </mesh>
                  <mesh position={[0, -0.07, 0.56]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.36, 0.035, 0.36]} />
                  </mesh>
                </group>
              ))}

              {/* Wall-mounted Split AC Indoor Units along front & west perimeter */}
              {[
                { pos: [-2.2, y + 1.22, 2.68] as const, rotY: 0 },
                { pos: [2.2, y + 1.22, 2.68] as const, rotY: 0 },
                { pos: [-3.46, y + 1.22, 0.9] as const, rotY: Math.PI / 2 },
              ].map((ac, aIdx) => (
                <group
                  key={`${floor.key}-split-${aIdx}`}
                  position={[ac.pos[0], ac.pos[1], ac.pos[2]]}
                  rotation={[0, ac.rotY, 0]}
                >
                  <mesh material={materials.systems.mechanics.body}>
                    <boxGeometry args={[0.88, 0.22, 0.24]} />
                    <Edges threshold={15} color={SYSTEM_COLORS.mechanics} />
                  </mesh>
                  {/* Cyan air-vane louver accent strip */}
                  <mesh position={[0, -0.06, -0.125]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.76, 0.05, 0.025]} />
                  </mesh>
                </group>
              ))}

              {/* Dedicated Precision AC Unit (Прецизионный кондиционер) in Server Zone on +2 */}
              {floor.floorNum === 2 && (
                <group name="precision-ac-server-zone" position={[-2.1, y + 0.66, -1.4]}>
                  {/* Main precision climate cabinet */}
                  <mesh castShadow material={materials.systems.mechanics.body}>
                    <boxGeometry args={[0.92, 1.16, 0.62]} />
                    <Edges
                      threshold={15}
                      color={SYSTEM_COLORS.mechanics}
                      transparent
                      opacity={systemEdgeOpacity('mechanics')}
                      lineWidth={systemEdgeWidth('mechanics')}
                    />
                  </mesh>
                  {/* Top supply plenum box */}
                  <mesh position={[0, 0.68, 0]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.86, 0.2, 0.56]} />
                  </mesh>
                  {/* Front angled louver grille slats (instanced) */}
                  <InstancedGeometry
                    geometry={sharedGeo.unitBox}
                    material={materials.systems.mechanics.accent}
                    transforms={staticInstances.precisionAcLouvers}
                  />
                  {/* Digital temperature/humidity HMI panel */}
                  <mesh position={[0.24, 0.42, 0.32]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.24, 0.14, 0.03]} />
                  </mesh>
                  {/* Chilled-water & humidifier supply pipes */}
                  <mesh position={[-0.52, 0.12, -0.16]} material={materials.systems.mechanics.accent}>
                    <cylinderGeometry args={[0.035, 0.035, 1.1, 10]} />
                  </mesh>
                  <mesh position={[-0.52, 0.12, 0.12]} material={materials.systems.mechanics.body}>
                    <cylinderGeometry args={[0.035, 0.035, 1.1, 10]} />
                  </mesh>
                </group>
              )}
            </group>

            {/* --- AUTOMATION (#10B981): Central ША/BMS Cabinet, SCADA Console (+3) & Fieldbus --- */}
            <group name={`system-automation-${floor.key}`}>
              {/* Central BMS / ША PLC cabinet */}
              <mesh position={[0, y + 0.64, 0]} castShadow material={materials.systems.automation.body}>
                <boxGeometry args={[0.78, 1.08, 0.68]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.automation}
                  transparent
                  opacity={systemEdgeOpacity('automation')}
                  lineWidth={systemEdgeWidth('automation')}
                />
              </mesh>
              {/* Glowing emerald PLC rack blades */}
              {[0.86, 0.64, 0.42].map((by, bIdx) => (
                <mesh key={`plc-blade-${bIdx}`} position={[0, y + by, 0.35]} material={materials.systems.automation.accent}>
                  <boxGeometry args={[0.56, 0.075, 0.03]} />
                </mesh>
              ))}

              {/* SCADA Operator Workstation Console on +3 */}
              {floor.floorNum === 3 && (
                <group name="scada-workstation" position={[-0.85, y + 0.08, 1.38]}>
                  {/* Ergonomic dispatch desk */}
                  <mesh position={[0, 0.46, 0]} castShadow material={materials.systems.automation.body}>
                    <boxGeometry args={[1.28, 0.08, 0.56]} />
                    <Edges threshold={15} color={SYSTEM_COLORS.automation} />
                  </mesh>
                  <mesh position={[-0.56, 0.22, 0]} material={materials.systems.automation.body}>
                    <boxGeometry args={[0.08, 0.44, 0.48]} />
                  </mesh>
                  <mesh position={[0.56, 0.22, 0]} material={materials.systems.automation.body}>
                    <boxGeometry args={[0.08, 0.44, 0.48]} />
                  </mesh>
                  {/* Dual angled glowing emerald SCADA telemetry monitors */}
                  <mesh position={[-0.28, 0.72, -0.1]} rotation={[0, 0.16, 0]} material={materials.systems.automation.accent}>
                    <boxGeometry args={[0.48, 0.3, 0.035]} />
                  </mesh>
                  <mesh position={[0.28, 0.72, -0.1]} rotation={[0, -0.16, 0]} material={materials.systems.automation.accent}>
                    <boxGeometry args={[0.48, 0.3, 0.035]} />
                  </mesh>
                </group>
              )}

              {/* Horizontal floor BACnet / Modbus / KNX fieldbus branches */}
              <mesh position={[0, y + 1.26, 0]} material={materials.systems.automation.accent}>
                <boxGeometry args={[5.5, 0.04, 0.04]} />
              </mesh>
              <mesh position={[0, y + 1.26, 0]} material={materials.systems.automation.accent}>
                <boxGeometry args={[0.04, 0.04, 4.3]} />
              </mesh>
            </group>

            {/* Conditional Fire-Safety Ceiling Detectors */}
            {fireSafetyEnabled && (
              <group name={`system-fire-${floor.key}`}>
                {[
                  [-2.2, 1.45],
                  [2.2, 1.45],
                  [-2.2, -1.45],
                  [2.2, -1.45],
                ].map(([dx, dz], idx) => (
                  <mesh
                    key={`fps-${floor.key}-${idx}`}
                    position={[dx, y + 1.46, dz]}
                    material={materials.systems['fire-safety'].accent}
                  >
                    <cylinderGeometry args={[0.1, 0.12, 0.07, 12]} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}

      {/* ===================================================================
          LEVEL +5: ROOF / КРОВЛЯ (Base Y = 6.8 .. 8.35)
          =================================================================== */}
      <group ref={roofRef} name="level-roof">
        {/* Main roof deck slab */}
        <mesh position={[0, 6.8, 0]} castShadow receiveShadow material={materials.slab}>
          <boxGeometry args={[7.8, 0.22, 6.2]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Architectural perimeter roof parapet walls */}
        <mesh position={[0, 7.14, 3.04]} castShadow material={materials.spandrel}>
          <boxGeometry args={[7.86, 0.46, 0.14]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>
        <mesh position={[0, 7.14, -3.04]} castShadow material={materials.spandrel}>
          <boxGeometry args={[7.86, 0.46, 0.14]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>
        <mesh position={[-3.86, 7.14, 0]} castShadow material={materials.spandrel}>
          <boxGeometry args={[0.14, 0.46, 6.22]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>
        <mesh position={[3.86, 7.14, 0]} castShadow material={materials.spandrel}>
          <boxGeometry args={[0.14, 0.46, 6.22]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Perimeter Roof Safety Parapet Railings (instanced rails + balusters) */}
        <InstancedGeometry
          geometry={sharedGeo.unitBox}
          material={materials.railMetal}
          transforms={staticInstances.roofRailings}
        />

        {/* Rooftop Mechanical Penthouse / Stair Headhouse over Core */}
        <group name="rooftop-penthouse" position={[0, 7.52, 0]}>
          <mesh castShadow material={materials.column}>
            <boxGeometry args={[1.82, 1.22, 1.62]} />
            <Edges threshold={15} color={edgeColor} />
          </mesh>
          {/* Architectural roof overhang cap */}
          <mesh position={[0, 0.65, 0]} castShadow material={materials.slab}>
            <boxGeometry args={[2.02, 0.1, 1.82]} />
            <Edges threshold={15} color={edgeColor} />
          </mesh>
          {/* Steel roof-access door frame */}
          <mesh position={[0.45, -0.14, 0.82]} material={materials.railMetal}>
            <boxGeometry args={[0.52, 0.88, 0.04]} />
            <Edges threshold={15} color={edgeColor} />
          </mesh>
          {/* Mechanical exhaust louver grille */}
          <mesh position={[-0.45, 0.14, 0.82]} material={materials.spandrel}>
            <boxGeometry args={[0.58, 0.36, 0.04]} />
          </mesh>
        </group>

        {/* --- MECHANICS (#22D3EE): Twin V-Coil Chillers (4 Rotating Fans EACH = 8 Total), Hydronic Skid + Buffer Tank, AHU & Split/VRF Condensers --- */}
        <group name="system-mechanics-roof">
          {/* Twin Industrial V-Coil Chillers: КР-01 & КР-02 (4 rotating fans each = 8 fans total) */}
          {[
            { id: 'kr01', z: -1.05 },
            { id: 'kr02', z: 1.15 },
          ].map((chiller, cIdx) => (
            <group key={chiller.id} position={[2.05, 7.36, chiller.z]}>
              {/* Structural steel skid rails */}
              <mesh position={[0, -0.42, 0]} material={materials.railMetal}>
                <boxGeometry args={[2.5, 0.08, 1.3]} />
              </mesh>
              {/* Lower compressor & evaporator deck */}
              <mesh position={[0, -0.22, 0]} castShadow material={materials.systems.mechanics.body}>
                <boxGeometry args={[2.38, 0.34, 1.22]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.mechanics}
                  transparent
                  opacity={systemEdgeOpacity('mechanics')}
                  lineWidth={systemEdgeWidth('mechanics')}
                />
              </mesh>
              {/* Angled V-Coil Condenser Banks (front + back V-slants) */}
              <mesh
                position={[0, 0.16, 0.36]}
                rotation={[0.32, 0, 0]}
                castShadow
                material={materials.systems.mechanics.accent}
              >
                <boxGeometry args={[2.24, 0.56, 0.07]} />
              </mesh>
              <mesh
                position={[0, 0.16, -0.36]}
                rotation={[-0.32, 0, 0]}
                castShadow
                material={materials.systems.mechanics.accent}
              >
                <boxGeometry args={[2.24, 0.56, 0.07]} />
              </mesh>
              {/* Structural corner frame posts & top fan deck */}
              <mesh position={[0, 0.44, 0]} material={materials.systems.mechanics.body}>
                <boxGeometry args={[2.38, 0.08, 1.22]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.mechanics}
                  transparent
                  opacity={systemEdgeOpacity('mechanics')}
                  lineWidth={systemEdgeWidth('mechanics')}
                />
              </mesh>
              {/* End electrical control box */}
              <mesh position={[-1.16, 0.08, 0]} material={materials.systems.mechanics.body}>
                <boxGeometry args={[0.14, 0.72, 1.16]} />
              </mesh>

              {/* 4 Smoothly Rotating Multi-Blade Fans per Chiller (2x2 array = 8 rotating fans total!) */}
              {[
                [-0.56, -0.3],
                [0.56, -0.3],
                [-0.56, 0.3],
                [0.56, 0.3],
              ].map(([fx, fz], fIdx) => {
                const refIndex = cIdx * 4 + fIdx;
                return (
                  <group key={`${chiller.id}-fan-${fIdx}`} position={[fx, 0.52, fz]}>
                    {/* Cylindrical fan shroud */}
                    <mesh material={materials.systems.mechanics.body}>
                      <cylinderGeometry args={[0.25, 0.27, 0.12, 18, 1, true]} />
                    </mesh>
                    {/* Glowing cyan rim ring */}
                    <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
                      <torusGeometry args={[0.25, 0.022, 8, 20]} />
                    </mesh>
                    {/* Rotating 4-blade impeller */}
                    <group
                      ref={(el) => {
                        fanBladeRefs.current[refIndex] = el;
                      }}
                    >
                      <mesh material={materials.systems.mechanics.accent}>
                        <cylinderGeometry args={[0.055, 0.055, 0.08, 10]} />
                      </mesh>
                      <mesh material={materials.systems.mechanics.accent}>
                        <boxGeometry args={[0.42, 0.02, 0.065]} />
                      </mesh>
                      <mesh rotation={[0, Math.PI / 2, 0]} material={materials.systems.mechanics.accent}>
                        <boxGeometry args={[0.42, 0.02, 0.065]} />
                      </mesh>
                    </group>
                  </group>
                );
              })}
            </group>
          ))}

          {/* Hydronic Pump Skid + Insulated Buffer Tank */}
          <group name="hydronic-skid-buffer" position={[0.18, 7.22, -2.18]}>
            {/* Pump skid steel base */}
            <mesh position={[0, -0.26, 0]} material={materials.railMetal}>
              <boxGeometry args={[1.45, 0.07, 0.78]} />
            </mesh>
            {/* Insulated vertical hydronic buffer tank */}
            <mesh position={[-0.36, 0.14, 0]} castShadow material={materials.systems.mechanics.body}>
              <cylinderGeometry args={[0.28, 0.28, 0.76, 18]} />
              <Edges threshold={15} color={SYSTEM_COLORS.mechanics} />
            </mesh>
            <mesh position={[-0.36, 0.52, 0]} material={materials.systems.mechanics.accent}>
              <sphereGeometry args={[0.28, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            {/* Twin inline hydronic circulation pumps on skid */}
            {[0.18, 0.5].map((px, idx) => (
              <mesh key={`roof-pump-${idx}`} position={[px, -0.02, 0]} material={materials.systems.mechanics.accent}>
                <cylinderGeometry args={[0.1, 0.11, 0.42, 12]} />
              </mesh>
            ))}
          </group>

          {/* Insulated Chilled-Water Roof Manifold plunging into Vertical Shaft Riser */}
          <mesh position={[1.45, 7.12, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
            <cylinderGeometry args={[0.078, 0.078, 2.55, 14]} />
          </mesh>
          <mesh position={[0.85, 7.12, -1.65]} rotation={[0, 0.52, Math.PI / 2]} material={materials.systems.mechanics.accent}>
            <cylinderGeometry args={[0.065, 0.065, 1.45, 12]} />
          </mesh>

          {/* AHU / ПВУ (Air Handling Unit) on west side of roof with Intake Louvers */}
          <group position={[-2.25, 7.36, -0.65]}>
            <mesh castShadow material={materials.systems.mechanics.body}>
              <boxGeometry args={[2.05, 0.88, 1.42]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
            </mesh>
            {/* Supply & exhaust plenum ducts dropping toward shaft */}
            <mesh position={[1.24, -0.04, -0.22]} material={materials.systems.mechanics.accent}>
              <boxGeometry args={[0.48, 0.44, 0.44]} />
            </mesh>
            <mesh position={[1.24, -0.04, 0.34]} material={materials.systems.mechanics.body}>
              <boxGeometry args={[0.48, 0.44, 0.44]} />
            </mesh>
            {/* Intake louver slats */}
            {[-0.16, 0, 0.16].map((ly, idx) => (
              <mesh key={`ahu-louver-${idx}`} position={[-1.04, ly + 0.05, 0]} material={materials.systems.mechanics.accent}>
                <boxGeometry args={[0.04, 0.07, 1.02]} />
              </mesh>
            ))}
          </group>

          {/* Outdoor Split / VRF Condenser Units on southwest roof deck */}
          {[-2.85, -1.95].map((vx, idx) => (
            <group key={`vrf-unit-${idx}`} position={[vx, 7.26, 1.68]}>
              <mesh castShadow material={materials.systems.mechanics.body}>
                <boxGeometry args={[0.68, 0.68, 0.42]} />
                <Edges threshold={15} color={SYSTEM_COLORS.mechanics} />
              </mesh>
              <mesh position={[0, 0.04, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
                <torusGeometry args={[0.2, 0.024, 8, 18]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* --- AUTOMATION (#10B981): Rooftop BMS Telemetry Beacon & Fieldbus --- */}
        <group name="system-automation-roof">
          <mesh position={[0, 8.32, 0]} material={materials.systems.automation.accent}>
            <cylinderGeometry args={[0.045, 0.075, 0.42, 12]} />
          </mesh>
          <mesh position={[0, 8.56, 0]} material={materials.systems.automation.accent}>
            <octahedronGeometry args={[0.11, 0]} />
          </mesh>
          <mesh position={[0.78, 7.1, -0.55]} material={materials.systems.automation.accent}>
            <boxGeometry args={[1.5, 0.045, 0.045]} />
          </mesh>
          <mesh position={[-0.9, 7.1, -0.55]} material={materials.systems.automation.accent}>
            <boxGeometry args={[1.7, 0.045, 0.045]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
