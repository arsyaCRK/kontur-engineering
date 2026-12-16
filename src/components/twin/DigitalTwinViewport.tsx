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
import { SchematicFallback } from './SchematicFallback';
import { useTwin } from './TwinContext';
import { TwinHud } from './TwinHud';
import type { DigitalTwinViewportProps } from './types';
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
  const wasSystemRouteRef = useRef<boolean>(false);
  const prevSlugRef = useRef<SystemSlug | null>(null);

  // Check WebGL2 once on mount; never load Three.js if unavailable
  const [webglAvailable] = useState<boolean>(() => isWebGL2Available());
  const [hasEverBeenActive, setHasEverBeenActive] = useState<boolean>(mode !== 'paused');
  const [hasContextLost, setHasContextLost] = useState<boolean>(false);
  const [hasRenderError, setHasRenderError] = useState<boolean>(false);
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
  }, []);

  const handleRenderError = useCallback(() => {
    setHasRenderError(true);
  }, []);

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

  const heightClass =
    mode === 'hero'
      ? 'h-[430px] sm:h-[500px] lg:h-[58vh] lg:min-h-[480px] lg:max-h-[580px]'
      : 'h-[400px] sm:h-[460px] lg:h-[500px]';

  return (
    <section
      ref={containerRef}
      data-testid="digital-twin-viewport"
      data-mode={mode}
      data-frameloop={frameloopMode}
      aria-label="Интерактивная 3D-модель инженерных систем здания"
      aria-hidden={mode === 'paused' ? 'true' : undefined}
      style={{
        touchAction: isNarrowViewport && touchOrbitEnabled ? 'none' : 'pan-y',
      }}
      className={`relative w-full overflow-hidden border-b border-[#263040] bg-[#0A0D12] ${heightClass} ${
        mode === 'paused' ? 'hidden' : 'block'
      }`}
    >
      {/* 3D WebGL2 Canvas (lazy-loaded on first active entry, persisted across route transitions) */}
      {shouldMountCanvas ? (
        <div
          data-testid="twin-canvas-host"
          className={`h-full w-full ${isCanvasInteractive ? 'pointer-events-auto' : 'pointer-events-none'}`}
        >
          <TwinCanvasErrorBoundary
            onError={handleRenderError}
            fallback={<SchematicFallback reason="error" />}
          >
            <Suspense fallback={<SchematicFallback reason="loading" />}>
              <LazyDigitalTwinCanvas
                isPaused={isPaused}
                isInteractive={isCanvasInteractive}
                reducedMotion={reducedMotion}
                onContextLost={handleContextLost}
              />
            </Suspense>
          </TwinCanvasErrorBoundary>
        </div>
      ) : (
        hasEverBeenActive && <SchematicFallback reason={fallbackReason} />
      )}

      {/* Frosted Planpoint HUD Overlay */}
      {mode !== 'paused' && (
        <TwinHud
          mode={mode}
          isFallback={shouldUseFallback}
          showTouchOrbitToggle={isNarrowViewport}
          touchOrbitEnabled={touchOrbitEnabled}
          onToggleTouchOrbit={handleToggleTouchOrbit}
        />
      )}
    </section>
  );
}
