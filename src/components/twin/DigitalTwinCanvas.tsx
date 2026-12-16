import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { BuildingModel } from './BuildingModel';
import { CameraRig } from './CameraRig';
import { PoiMarkers } from './PoiMarkers';

export interface DigitalTwinCanvasProps {
  isPaused: boolean;
  isInteractive: boolean;
  reducedMotion?: boolean;
  onContextLost: () => void;
}

export default function DigitalTwinCanvas({
  isPaused,
  isInteractive,
  reducedMotion = false,
  onContextLost,
}: DigitalTwinCanvasProps) {
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const onContextLostRef = useRef(onContextLost);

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
      camera={{ position: [14, 11, 14], fov: 36, near: 0.1, far: 100 }}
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
      <color attach="background" args={['#0A0D12']} />
      <fog attach="fog" args={['#0A0D12', 24, 52]} />

      {/* Planpoint ArchViz Studio Lighting Rig */}
      <hemisphereLight args={['#CBD5E1', '#0F172A', 0.65]} />

      {/* Primary architectural studio key light */}
      <directionalLight
        position={[14, 22, 16]}
        intensity={2.15}
        color="#F8FAFC"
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
      <directionalLight position={[-15, 14, -14]} intensity={1.25} color="#38BDF8" />

      {/* Subtle warm under-fill bounce light */}
      <directionalLight position={[6, -6, -10]} intensity={0.45} color="#94A3B8" />

      <BuildingModel />
      <CameraRig interactive={isInteractive} />
      <PoiMarkers />
    </Canvas>
  );
}
