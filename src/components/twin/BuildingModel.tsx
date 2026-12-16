import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Edges, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import { useTwin } from './TwinContext';
import { FLOOR_EXPLODE_OFFSETS } from './types';
import { prefersReducedMotion, subscribeReducedMotion } from './webgl';

const SYSTEM_COLORS: Record<SystemSlug, string> = {
  power: '#F59E0B',
  mechanics: '#22D3EE',
  automation: '#10B981',
  skud: '#F97316',
  cctv: '#3B82F6',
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
  { key: 'floor2', baseY: 2.0, offsetKey: 'floor2' as const },
  { key: 'floor3', baseY: 3.6, offsetKey: 'floor3' as const },
  { key: 'floor4', baseY: 5.2, offsetKey: 'floor4' as const },
] as const;

interface SystemMaterialSet {
  body: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  volume: THREE.MeshStandardMaterial;
}

function createSystemMaterials(hex: string): SystemMaterialSet {
  const color = new THREE.Color(hex);
  const darkTint = new THREE.Color('#1A2332').lerp(color, 0.16);

  return {
    body: new THREE.MeshStandardMaterial({
      color: darkTint,
      metalness: 0.58,
      roughness: 0.36,
      transparent: true,
      opacity: 0.94,
    }),
    accent: new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.52,
      metalness: 0.3,
      roughness: 0.28,
      transparent: true,
      opacity: 0.96,
    }),
    volume: new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.38,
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
): { bodyOpacity: number; accentOpacity: number; emissive: number; volumeOpacity: number } {
  if (activeSystem === null) {
    return {
      bodyOpacity: 0.94,
      accentOpacity: 0.96,
      emissive: 0.52,
      volumeOpacity: 0.2,
    };
  }
  if (activeSystem === slug) {
    return {
      bodyOpacity: 1.0,
      accentOpacity: 1.0,
      emissive: 1.15,
      volumeOpacity: 0.36,
    };
  }
  return {
    bodyOpacity: 0.15,
    accentOpacity: 0.16,
    emissive: 0.04,
    volumeOpacity: 0.025,
  };
}

export function BuildingModel() {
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

  // Trigger a render pass on state changes when frameloop="demand" (reduced-motion)
  useEffect(() => {
    invalidate();
  }, [viewMode, activeSystem, fireSafetyEnabled, invalidate]);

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
  const fireRiserRef = useRef<THREE.Group>(null);

  // Animated mechanical & telemetry elements
  const fanBladeRefs = useRef<Array<THREE.Group | null>>([]);
  const bmsPulseRef = useRef<THREE.Mesh>(null);
  const flowPulseRef = useRef<THREE.Mesh>(null);

  // Shared architectural & system materials
  const materials = useMemo(() => {
    const slab = new THREE.MeshStandardMaterial({
      color: '#192230',
      metalness: 0.24,
      roughness: 0.62,
      transparent: true,
      opacity: 0.84,
    });
    const plinth = new THREE.MeshStandardMaterial({
      color: '#121923',
      metalness: 0.22,
      roughness: 0.72,
    });
    const column = new THREE.MeshStandardMaterial({
      color: '#263447',
      metalness: 0.52,
      roughness: 0.38,
      transparent: true,
      opacity: 0.9,
    });
    const facadeGlass = new THREE.MeshStandardMaterial({
      color: '#1D3550',
      metalness: 0.45,
      roughness: 0.16,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const spandrel = new THREE.MeshStandardMaterial({
      color: '#151E2C',
      metalness: 0.48,
      roughness: 0.42,
      transparent: true,
      opacity: 0.46,
    });
    const coreShaft = new THREE.MeshStandardMaterial({
      color: '#172231',
      metalness: 0.3,
      roughness: 0.5,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const mullion = new THREE.MeshStandardMaterial({
      color: '#2D3D52',
      metalness: 0.65,
      roughness: 0.34,
      transparent: true,
      opacity: 0.45,
    });

    const systems: Record<SystemSlug, SystemMaterialSet> = {
      power: createSystemMaterials(SYSTEM_COLORS.power),
      mechanics: createSystemMaterials(SYSTEM_COLORS.mechanics),
      automation: createSystemMaterials(SYSTEM_COLORS.automation),
      skud: createSystemMaterials(SYSTEM_COLORS.skud),
      cctv: createSystemMaterials(SYSTEM_COLORS.cctv),
      'fire-safety': createSystemMaterials(SYSTEM_COLORS['fire-safety']),
    };

    return {
      slab,
      plinth,
      column,
      facadeGlass,
      spandrel,
      coreShaft,
      mullion,
      systems,
    };
  }, []);

  useEffect(() => {
    return () => {
      materials.slab.dispose();
      materials.plinth.dispose();
      materials.column.dispose();
      materials.facadeGlass.dispose();
      materials.spandrel.dispose();
      materials.coreShaft.dispose();
      materials.mullion.dispose();
      (Object.keys(materials.systems) as SystemSlug[]).forEach((slug) => {
        materials.systems[slug].body.dispose();
        materials.systems[slug].accent.dispose();
        materials.systems[slug].volume.dispose();
      });
    };
  }, [materials]);

  // Smoothly interpolate floor separation, shell mode, layer dimming, and idle animations
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const reduced = reducedMotionRef.current;
    const lerpAlpha = reduced ? 1 : 1 - Math.exp(-6.5 * delta);

    const isExploded = viewMode === 'exploded';
    const isSolid = viewMode === 'solid';

    // 1. Floor vertical separation
    const targets = {
      basement: isExploded ? FLOOR_EXPLODE_OFFSETS.basement : 0,
      lobby: isExploded ? FLOOR_EXPLODE_OFFSETS.lobby : 0,
      floor2: isExploded ? FLOOR_EXPLODE_OFFSETS.floor2 : 0,
      floor3: isExploded ? FLOOR_EXPLODE_OFFSETS.floor3 : 0,
      floor4: isExploded ? FLOOR_EXPLODE_OFFSETS.floor4 : 0,
      roof: isExploded ? FLOOR_EXPLODE_OFFSETS.roof : 0,
    };

    let needsMoreFrames = false;
    const moveGroupY = (ref: React.RefObject<THREE.Group | null>, target: number): number => {
      if (!ref.current) return target;
      ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, target, lerpAlpha);
      if (Math.abs(ref.current.position.y - target) > 0.005) {
        needsMoreFrames = true;
      }
      return ref.current.position.y;
    };

    const bY = moveGroupY(basementRef, targets.basement);
    moveGroupY(lobbyRef, targets.lobby);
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
    updateRiserSpan(mechanicsRiserRef, -1.5 + bY, 7.1 + rY);
    updateRiserSpan(bmsBackboneRef, -1.5 + bY, 7.15 + rY);
    if (fireSafetyEnabled) {
      updateRiserSpan(fireRiserRef, -1.4 + bY, 6.4 + f4Y);
    }

    // 2. Architectural shell viewMode transitions (xray / exploded / solid)
    const targetGlassOpacity = isSolid ? 0.78 : isExploded ? 0.05 : 0.11;
    const targetSpandrelOpacity = isSolid ? 0.96 : isExploded ? 0.25 : 0.42;
    const targetSlabOpacity = isSolid ? 1.0 : isExploded ? 0.92 : 0.84;
    const targetMullionOpacity = isSolid ? 0.95 : isExploded ? 0.18 : 0.42;
    const targetCoreOpacity = isSolid ? 0.52 : 0.16;

    materials.facadeGlass.opacity = THREE.MathUtils.lerp(
      materials.facadeGlass.opacity,
      targetGlassOpacity,
      lerpAlpha,
    );
    materials.facadeGlass.depthWrite = materials.facadeGlass.opacity > 0.6;

    materials.spandrel.opacity = THREE.MathUtils.lerp(
      materials.spandrel.opacity,
      targetSpandrelOpacity,
      lerpAlpha,
    );
    materials.slab.opacity = THREE.MathUtils.lerp(
      materials.slab.opacity,
      targetSlabOpacity,
      lerpAlpha,
    );
    materials.mullion.opacity = THREE.MathUtils.lerp(
      materials.mullion.opacity,
      targetMullionOpacity,
      lerpAlpha,
    );
    materials.coreShaft.opacity = THREE.MathUtils.lerp(
      materials.coreShaft.opacity,
      targetCoreOpacity,
      lerpAlpha,
    );

    // 3. Semantic system highlight / isolation dimming
    const slugs: SystemSlug[] = fireSafetyEnabled
      ? ['power', 'mechanics', 'automation', 'skud', 'cctv', 'fire-safety']
      : ['power', 'mechanics', 'automation', 'skud', 'cctv'];

    for (const slug of slugs) {
      const matSet = materials.systems[slug];
      const goal = createTargetParams(slug, activeSystem);
      matSet.body.opacity = THREE.MathUtils.lerp(matSet.body.opacity, goal.bodyOpacity, lerpAlpha);
      matSet.accent.opacity = THREE.MathUtils.lerp(
        matSet.accent.opacity,
        goal.accentOpacity,
        lerpAlpha,
      );
      matSet.accent.emissiveIntensity = THREE.MathUtils.lerp(
        matSet.accent.emissiveIntensity,
        goal.emissive,
        lerpAlpha,
      );
      matSet.volume.opacity = THREE.MathUtils.lerp(
        matSet.volume.opacity,
        goal.volumeOpacity,
        lerpAlpha,
      );
    }

    // 4. Idle industrial motion (chiller fans & telemetry pulse) - paused under reduced motion
    if (!reduced) {
      for (let i = 0; i < fanBladeRefs.current.length; i += 1) {
        const blade = fanBladeRefs.current[i];
        if (blade) {
          blade.rotation.y += delta * (2.6 + (i % 2) * 0.45);
        }
      }

      const elapsed = state.clock.getElapsedTime();
      if (bmsPulseRef.current) {
        const t = (elapsed * 0.32) % 1;
        bmsPulseRef.current.position.y = -0.48 + t * 0.96;
      }
      if (flowPulseRef.current) {
        const t = (elapsed * 0.42) % 1;
        flowPulseRef.current.position.y = 0.48 - t * 0.96;
      }
    } else if (needsMoreFrames) {
      state.invalidate();
    }
  });

  const edgeColor = viewMode === 'solid' ? '#384B66' : '#32455E';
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
        args={[36, 36]}
        cellSize={1}
        cellThickness={0.55}
        cellColor="#1B2638"
        sectionSize={4}
        sectionThickness={1.0}
        sectionColor="#2F435E"
        fadeDistance={30}
        fadeStrength={1.7}
        infiniteGrid
      />
      <ContactShadows
        position={[0, -2.02, 0]}
        opacity={0.55}
        scale={18}
        blur={2.2}
        far={12}
        resolution={256}
        frames={1}
        color="#000000"
      />

      {/* Subtle architectural plinth perimeter datum at grade 0.00 */}
      <mesh position={[0, -2.01, 0]} receiveShadow material={materials.plinth}>
        <boxGeometry args={[9.4, 0.06, 7.8]} />
        <Edges threshold={15} color="#263448" />
      </mesh>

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

      {/* Mechanics: Dual Ice-Cyan Chilled-Water Risers (-1 .. +5) */}
      <group ref={mechanicsRiserRef} position={[1.45, 2.8, -0.65]}>
        <mesh position={[-0.14, 0, 0]} material={materials.systems.mechanics.accent}>
          <cylinderGeometry args={[0.075, 0.075, 1, 14]} />
        </mesh>
        <mesh position={[0.14, 0, 0]} material={materials.systems.mechanics.body}>
          <cylinderGeometry args={[0.075, 0.075, 1, 14]} />
        </mesh>
        {/* Animated chilled-water flow pulse indicator */}
        <mesh ref={flowPulseRef} position={[-0.14, 0, 0]} material={materials.systems.mechanics.accent}>
          <cylinderGeometry args={[0.115, 0.115, 0.055, 14]} />
        </mesh>
      </group>

      {/* Automation: Central Emerald BMS Telemetry Backbone (-1 .. +5) */}
      <group ref={bmsBackboneRef} position={[0, 2.82, 0]}>
        <mesh material={materials.systems.automation.accent}>
          <cylinderGeometry args={[0.065, 0.065, 1, 12]} />
        </mesh>
        <mesh ref={bmsPulseRef} position={[0, 0, 0]} material={materials.systems.automation.accent}>
          <octahedronGeometry args={[0.13, 0]} />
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

        {/* Basement retaining perimeter walls (translucent glass/concrete shell) */}
        <mesh position={[0, -0.9, -2.98]} material={materials.facadeGlass}>
          <boxGeometry args={[7.6, 1.78, 0.08]} />
          <Edges threshold={15} color="#263448" />
        </mesh>
        <mesh position={[0, -0.9, 2.98]} material={materials.facadeGlass}>
          <boxGeometry args={[7.6, 1.78, 0.08]} />
          <Edges threshold={15} color="#263448" />
        </mesh>
        <mesh position={[-3.78, -0.9, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.08, 1.78, 6.0]} />
          <Edges threshold={15} color="#263448" />
        </mesh>
        <mesh position={[3.78, -0.9, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.08, 1.78, 6.0]} />
          <Edges threshold={15} color="#263448" />
        </mesh>

        {/* Basement structural columns */}
        {PERIMETER_COLUMNS.map(([cx, cz], idx) => (
          <mesh
            key={`b-col-${idx}`}
            position={[cx, -0.9, cz]}
            castShadow
            material={materials.column}
          >
            <boxGeometry args={[0.24, 1.78, 0.24]} />
          </mesh>
        ))}

        {/* --- POWER (#F59E0B): ГРЩ Switchgear Lineup, Input Cells & АВР --- */}
        <group name="system-power-basement">
          {/* Multi-bay ГРЩ-0.4 кВ cabinets at [-2.4, -1.12, 0.6] */}
          {[-0.78, -0.26, 0.26, 0.78].map((dz, idx) => (
            <group key={`grsh-bay-${idx}`} position={[-2.4, -1.12, 0.6 + dz]}>
              <mesh castShadow material={materials.systems.power.body}>
                <boxGeometry args={[0.82, 1.32, 0.44]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.power}
                  transparent
                  opacity={systemEdgeOpacity('power')}
                  lineWidth={systemEdgeWidth('power')}
                />
              </mesh>
              {/* Amber glowing busbar/indicator face strip */}
              <mesh position={[0.42, 0.24, 0]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.03, 0.14, 0.34]} />
              </mesh>
              <mesh position={[0.42, -0.18, 0]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.03, 0.06, 0.28]} />
              </mesh>
            </group>
          ))}
          {/* Top copper busway bridge over ГРЩ */}
          <mesh position={[-2.4, -0.36, 0.6]} material={materials.systems.power.accent}>
            <boxGeometry args={[0.45, 0.14, 2.05]} />
          </mesh>

          {/* Input Cells & АВР Cabinet at [-1.1, -1.14, -0.8] */}
          <group position={[-1.1, -1.14, -0.8]}>
            <mesh castShadow material={materials.systems.power.body}>
              <boxGeometry args={[1.05, 1.28, 0.72]} />
              <Edges threshold={15} color={SYSTEM_COLORS.power} />
            </mesh>
            <mesh position={[0, 0.35, 0.37]} material={materials.systems.power.accent}>
              <boxGeometry args={[0.82, 0.12, 0.03]} />
            </mesh>
            {/* Input transformer feeders */}
            <mesh position={[-0.25, 0.74, 0]} material={materials.systems.power.accent}>
              <cylinderGeometry args={[0.06, 0.06, 0.28, 12]} />
            </mesh>
            <mesh position={[0.25, 0.74, 0]} material={materials.systems.power.accent}>
              <cylinderGeometry args={[0.06, 0.06, 0.28, 12]} />
            </mesh>
          </group>

          {/* Horizontal copper busbar bridge linking ГРЩ -> АВР -> Vertical Riser */}
          <mesh position={[-1.78, -0.36, -0.12]} rotation={[0, 0.68, 0]} material={materials.systems.power.accent}>
            <boxGeometry args={[0.16, 0.12, 1.85]} />
          </mesh>
        </group>

        {/* --- MECHANICS (#22D3EE): ИТП Heat Exchangers, Headers, Pumps & КНС --- */}
        <group name="system-mechanics-basement">
          {/* ИТП Plate Heat Exchangers at [2.0, -1.18, 0.7] */}
          <group position={[2.0, -1.18, 0.7]}>
            <mesh position={[-0.32, 0, 0]} castShadow material={materials.systems.mechanics.body}>
              <boxGeometry args={[0.42, 1.12, 0.86]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
            </mesh>
            <mesh position={[0.32, 0, 0]} castShadow material={materials.systems.mechanics.body}>
              <boxGeometry args={[0.42, 1.12, 0.86]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
            </mesh>
            {/* Dual horizontal supply/return collector headers (гребёнки) */}
            <mesh position={[0, 0.68, -0.18]} rotation={[0, 0, Math.PI / 2]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.08, 0.08, 1.65, 14]} />
            </mesh>
            <mesh position={[0, 0.44, 0.22]} rotation={[0, 0, Math.PI / 2]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.08, 0.08, 1.65, 14]} />
            </mesh>
            {/* Twin circulation pumps */}
            <mesh position={[-0.25, -0.32, 0.65]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.16, 0.16, 0.36, 16]} />
            </mesh>
            <mesh position={[0.25, -0.32, 0.65]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.16, 0.16, 0.36, 16]} />
            </mesh>
            {/* Expansion tank */}
            <mesh position={[0.92, -0.08, -0.15]} material={materials.systems.mechanics.body}>
              <cylinderGeometry args={[0.26, 0.26, 1.05, 16]} />
            </mesh>
          </group>

          {/* Drainage / КНС Pump Station at [2.25, -1.42, -1.25] */}
          <group position={[2.25, -1.42, -1.25]}>
            <mesh material={materials.systems.mechanics.body}>
              <boxGeometry args={[1.15, 0.56, 0.95]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
            </mesh>
            <mesh position={[-0.26, 0.32, 0]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.14, 0.16, 0.52, 14]} />
            </mesh>
            <mesh position={[0.26, 0.32, 0]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.14, 0.16, 0.52, 14]} />
            </mesh>
            {/* Connecting header pipe toward vertical riser */}
            <mesh position={[-0.45, 0.62, 0.32]} rotation={[0, 0.58, Math.PI / 2]} material={materials.systems.mechanics.accent}>
              <cylinderGeometry args={[0.055, 0.055, 1.25, 12]} />
            </mesh>
          </group>
        </group>

        {/* --- AUTOMATION (#10B981): Basement Field-Bus Branches to ГРЩ & ИТП --- */}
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

        {/* Architectural entrance canopy over +Z facade */}
        <mesh position={[0, 1.82, 3.45]} castShadow material={materials.spandrel}>
          <boxGeometry args={[4.4, 0.14, 1.05]} />
          <Edges threshold={15} color="#3B4F6B" />
        </mesh>

        {/* Lobby double-height perimeter columns */}
        {PERIMETER_COLUMNS.map(([cx, cz], idx) => (
          <mesh
            key={`l1-col-${idx}`}
            position={[cx, 1.0, cz]}
            castShadow
            material={materials.column}
          >
            <boxGeometry args={[0.24, 1.9, 0.24]} />
          </mesh>
        ))}

        {/* Lobby curtain wall glass */}
        <mesh position={[0, 1.0, -2.96]} material={materials.facadeGlass}>
          <boxGeometry args={[7.5, 1.82, 0.06]} />
          <Edges threshold={15} color="#28384F" />
        </mesh>
        <mesh position={[-3.76, 1.0, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.06, 1.82, 5.9]} />
          <Edges threshold={15} color="#28384F" />
        </mesh>
        <mesh position={[3.76, 1.0, 0]} material={materials.facadeGlass}>
          <boxGeometry args={[0.06, 1.82, 5.9]} />
          <Edges threshold={15} color="#28384F" />
        </mesh>
        {/* Front glass wings leaving main entrance portal crisp */}
        <mesh position={[-2.65, 1.0, 2.96]} material={materials.facadeGlass}>
          <boxGeometry args={[2.2, 1.82, 0.06]} />
          <Edges threshold={15} color="#28384F" />
        </mesh>
        <mesh position={[2.65, 1.0, 2.96]} material={materials.facadeGlass}>
          <boxGeometry args={[2.2, 1.82, 0.06]} />
          <Edges threshold={15} color="#28384F" />
        </mesh>

        {/* Central service core enclosure */}
        <mesh position={[0, 1.0, 0]} material={materials.coreShaft}>
          <boxGeometry args={[1.65, 1.86, 1.45]} />
          <Edges threshold={15} color="#2B3D54" />
        </mesh>

        {/* --- SKUD (#F97316): Turnstile Lanes, Reader Pedestals & Perimeter Bars --- */}
        <group name="system-skud-lobby">
          {/* 5 turnstile housings forming 4 speed-gate access lanes */}
          {[-1.5, -0.75, 0.0, 0.75, 1.5].map((tx, idx) => (
            <group key={`turnstile-${idx}`} position={[tx, 0.56, 2.38]}>
              <mesh castShadow material={materials.systems.skud.body}>
                <boxGeometry args={[0.16, 0.92, 0.95]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.skud}
                  transparent
                  opacity={systemEdgeOpacity('skud')}
                  lineWidth={systemEdgeWidth('skud')}
                />
              </mesh>
              {/* Top glowing RFID reader strip */}
              <mesh position={[0, 0.48, 0.16]} material={materials.systems.skud.accent}>
                <boxGeometry args={[0.17, 0.05, 0.55]} />
              </mesh>
            </group>
          ))}

          {/* Translucent orange barrier wings between turnstiles */}
          {[-1.125, -0.375, 0.375, 1.125].map((wx, idx) => (
            <mesh key={`wing-${idx}`} position={[wx, 0.62, 2.38]} material={materials.systems.skud.volume}>
              <boxGeometry args={[0.56, 0.68, 0.04]} />
            </mesh>
          ))}

          {/* Access-zone glowing floor threshold bar & security perimeter frame */}
          <mesh position={[0, 0.12, 2.86]} material={materials.systems.skud.accent}>
            <boxGeometry args={[3.5, 0.035, 0.1]} />
          </mesh>
          <mesh position={[0, 0.12, 1.72]} material={materials.systems.skud.accent}>
            <boxGeometry args={[3.5, 0.035, 0.08]} />
          </mesh>

          {/* Access controller cabinet & biometric pedestal at [1.3, 0.65, 2.2] */}
          <group position={[1.92, 0.68, 2.05]}>
            <mesh castShadow material={materials.systems.skud.body}>
              <boxGeometry args={[0.32, 1.12, 0.32]} />
              <Edges threshold={15} color={SYSTEM_COLORS.skud} />
            </mesh>
            <mesh position={[0, 0.28, 0.17]} material={materials.systems.skud.accent}>
              <boxGeometry args={[0.18, 0.24, 0.03]} />
            </mesh>
          </group>
        </group>

        {/* --- CCTV (#3B82F6): Corner & Lobby Cameras + Volumetric Cobalt FOV Frustums --- */}
        <group name="system-cctv-lobby">
          {[
            { pos: [-2.4, 1.72, 2.52] as const, rot: [0.38, 0.42, 0] as const },
            { pos: [2.4, 1.72, 2.52] as const, rot: [0.38, -0.42, 0] as const },
            { pos: [-3.25, 1.74, -2.45] as const, rot: [-0.36, -0.45, 0] as const },
            { pos: [3.25, 1.74, -2.45] as const, rot: [-0.36, 0.45, 0] as const },
          ].map((cam, idx) => (
            <group key={`cctv-cam-${idx}`} position={[cam.pos[0], cam.pos[1], cam.pos[2]]}>
              {/* Camera housing */}
              <mesh material={materials.systems.cctv.body}>
                <boxGeometry args={[0.24, 0.16, 0.32]} />
              </mesh>
              {/* Cobalt LED status lens ring */}
              <mesh position={[0, -0.02, 0.15]} material={materials.systems.cctv.accent}>
                <sphereGeometry args={[0.075, 12, 12]} />
              </mesh>
              {/* Volumetric 3D Camera FOV Pyramid Frustum */}
              <group rotation={[cam.rot[0], cam.rot[1], cam.rot[2]]}>
                <mesh
                  position={[0, -0.95, 0.55]}
                  rotation={[-Math.PI * 0.18, Math.PI / 4, 0]}
                  material={materials.systems.cctv.volume}
                >
                  <coneGeometry args={[1.18, 2.25, 4, 1, true]} />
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
        </group>

        {/* --- AUTOMATION (#10B981): Lobby Controller Node --- */}
        <mesh position={[0, 1.45, 0.78]} material={materials.systems.automation.accent}>
          <boxGeometry args={[0.22, 0.34, 0.08]} />
        </mesh>

        {/* Conditional Fire-Safety ППКП Console at Lobby Security Post [0.4, 1.15, 1.8] */}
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
          LEVELS +2, +3, +4: TYPICAL FLOORS (Base Y = 2.0, 3.6, 5.2)
          =================================================================== */}
      {UPPER_FLOORS.map((floor, floorIndex) => {
        const refMap = [floor2Ref, floor3Ref, floor4Ref];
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

            {/* Perimeter structural columns */}
            {PERIMETER_COLUMNS.map(([cx, cz], idx) => (
              <mesh
                key={`${floor.key}-col-${idx}`}
                position={[cx, y + 0.8, cz]}
                castShadow
                material={materials.column}
              >
                <boxGeometry args={[0.2, 1.48, 0.2]} />
              </mesh>
            ))}

            {/* Facade curtain-wall glazing */}
            <mesh position={[0, y + 0.85, 2.97]} material={materials.facadeGlass}>
              <boxGeometry args={[7.5, 1.38, 0.05]} />
              <Edges threshold={15} color="#26364C" />
            </mesh>
            <mesh position={[0, y + 0.85, -2.97]} material={materials.facadeGlass}>
              <boxGeometry args={[7.5, 1.38, 0.05]} />
              <Edges threshold={15} color="#26364C" />
            </mesh>
            <mesh position={[-3.77, y + 0.85, 0]} material={materials.facadeGlass}>
              <boxGeometry args={[0.05, 1.38, 5.9]} />
              <Edges threshold={15} color="#26364C" />
            </mesh>
            <mesh position={[3.77, y + 0.85, 0]} material={materials.facadeGlass}>
              <boxGeometry args={[0.05, 1.38, 5.9]} />
              <Edges threshold={15} color="#26364C" />
            </mesh>

            {/* Architectural vertical mullions on front/rear facades */}
            {[-2.4, 0, 2.4].map((mx, idx) => (
              <group key={`${floor.key}-mullion-${idx}`}>
                <mesh position={[mx, y + 0.85, 3.01]} material={materials.mullion}>
                  <boxGeometry args={[0.055, 1.54, 0.06]} />
                </mesh>
                <mesh position={[mx, y + 0.85, -3.01]} material={materials.mullion}>
                  <boxGeometry args={[0.055, 1.54, 0.06]} />
                </mesh>
              </group>
            ))}

            {/* Central translucent service shaft core */}
            <mesh position={[0, y + 0.8, 0]} material={materials.coreShaft}>
              <boxGeometry args={[1.65, 1.48, 1.45]} />
              <Edges threshold={15} color="#2B3D54" />
            </mesh>

            {/* --- POWER (#F59E0B): Floor Distribution Panel (ЩО/ЩС) & Feeder --- */}
            <group name={`system-power-${floor.key}`}>
              <mesh position={[-1.42, y + 0.65, -0.45]} material={materials.systems.power.body}>
                <boxGeometry args={[0.38, 0.82, 0.56]} />
                <Edges
                  threshold={15}
                  color={SYSTEM_COLORS.power}
                  transparent
                  opacity={systemEdgeOpacity('power')}
                  lineWidth={systemEdgeWidth('power')}
                />
              </mesh>
              <mesh position={[-1.62, y + 0.72, -0.45]} material={materials.systems.power.accent}>
                <boxGeometry args={[0.03, 0.45, 0.34]} />
              </mesh>
              {/* Overhead lighting/power tray branch */}
              <mesh position={[-2.45, y + 1.34, 0.45]} material={materials.systems.power.accent}>
                <boxGeometry args={[1.85, 0.05, 0.16]} />
              </mesh>
            </group>

            {/* --- MECHANICS (#22D3EE): Overhead HVAC Ducts & Perimeter Fan-Coils --- */}
            <group name={`system-mechanics-${floor.key}`}>
              {/* Main supply/return ceiling plenum ducts */}
              <mesh position={[1.75, y + 1.34, 0.72]} material={materials.systems.mechanics.body}>
                <boxGeometry args={[3.4, 0.18, 0.34]} />
                <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
              </mesh>
              <mesh position={[1.75, y + 1.34, -0.92]} material={materials.systems.mechanics.body}>
                <boxGeometry args={[3.4, 0.18, 0.3]} />
                <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
              </mesh>
              {/* Perimeter fan-coil units along front & rear glazing */}
              {[-2.2, 2.2].map((fx, idx) => (
                <group key={`${floor.key}-fcu-${idx}`}>
                  <mesh position={[fx, y + 1.24, 2.38]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.92, 0.16, 0.34]} />
                  </mesh>
                  <mesh position={[fx, y + 1.24, -2.38]} material={materials.systems.mechanics.accent}>
                    <boxGeometry args={[0.92, 0.16, 0.34]} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* --- AUTOMATION (#10B981): Central BMS Server Rack / PLC ША & Sensor Bus --- */}
            <group name={`system-automation-${floor.key}`}>
              {/* BMS / PLC rack centered at [0, y + 0.64, 0] matching bms-core (3.6) & bms-plc (5.4) */}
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
              {/* Glowing emerald telemetry rack blades */}
              <mesh position={[0, y + 0.86, 0.35]} material={materials.systems.automation.accent}>
                <boxGeometry args={[0.56, 0.08, 0.03]} />
              </mesh>
              <mesh position={[0, y + 0.64, 0.35]} material={materials.systems.automation.accent}>
                <boxGeometry args={[0.56, 0.08, 0.03]} />
              </mesh>
              <mesh position={[0, y + 0.42, 0.35]} material={materials.systems.automation.accent}>
                <boxGeometry args={[0.56, 0.08, 0.03]} />
              </mesh>
              {/* Horizontal floor telemetry sensor branches */}
              <mesh position={[0, y + 1.26, 0]} material={materials.systems.automation.accent}>
                <boxGeometry args={[5.4, 0.04, 0.04]} />
              </mesh>
              <mesh position={[0, y + 1.26, 0]} material={materials.systems.automation.accent}>
                <boxGeometry args={[0.04, 0.04, 4.2]} />
              </mesh>
            </group>

            {/* Conditional Fire-Safety Ceiling Detectors & Sounders */}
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
          LEVEL +5: ROOF / КРОВЛЯ (Base Y = 6.8 .. 8.1)
          =================================================================== */}
      <group ref={roofRef} name="level-roof">
        {/* Main roof deck slab */}
        <mesh position={[0, 6.8, 0]} castShadow receiveShadow material={materials.slab}>
          <boxGeometry args={[7.8, 0.22, 6.2]} />
          <Edges threshold={15} color={edgeColor} />
        </mesh>

        {/* Architectural perimeter roof parapet walls */}
        <mesh position={[0, 7.16, 3.04]} castShadow material={materials.spandrel}>
          <boxGeometry args={[7.86, 0.5, 0.14]} />
          <Edges threshold={15} color="#3A4E6A" />
        </mesh>
        <mesh position={[0, 7.16, -3.04]} castShadow material={materials.spandrel}>
          <boxGeometry args={[7.86, 0.5, 0.14]} />
          <Edges threshold={15} color="#3A4E6A" />
        </mesh>
        <mesh position={[-3.86, 7.16, 0]} castShadow material={materials.spandrel}>
          <boxGeometry args={[0.14, 0.5, 6.22]} />
          <Edges threshold={15} color="#3A4E6A" />
        </mesh>
        <mesh position={[3.86, 7.16, 0]} castShadow material={materials.spandrel}>
          <boxGeometry args={[0.14, 0.5, 6.22]} />
          <Edges threshold={15} color="#3A4E6A" />
        </mesh>

        {/* Central technical core roof bulkhead */}
        <mesh position={[0, 7.42, 0]} castShadow material={materials.column}>
          <boxGeometry args={[1.72, 1.02, 1.52]} />
          <Edges threshold={15} color="#3A4E6A" />
        </mesh>

        {/* --- MECHANICS (#22D3EE): Twin Rooftop Chillers with Rotating Fans + AHU/ПВУ --- */}
        <group name="system-mechanics-roof">
          {/* Chiller КР-01 (primary, matches POI [1.4, 7.6, -0.5]) & Chiller КР-02 */}
          {[
            { id: 'kr01', z: -0.95 },
            { id: 'kr02', z: 1.15 },
          ].map((chiller, cIdx) => (
            <group key={chiller.id} position={[1.95, 7.36, chiller.z]}>
              {/* Industrial chiller chassis */}
              <mesh castShadow material={materials.systems.mechanics.body}>
                <boxGeometry args={[2.15, 0.88, 1.15]} />
                <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
              </mesh>
              {/* Side condenser louver accent bars */}
              <mesh position={[0, 0.04, 0.59]} material={materials.systems.mechanics.accent}>
                <boxGeometry args={[1.85, 0.34, 0.03]} />
              </mesh>
              <mesh position={[0, 0.04, -0.59]} material={materials.systems.mechanics.accent}>
                <boxGeometry args={[1.85, 0.34, 0.03]} />
              </mesh>

              {/* Twin circular fan shrouds + rotating multi-blade fans */}
              {[-0.55, 0.55].map((fx, fIdx) => {
                const refIndex = cIdx * 2 + fIdx;
                return (
                  <group key={`${chiller.id}-fan-${fIdx}`} position={[fx, 0.48, 0]}>
                    {/* Cylindrical fan shroud */}
                    <mesh material={materials.systems.mechanics.body}>
                      <cylinderGeometry args={[0.38, 0.4, 0.14, 20, 1, true]} />
                    </mesh>
                    {/* Glowing cyan rim ring */}
                    <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
                      <torusGeometry args={[0.38, 0.028, 10, 24]} />
                    </mesh>
                    {/* Rotating 4-blade impeller */}
                    <group
                      ref={(el) => {
                        fanBladeRefs.current[refIndex] = el;
                      }}
                    >
                      <mesh material={materials.systems.mechanics.accent}>
                        <cylinderGeometry args={[0.08, 0.08, 0.09, 12]} />
                      </mesh>
                      <mesh material={materials.systems.mechanics.accent}>
                        <boxGeometry args={[0.64, 0.025, 0.09]} />
                      </mesh>
                      <mesh rotation={[0, Math.PI / 2, 0]} material={materials.systems.mechanics.accent}>
                        <boxGeometry args={[0.64, 0.025, 0.09]} />
                      </mesh>
                    </group>
                  </group>
                );
              })}
            </group>
          ))}

          {/* Chilled-water roof manifold connecting chillers to vertical riser */}
          <mesh position={[1.45, 7.12, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={materials.systems.mechanics.accent}>
            <cylinderGeometry args={[0.075, 0.075, 2.35, 14]} />
          </mesh>

          {/* AHU / ПВУ (Air Handling Unit) on west side of roof */}
          <group position={[-2.15, 7.36, -0.45]}>
            <mesh castShadow material={materials.systems.mechanics.body}>
              <boxGeometry args={[1.95, 0.88, 1.38]} />
              <Edges
                threshold={15}
                color={SYSTEM_COLORS.mechanics}
                transparent
                opacity={systemEdgeOpacity('mechanics')}
                lineWidth={systemEdgeWidth('mechanics')}
              />
            </mesh>
            {/* Supply intake duct plenum */}
            <mesh position={[1.18, -0.05, 0]} material={materials.systems.mechanics.accent}>
              <boxGeometry args={[0.45, 0.48, 0.62]} />
            </mesh>
            {/* Intake louver face */}
            <mesh position={[-0.99, 0.04, 0]} material={materials.systems.mechanics.accent}>
              <boxGeometry args={[0.04, 0.46, 0.96]} />
            </mesh>
          </group>
        </group>

        {/* --- AUTOMATION (#10B981): Rooftop BMS Telemetry Beacon & Bus --- */}
        <group name="system-automation-roof">
          <mesh position={[0, 8.05, 0]} material={materials.systems.automation.accent}>
            <cylinderGeometry args={[0.05, 0.08, 0.36, 12]} />
          </mesh>
          <mesh position={[0.72, 7.1, -0.45]} material={materials.systems.automation.accent}>
            <boxGeometry args={[1.4, 0.045, 0.045]} />
          </mesh>
          <mesh position={[-0.85, 7.1, -0.45]} material={materials.systems.automation.accent}>
            <boxGeometry args={[1.6, 0.045, 0.045]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
