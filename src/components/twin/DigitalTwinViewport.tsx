import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import { PoiOverlay } from './PoiOverlay';
import { SchematicFallback } from './SchematicFallback';
import { useTwin } from './TwinContext';
import { TwinHudBottomDock, TwinHudTopBar } from './TwinHud';
import type { DigitalTwinViewportProps, PoiOverlayHandle } from './types';
import {
  isWebGL2Available,
  prefersReducedMotion,
  subscribeReducedMotion,
} from './webgl';

const LazyDigitalTwinCanvas = lazy(() => import('./DigitalTwinCanvas'));

interface ErrorBoundaryProps {
  children: ReactNode;
  onError: () => void;
  fallback: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class TwinCanvasErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    this.props.onError();
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function getIsNarrowViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(max-width: 767px)').matches;
}

export function DigitalTwinViewport({
  mode,
  routeSystemSlug = null,
}: DigitalTwinViewportProps) {
  const { setActiveSystem, resetView } = useTwin();

  const containerRef = useRef<HTMLDivElement>(null);
  const poiOverlayRef = useRef<PoiOverlayHandle | null>(null);
  const wasSystemRouteRef = useRef<boolean>(false);
  const prevSlugRef = useRef<SystemSlug | null>(null);

  // Check WebGL2 once on mount; never load Three.js if unavailable
  const [webglAvailable] = useState<boolean>(() => isWebGL2Available());
  const [hasEverBeenActive, setHasEverBeenActive] = useState<boolean>(mode !== 'paused');
  const [hasContextLost, setHasContextLost] = useState<boolean>(false);
  const [hasRenderError, setHasRenderError] = useState<boolean>(false);
  const [is3DReady, setIs3DReady] = useState<boolean>(false);
  const [keep2DOverlay, setKeep2DOverlay] = useState<boolean>(true);
  const [isInViewport, setIsInViewport] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => prefersReducedMotion());
  const [isNarrowViewport, setIsNarrowViewport] = useState<boolean>(() => getIsNarrowViewport());
  const [touchOrbitEnabled, setTouchOrbitEnabled] = useState<boolean>(false);

  // Track prefers-reduced-motion reactively to switch Canvas to frameloop="demand"
  useEffect(() => {
    setReducedMotion(prefersReducedMotion());
    return subscribeReducedMotion(setReducedMotion);
  }, []);

  // Lazy activation guard: do not even fetch DigitalTwinCanvas until mode !== 'paused'
  useEffect(() => {
    if (mode !== 'paused' && !hasEverBeenActive) {
      setHasEverBeenActive(true);
    }
  }, [mode, hasEverBeenActive]);

  // Sync routeSystemSlug into TwinContext when navigating between hero and system detail pages
  useEffect(() => {
    const prevSlug = prevSlugRef.current;

    if (mode === 'system' && routeSystemSlug && isSystemEnabled(routeSystemSlug)) {
      if (!wasSystemRouteRef.current || prevSlug !== routeSystemSlug) {
        setActiveSystem(routeSystemSlug);
      }
      wasSystemRouteRef.current = true;
      prevSlugRef.current = routeSystemSlug;
    } else if (mode === 'hero' && wasSystemRouteRef.current) {
      resetView();
      wasSystemRouteRef.current = false;
      prevSlugRef.current = null;
    }
  }, [mode, routeSystemSlug, setActiveSystem, resetView]);

  // Track narrow touch viewports (< 768px) to keep vertical page scroll free by default
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia('(max-width: 767px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsNarrowViewport(event.matches);
      if (!event.matches) {
        setTouchOrbitEnabled(false);
      }
    };
    setIsNarrowViewport(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    mql.addListener(handleChange);
    return () => mql.removeListener(handleChange);
  }, []);

  // Pause WebGL frameloop automatically when scrolled out of view
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const handleContextLost = useCallback(() => {
    setHasContextLost(true);
    setIs3DReady(false);
    setKeep2DOverlay(true);
  }, []);

  const handleRenderError = useCallback(() => {
    setHasRenderError(true);
    setIs3DReady(false);
    setKeep2DOverlay(true);
  }, []);

  const handle3DReady = useCallback(() => {
    setIs3DReady(true);
  }, []);

  // Unmount the 2D loading blueprint layer once the smooth crossfade/morph into 3D finishes
  useEffect(() => {
    if (!is3DReady) return;
    if (reducedMotion) {
      setKeep2DOverlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setKeep2DOverlay(false);
    }, 780);
    return () => window.clearTimeout(timer);
  }, [is3DReady, reducedMotion]);

  const handleToggleTouchOrbit = useCallback(() => {
    setTouchOrbitEnabled((prev) => !prev);
  }, []);

  const isPaused = mode === 'paused' || !isInViewport;
  const frameloopMode = isPaused ? 'never' : reducedMotion ? 'demand' : 'always';
  const shouldUseFallback = !webglAvailable || hasContextLost || hasRenderError;
  const shouldMountCanvas = hasEverBeenActive && !shouldUseFallback;
  const isCanvasInteractive = !isNarrowViewport || touchOrbitEnabled;

  const fallbackReason = hasRenderError
    ? 'error'
    : hasContextLost
      ? 'context-lost'
      : 'no-webgl';

  const modeLayoutClass =
    mode === 'paused'
      ? 'h-0 min-h-0 max-h-0 opacity-0 pointer-events-none overflow-hidden border-b-0'
      : 'flex flex-col md:block md:h-[68vh] lg:h-[78vh] lg:min-h-[640px] lg:max-h-[820px] opacity-100 border-b border-[var(--border-subtle)]';

  return (
    <section
      ref={containerRef}
      data-testid="digital-twin-viewport"
      data-mode={mode}
      data-frameloop={frameloopMode}
      data-3d-ready={shouldMountCanvas ? String(is3DReady) : 'fallback'}
      aria-label="Интерактивная 3D-модель инженерных систем здания"
      aria-hidden={mode === 'paused' ? 'true' : undefined}
      className={`relative w-full overflow-hidden bg-[var(--bg-canvas)] transition-[height,max-height,min-height,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${modeLayoutClass}`}
    >
      {/* Dedicated 3D Stage Box: touchAction='none' applies ONLY to the 3D stage box when orbit is enabled — never blocking vertical scroll on the telemetry card below */}
      <div
        data-testid="twin-stage-box"
        style={{
          touchAction: isNarrowViewport && touchOrbitEnabled ? 'none' : 'pan-y',
        }}
        className={
          mode === 'paused'
            ? 'relative h-0 w-full overflow-hidden'
            : 'relative h-[58svh] min-h-[440px] max-h-[580px] w-full overflow-hidden md:h-full md:min-h-0 md:max-h-none'
        }
      >
        {/* 3D WebGL2 Canvas (lazy-loaded on first active entry, persisted across route transitions) */}
        {shouldMountCanvas ? (
          <>
            <div
              data-testid="twin-canvas-host"
              className={`kontur-3d-reveal h-full w-full ${
                isCanvasInteractive ? 'pointer-events-auto' : 'pointer-events-none'
              } ${
                is3DReady
                  ? 'opacity-100 scale-100 blur-0'
                  : 'opacity-0 scale-[0.965] blur-[3px]'
              }`}
            >
              <TwinCanvasErrorBoundary
                onError={handleRenderError}
                fallback={<SchematicFallback reason="error" />}
              >
                <Suspense fallback={null}>
                  <LazyDigitalTwinCanvas
                    isPaused={isPaused}
                    isInteractive={isCanvasInteractive}
                    reducedMotion={reducedMotion}
                    onContextLost={handleContextLost}
                    onReady={handle3DReady}
                    poiOverlayRef={poiOverlayRef}
                  />
                </Suspense>
              </TwinCanvasErrorBoundary>
            </div>

            {/* 2D Blueprint Overlay that smoothly crossfades & morphs out once 3D renders its first frames */}
            {keep2DOverlay && (
              <div
                data-testid="twin-2d-transition-layer"
                aria-hidden={is3DReady ? 'true' : undefined}
                className={`kontur-2d-morph absolute inset-0 z-10 ${
                  is3DReady
                    ? 'pointer-events-none opacity-0 scale-[1.045] blur-[6px]'
                    : 'opacity-100 scale-100 blur-0'
                }`}
              >
                <SchematicFallback reason="loading" />
              </div>
            )}
          </>
        ) : (
          hasEverBeenActive && <SchematicFallback reason={fallbackReason} />
        )}

        {/* Zero-Overlap Screen-Space POI Overlay with SVG Leader Lines (fades in smoothly after 3D is ready) */}
        {shouldMountCanvas && mode !== 'paused' && (
          <div
            className={`pointer-events-none absolute inset-0 transition-opacity duration-500 delay-150 ${
              is3DReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <PoiOverlay overlayHandleRef={poiOverlayRef} />
          </div>
        )}

        {/* Top Bar HUD (view modes + orbit toggle) */}
        {mode !== 'paused' && (
          <TwinHudTopBar
            isFallback={shouldUseFallback}
            showTouchOrbitToggle={isNarrowViewport}
            touchOrbitEnabled={touchOrbitEnabled}
            onToggleTouchOrbit={handleToggleTouchOrbit}
          />
        )}
      </div>

      {/* Bottom Dock: below 3D stage on mobile (< md), floating frosted overlay on md+ */}
      {mode !== 'paused' && <TwinHudBottomDock mode={mode} />}
    </section>
  );
}
