import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getVisibleSystems, type PoiTelemetry, type SystemDefinition } from '../../data/systems';
import { useTwin } from './TwinContext';
import { getExplodedOffsetForY } from './types';
import { prefersReducedMotion, subscribeReducedMotion } from './webgl';

interface PoiEntry {
  system: SystemDefinition;
  poi: PoiTelemetry;
  isPrimary: boolean;
}

function AnimatedPoiNode({
  entry,
  exploded,
  reducedMotionRef,
  onSelect,
}: {
  entry: PoiEntry;
  exploded: boolean;
  reducedMotionRef: React.RefObject<boolean>;
  onSelect: (slug: SystemDefinition['slug']) => void;
}) {
  const { system, poi, isPrimary } = entry;
  const [x, baseY, z] = poi.position;
  const groupRef = useRef<THREE.Group>(null);
  const initialY = (exploded ? baseY + getExplodedOffsetForY(baseY) : baseY) + 0.35;

  useFrame((state, rawDelta) => {
    if (!groupRef.current) return;
    const targetY = (exploded ? baseY + getExplodedOffsetForY(baseY) : baseY) + 0.35;
    const delta = Math.min(rawDelta, 0.1);
    const alpha = reducedMotionRef.current ? 1 : 1 - Math.exp(-6.5 * delta);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, alpha);
    if (Math.abs(groupRef.current.position.y - targetY) > 0.005) {
      state.invalidate();
    }
  });

  return (
    <group ref={groupRef} position={[x, initialY, z]}>
      <Html center distanceFactor={15} zIndexRange={[20, 0]}>
        {isPrimary ? (
          <div
            className="hud-glass pointer-events-none hidden sm:block select-none rounded-[4px] px-2.5 py-1.5 shadow-lg whitespace-nowrap"
            style={{
              borderColor: `${system.color}88`,
              boxShadow: `0 8px 24px rgba(0, 0, 0, 0.45), 0 0 0 1px ${system.color}22`,
            }}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{
                  backgroundColor: system.color,
                  boxShadow: `0 0 8px ${system.color}`,
                }}
                aria-hidden="true"
              />
              <span>{poi.label}</span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-[13px] font-semibold text-[#F1F5F9]">{poi.metric}</span>
              <span className="text-[10px] text-[#94A3B8]">{poi.unit}</span>
              <span
                className="ml-1.5 rounded-[2px] px-1 py-0.5 text-[9px] uppercase tracking-wider"
                style={{
                  backgroundColor: `${system.color}22`,
                  color: system.color,
                }}
              >
                {poi.status === 'active' ? 'АКТИВ' : 'НОРМА'}
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(system.slug)}
            className="hud-glass pointer-events-auto hidden sm:flex items-center gap-1.5 rounded-[4px] px-2 py-1 text-left transition-colors hover:bg-[#18202B]/90 cursor-pointer whitespace-nowrap"
            style={{ borderColor: `${system.color}66` }}
            aria-label={`Перейти к системе: ${system.shortName} (${poi.metric} ${poi.unit})`}
          >
            <span
              className="inline-block h-2 w-2 rounded-full shrink-0"
              style={{
                backgroundColor: system.color,
                boxShadow: `0 0 6px ${system.color}`,
              }}
              aria-hidden="true"
            />
            <span className="text-[10px] font-medium text-[#F1F5F9]">{system.shortName}</span>
            <span className="font-mono text-[10px] tabular-nums text-[#94A3B8]">
              {poi.metric} {poi.unit}
            </span>
          </button>
        )}
      </Html>
    </group>
  );
}

export function PoiMarkers() {
  const { activeSystem, viewMode, setActiveSystem } = useTwin();
  const invalidate = useThree((state) => state.invalidate);
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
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
  }, [activeSystem, viewMode, invalidate]);

  const markers = useMemo<PoiEntry[]>(() => {
    if (activeSystem) {
      const match = visibleSystems.find((sys) => sys.slug === activeSystem);
      if (!match) return [];
      return match.poiTelemetry.map((poi) => ({
        system: match,
        poi,
        isPrimary: true,
      }));
    }

    return visibleSystems
      .filter((sys) => sys.poiTelemetry.length > 0)
      .map((sys) => ({
        system: sys,
        poi: sys.poiTelemetry[0],
        isPrimary: false,
      }));
  }, [activeSystem, visibleSystems]);

  return (
    <group name="poi-markers">
      {markers.map((entry) => (
        <AnimatedPoiNode
          key={entry.poi.id}
          entry={entry}
          exploded={viewMode === 'exploded'}
          reducedMotionRef={reducedMotionRef}
          onSelect={setActiveSystem}
        />
      ))}
    </group>
  );
}
