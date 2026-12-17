import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getVisibleSystems, type PoiTelemetry, type SystemDefinition } from '../../data/systems';
import { useTwin } from './TwinContext';
import {
  getExplodedOffsetForY,
  type PoiOverlayHandle,
  type ProjectedPoiItem,
} from './types';
import { prefersReducedMotion, subscribeReducedMotion } from './webgl';

interface PoiProjectionTarget {
  id: string;
  slug: SystemDefinition['slug'];
  position: readonly [number, number, number];
}

export interface PoiProjectorProps {
  overlayHandleRef: RefObject<PoiOverlayHandle | null>;
}

export function PoiProjector({ overlayHandleRef }: PoiProjectorProps) {
  const { activeSystem, viewMode } = useTwin();
  const { size, invalidate } = useThree();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  const reducedMotionRef = useRef<boolean>(prefersReducedMotion());
  const animatedYRef = useRef<Map<string, number>>(new Map());

  // Reusable math objects to ensure zero per-frame allocations
  const worldVecRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const viewVecRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const ndcVecRef = useRef<THREE.Vector3>(new THREE.Vector3());

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion();
    return subscribeReducedMotion((reduced) => {
      reducedMotionRef.current = reduced;
      invalidate();
    });
  }, [invalidate]);

  const targets = useMemo<PoiProjectionTarget[]>(() => {
    if (activeSystem) {
      const match = visibleSystems.find((sys) => sys.slug === activeSystem);
      if (!match) return [];
      return match.poiTelemetry.map((poi: PoiTelemetry) => ({
        id: poi.id,
        slug: match.slug,
        position: poi.position,
      }));
    }

    return visibleSystems
      .filter((sys) => sys.poiTelemetry.length > 0)
      .map((sys) => ({
        id: sys.poiTelemetry[0].id,
        slug: sys.slug,
        position: sys.poiTelemetry[0].position,
      }));
  }, [activeSystem, visibleSystems]);

  useEffect(() => {
    invalidate();
  }, [activeSystem, viewMode, size.width, size.height, invalidate]);

  useEffect(() => {
    const handleRef = overlayHandleRef;
    return () => {
      handleRef.current?.clear();
    };
  }, [overlayHandleRef]);

  useFrame((state, rawDelta) => {
    const overlay = overlayHandleRef.current;
    if (!overlay || targets.length === 0) return;

    const { camera, size: viewportSize } = state;
    if (viewportSize.width <= 0 || viewportSize.height <= 0) return;

    const exploded = viewMode === 'exploded';
    const delta = Math.min(rawDelta, 0.1);
    const alpha = reducedMotionRef.current ? 1 : 1 - Math.exp(-6.5 * delta);

    const worldVec = worldVecRef.current;
    const viewVec = viewVecRef.current;
    const ndcVec = ndcVecRef.current;

    const projected: ProjectedPoiItem[] = new Array(targets.length);
    let stillMoving = false;

    for (let i = 0; i < targets.length; i += 1) {
      const target = targets[i];
      const [x, baseY, z] = target.position;
      const desiredY = (exploded ? baseY + getExplodedOffsetForY(baseY) : baseY) + 0.35;

      let currentY = animatedYRef.current.get(target.id);
      if (currentY === undefined) {
        currentY = desiredY;
      } else {
        currentY = THREE.MathUtils.lerp(currentY, desiredY, alpha);
      }

      if (Math.abs(currentY - desiredY) > 0.005) {
        stillMoving = true;
      } else {
        currentY = desiredY;
      }
      animatedYRef.current.set(target.id, currentY);

      worldVec.set(x, currentY, z);
      viewVec.copy(worldVec).applyMatrix4(camera.matrixWorldInverse);
      const inFront = viewVec.z < -0.15;

      ndcVec.copy(worldVec).project(camera);
      const visible =
        inFront &&
        ndcVec.z >= -1 &&
        ndcVec.z <= 1 &&
        Number.isFinite(ndcVec.x) &&
        Number.isFinite(ndcVec.y);

      const anchorX = (ndcVec.x * 0.5 + 0.5) * viewportSize.width;
      const anchorY = (-ndcVec.y * 0.5 + 0.5) * viewportSize.height;

      projected[i] = {
        id: target.id,
        slug: target.slug,
        anchorX,
        anchorY,
        visible,
        depth: -viewVec.z,
      };
    }

    overlay.update(projected, viewportSize.width, viewportSize.height);

    if (stillMoving) {
      state.invalidate();
    }
  });

  return null;
}
