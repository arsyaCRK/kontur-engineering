import { useEffect, useRef, type ComponentRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getSystemBySlug } from '../../data/systems';
import { useTwin, useTwinCameraRevision } from './TwinContext';
import { prefersReducedMotion, subscribeReducedMotion } from './webgl';

const DEFAULT_HERO_POSITION = new THREE.Vector3(13.6, 10.6, 13.8);
const DEFAULT_HERO_TARGET = new THREE.Vector3(0, 2.7, 0);
const EXPLODED_HERO_POSITION = new THREE.Vector3(18.2, 14.4, 18.2);
const EXPLODED_HERO_TARGET = new THREE.Vector3(0, 3.65, 0);

type OrbitControlsHandle = ComponentRef<typeof OrbitControls>;

export interface CameraRigProps {
  interactive?: boolean;
}

export function CameraRig({ interactive = true }: CameraRigProps) {
  const { activeSystem, viewMode } = useTwin();
  const cameraRevision = useTwinCameraRevision();
  const { camera, gl, invalidate, size } = useThree();
  const isNarrowCanvas = size.width < 640;

  const controlsRef = useRef<OrbitControlsHandle>(null);
  const desiredPosRef = useRef<THREE.Vector3>(DEFAULT_HERO_POSITION.clone());
  const desiredTargetRef = useRef<THREE.Vector3>(DEFAULT_HERO_TARGET.clone());
  const isTransitioningRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion());

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion();
    return subscribeReducedMotion((reduced) => {
      reducedMotionRef.current = reduced;
      invalidate();
    });
  }, [invalidate]);

  // Override OrbitControls.connect()'s inline touchAction='none' when scroll-locked on mobile
  useEffect(() => {
    const touchAction = interactive ? 'none' : 'pan-y';
    const pointerEvents = interactive ? 'auto' : 'none';

    gl.domElement.style.touchAction = touchAction;
    gl.domElement.style.pointerEvents = pointerEvents;

    const controlsDom = controlsRef.current?.domElement;
    if (controlsDom) {
      controlsDom.style.touchAction = touchAction;
      controlsDom.style.pointerEvents = pointerEvents;
    }
  }, [interactive, gl]);

  // Recompute target camera preset whenever activeSystem, resetView, viewMode, or viewport width changes
  useEffect(() => {
    const system = activeSystem ? getSystemBySlug(activeSystem) : undefined;
    const isExploded = viewMode === 'exploded';
    const explodeLift = isExploded ? 1.1 : 0;
    // Tighter mobile framing (1.04x) keeps the building large, crisp, and central on phones
    const distanceScale = isNarrowCanvas ? 1.04 : 1;

    if (system) {
      const [px, py, pz] = system.cameraPreset.position;
      const [tx, ty, tz] = system.cameraPreset.target;
      const target = new THREE.Vector3(tx, ty + explodeLift * 0.45, tz);
      const pos = new THREE.Vector3(px, py + explodeLift * 0.55, pz);
      const offset = pos.sub(target).multiplyScalar(distanceScale * (isExploded ? 1.1 : 1));
      desiredTargetRef.current.copy(target);
      desiredPosRef.current.copy(target).add(offset);
    } else if (isExploded) {
      const target = EXPLODED_HERO_TARGET.clone();
      const offset = EXPLODED_HERO_POSITION.clone().sub(target).multiplyScalar(distanceScale);
      desiredTargetRef.current.copy(target);
      desiredPosRef.current.copy(target).add(offset);
    } else {
      const target = DEFAULT_HERO_TARGET.clone();
      const offset = DEFAULT_HERO_POSITION.clone().sub(target).multiplyScalar(distanceScale);
      desiredTargetRef.current.copy(target);
      desiredPosRef.current.copy(target).add(offset);
    }

    if (reducedMotionRef.current) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      isTransitioningRef.current = false;
      invalidate();
      return;
    }

    isTransitioningRef.current = true;
    invalidate();
  }, [activeSystem, cameraRevision, viewMode, isNarrowCanvas, camera, invalidate]);

  useFrame((state, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isTransitioningRef.current) {
      const delta = Math.min(rawDelta, 0.1);
      // Frame-rate independent silky 0.06 lerp per 60fps tick
      const alpha = reducedMotionRef.current ? 1 : 1 - Math.pow(1 - 0.06, delta * 60);

      camera.position.lerp(desiredPosRef.current, alpha);
      controls.target.lerp(desiredTargetRef.current, alpha);

      const posDone = camera.position.distanceTo(desiredPosRef.current) < 0.035;
      const targetDone = controls.target.distanceTo(desiredTargetRef.current) < 0.035;
      if (posDone && targetDone) {
        camera.position.copy(desiredPosRef.current);
        controls.target.copy(desiredTargetRef.current);
        isTransitioningRef.current = false;
      } else {
        state.invalidate();
      }
    }

    // Drei's OrbitControls already calls controls.update() when enabled; avoid double-damping
    if (!controls.enabled) {
      controls.update();
    }
  });

  const handleUserInteractionStart = () => {
    // Stop scripted camera flight immediately so OrbitControls never fights manual orbit/zoom
    isTransitioningRef.current = false;
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={interactive}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={6.2}
      maxDistance={34}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.05}
      target={[DEFAULT_HERO_TARGET.x, DEFAULT_HERO_TARGET.y, DEFAULT_HERO_TARGET.z]}
      onStart={handleUserInteractionStart}
    />
  );
}
