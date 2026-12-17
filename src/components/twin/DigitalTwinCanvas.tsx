import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemeMode } from '../../context/ThemeContext';
import { BuildingModel } from './BuildingModel';
import { CameraRig } from './CameraRig';
import { PoiProjector } from './PoiProjector';
import { TWIN_THEME_PALETTES, useSafeTheme } from './theme';
import type { PoiOverlayHandle } from './types';

export interface DigitalTwinCanvasProps {
  isPaused: boolean;
  isInteractive: boolean;
  reducedMotion?: boolean;
  onContextLost: () => void;
  onReady?: () => void;
  poiOverlayRef?: RefObject<PoiOverlayHandle | null>;
}

/**
 * Waits for the first two rendered WebGL frames (ensuring GPU shaders & ContactShadows bake
 * are complete) before signalling DigitalTwinViewport to crossfade from 2D blueprint to 3D.
 */
function SceneReadySignal({ onReady }: { onReady?: () => void }) {
  const framesRef = useRef(0);
  const firedRef = useRef(false);
  const onReadyRef = useRef(onReady);
  const { invalidate } = useThree();

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    // Ensure at least two frames render even when frameloop="demand" (reduced motion)
    invalidate();
  }, [invalidate]);

  useFrame((state) => {
    if (firedRef.current) return;
    framesRef.current += 1;
    if (framesRef.current >= 2) {
      firedRef.current = true;
      onReadyRef.current?.();
    } else {
      state.invalidate();
    }
  });

  return null;
}

function colorDistSq(a: THREE.Color, b: THREE.Color): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

function SceneThemeController({
  theme,
  reducedMotion,
}: {
  theme: ThemeMode;
  reducedMotion: boolean;
}) {
  const { scene, invalidate } = useThree();

  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);

  const initialPalette = TWIN_THEME_PALETTES[theme];

  const bgColorRef = useRef<THREE.Color>(new THREE.Color(initialPalette.background));
  const fogRef = useRef<THREE.Fog>(new THREE.Fog(initialPalette.fog, 25, 54));

  const targets = useMemo(() => {
    const p = TWIN_THEME_PALETTES[theme];
    return {
      background: new THREE.Color(p.background),
      fog: new THREE.Color(p.fog),
      hemiSky: new THREE.Color(p.hemiSky),
      hemiGround: new THREE.Color(p.hemiGround),
      hemiIntensity: p.hemiIntensity,
      keyColor: new THREE.Color(p.keyColor),
      keyIntensity: p.keyIntensity,
      rimColor: new THREE.Color(p.rimColor),
      rimIntensity: p.rimIntensity,
      fillColor: new THREE.Color(p.fillColor),
      fillIntensity: p.fillIntensity,
    };
  }, [theme]);

  useEffect(() => {
    scene.background = bgColorRef.current;
    scene.fog = fogRef.current;
    invalidate();
  }, [scene, invalidate]);

  useEffect(() => {
    invalidate();
  }, [theme, reducedMotion, invalidate]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const alpha = reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta);
    let animating = false;

    const lerpColor = (current: THREE.Color, target: THREE.Color) => {
      if (colorDistSq(current, target) > 0.00001) {
        current.lerp(target, alpha);
        if (colorDistSq(current, target) <= 0.00001) {
          current.copy(target);
        } else {
          animating = true;
        }
      }
    };

    const lerpScalar = (current: number, target: number): number => {
      if (Math.abs(current - target) > 0.002) {
        const next = THREE.MathUtils.lerp(current, target, alpha);
        if (Math.abs(next - target) <= 0.002) {
          return target;
        }
        animating = true;
        return next;
      }
      return target;
    };

    lerpColor(bgColorRef.current, targets.background);
    lerpColor(fogRef.current.color, targets.fog);

    if (hemiRef.current) {
      lerpColor(hemiRef.current.color, targets.hemiSky);
      lerpColor(hemiRef.current.groundColor, targets.hemiGround);
      hemiRef.current.intensity = lerpScalar(hemiRef.current.intensity, targets.hemiIntensity);
    }

    if (keyRef.current) {
      lerpColor(keyRef.current.color, targets.keyColor);
      keyRef.current.intensity = lerpScalar(keyRef.current.intensity, targets.keyIntensity);
    }

    if (rimRef.current) {
      lerpColor(rimRef.current.color, targets.rimColor);
      rimRef.current.intensity = lerpScalar(rimRef.current.intensity, targets.rimIntensity);
    }

    if (fillRef.current) {
      lerpColor(fillRef.current.color, targets.fillColor);
      fillRef.current.intensity = lerpScalar(fillRef.current.intensity, targets.fillIntensity);
    }

    if (animating) {
      state.invalidate();
    }
  });

  return (
    <>
      {/* Planpoint ArchViz Studio Lighting Rig */}
      <hemisphereLight
        ref={hemiRef}
        args={[initialPalette.hemiSky, initialPalette.hemiGround, initialPalette.hemiIntensity]}
      />

      {/* Primary architectural studio / daylight key light */}
      <directionalLight
        ref={keyRef}
        position={[14, 22, 16]}
        intensity={initialPalette.keyIntensity}
        color={initialPalette.keyColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={48}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={14}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />

      {/* Crisp cool architectural rim light for sculptural slab & facade definition */}
      <directionalLight
        ref={rimRef}
        position={[-15, 14, -14]}
        intensity={initialPalette.rimIntensity}
        color={initialPalette.rimColor}
      />

      {/* Subtle architectural bounce fill light */}
      <directionalLight
        ref={fillRef}
        position={[6, -6, -10]}
        intensity={initialPalette.fillIntensity}
        color={initialPalette.fillColor}
      />
    </>
  );
}

export default function DigitalTwinCanvas({
  isPaused,
  isInteractive,
  reducedMotion = false,
  onContextLost,
  onReady,
  poiOverlayRef,
}: DigitalTwinCanvasProps) {
  const theme = useSafeTheme();
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const onContextLostRef = useRef(onContextLost);
  const fallbackOverlayRef = useRef<PoiOverlayHandle | null>(null);
  const resolvedOverlayRef = poiOverlayRef ?? fallbackOverlayRef;

  useEffect(() => {
    onContextLostRef.current = onContextLost;
  }, [onContextLost]);

  // StrictMode-safe webglcontextlost listener attached/detached in a single effect
  useEffect(() => {
    if (!canvasEl) return;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onContextLostRef.current();
    };

    canvasEl.addEventListener('webglcontextlost', handleContextLost, false);
    return () => {
      canvasEl.removeEventListener('webglcontextlost', handleContextLost, false);
    };
  }, [canvasEl]);

  const frameloop = isPaused ? 'never' : reducedMotion ? 'demand' : 'always';

  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      frameloop={frameloop}
      camera={{ position: [16.2, 12.8, 16.4], fov: 36, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{
        pointerEvents: isInteractive ? 'auto' : 'none',
        touchAction: isInteractive ? 'none' : 'pan-y',
      }}
      onCreated={({ gl }) => {
        setCanvasEl(gl.domElement);
      }}
      className="h-full w-full block"
    >
      <SceneThemeController theme={theme} reducedMotion={reducedMotion} />
      <BuildingModel theme={theme} />
      <CameraRig interactive={isInteractive} />
      <PoiProjector overlayHandleRef={resolvedOverlayRef} />
      <SceneReadySignal onReady={onReady} />
    </Canvas>
  );
}
