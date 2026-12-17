import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { getVisibleSystems, type PoiTelemetry, type SystemDefinition } from '../../data/systems';
import { getReadableSystemColor, useSafeTheme } from './theme';
import { useTwin } from './TwinContext';
import { TwinSystemIcon } from './TwinSystemIcon';
import type { PoiOverlayHandle, ProjectedPoiItem } from './types';
import { prefersReducedMotion, subscribeReducedMotion } from './webgl';

interface PoiBadgeEntry {
  id: string;
  system: SystemDefinition;
  poi: PoiTelemetry;
  isPrimary: boolean;
  shortCode: string;
}

interface LayoutBox {
  id: string;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const MIN_GAP = 10;
const SOLVER_ITERATIONS = 10;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

function getShortCode(code: string): string {
  const parts = code.split('-');
  return parts[1] ?? code.slice(0, 3);
}

/**
 * Pure 2D AABB collision-avoidance solver + safe-bounds clamp.
 * Runs imperatively at 60 FPS with zero React re-renders.
 */
function resolvePoiLayout(
  boxes: LayoutBox[],
  safeLeft: number,
  safeTop: number,
  safeRight: number,
  safeBottom: number,
  obstacle?: { x: number; y: number; w: number; h: number } | null,
): void {
  const count = boxes.length;
  if (count === 0) return;

  const clampBox = (b: LayoutBox) => {
    b.x = clamp(b.x, safeLeft, safeRight - b.w);
    b.y = clamp(b.y, safeTop, safeBottom - b.h);
  };

  for (let i = 0; i < count; i += 1) {
    clampBox(boxes[i]);
  }

  // Iterative pairwise AABB separation + optional HUD obstacle avoidance
  for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
    for (let i = 0; i < count; i += 1) {
      const a = boxes[i];

      // Push clear of static bottom-right telemetry card obstacle if present
      if (obstacle) {
        const aCx = a.x + a.w * 0.5;
        const aCy = a.y + a.h * 0.5;
        const oCx = obstacle.x + obstacle.w * 0.5;
        const oCy = obstacle.y + obstacle.h * 0.5;
        const ox = (a.w + obstacle.w) * 0.5 + MIN_GAP - Math.abs(aCx - oCx);
        const oy = (a.h + obstacle.h) * 0.5 + MIN_GAP - Math.abs(aCy - oCy);
        if (ox > 0 && oy > 0) {
          if (oy <= ox) {
            a.y -= oy;
          } else {
            a.x -= ox;
          }
          clampBox(a);
        }
      }

      for (let j = i + 1; j < count; j += 1) {
        const b = boxes[j];
        const aCx = a.x + a.w * 0.5;
        const aCy = a.y + a.h * 0.5;
        const bCx = b.x + b.w * 0.5;
        const bCy = b.y + b.h * 0.5;

        const dx = bCx - aCx;
        const dy = bCy - aCy;
        const ox = (a.w + b.w) * 0.5 + MIN_GAP - Math.abs(dx);
        const oy = (a.h + b.h) * 0.5 + MIN_GAP - Math.abs(dy);

        if (ox > 0 && oy > 0) {
          // Slight vertical preference keeps architectural callouts stacked cleanly
          if (oy <= ox * 1.15) {
            const sign = dy === 0 ? (a.anchorY <= b.anchorY ? 1 : -1) : dy > 0 ? 1 : -1;
            const shift = oy * 0.52;
            a.y -= sign * shift;
            b.y += sign * shift;
          } else {
            const sign = dx === 0 ? (a.anchorX <= b.anchorX ? 1 : -1) : dx > 0 ? 1 : -1;
            const shift = ox * 0.52;
            a.x -= sign * shift;
            b.x += sign * shift;
          }
          clampBox(a);
          clampBox(b);
        }
      }
    }
  }

  // Final deterministic vertical sweep for any remaining overlap near clamped borders
  const sorted = [...boxes].sort((a, b) => a.y - b.y || a.anchorY - b.anchorY);
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const a = sorted[i];
      const b = sorted[j];
      const overlapX = a.x < b.x + b.w + MIN_GAP && a.x + a.w + MIN_GAP > b.x;
      if (overlapX && b.y < a.y + a.h + MIN_GAP) {
        b.y = a.y + a.h + MIN_GAP;
        if (b.y + b.h > safeBottom) {
          b.y = safeBottom - b.h;
        }
      }
    }
  }
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    for (let j = i - 1; j >= 0; j -= 1) {
      const lower = sorted[i];
      const upper = sorted[j];
      const overlapX = upper.x < lower.x + lower.w + MIN_GAP && upper.x + upper.w + MIN_GAP > lower.x;
      if (overlapX && upper.y + upper.h + MIN_GAP > lower.y) {
        upper.y = Math.max(safeTop, lower.y - upper.h - MIN_GAP);
      }
    }
  }
}

export interface PoiOverlayProps {
  overlayHandleRef: RefObject<PoiOverlayHandle | null>;
}

export function PoiOverlay({ overlayHandleRef }: PoiOverlayProps) {
  const { activeSystem, setActiveSystem } = useTwin();
  const theme = useSafeTheme();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  const badgeRefs = useRef<Map<string, HTMLElement>>(new Map());
  const lineRefs = useRef<Map<string, SVGLineElement>>(new Map());
  const dotRefs = useRef<Map<string, SVGCircleElement>>(new Map());
  const haloRefs = useRef<Map<string, SVGCircleElement>>(new Map());
  const smoothPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion());
  const lastFrameTimeRef = useRef<number | null>(null);

  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion();
    return subscribeReducedMotion((reduced) => {
      reducedMotionRef.current = reduced;
    });
  }, []);

  const entries = useMemo<PoiBadgeEntry[]>(() => {
    if (activeSystem) {
      const match = visibleSystems.find((sys) => sys.slug === activeSystem);
      if (!match) return [];
      return match.poiTelemetry.map((poi) => ({
        id: poi.id,
        system: match,
        poi,
        isPrimary: true,
        shortCode: getShortCode(match.code),
      }));
    }

    return visibleSystems
      .filter((sys) => sys.poiTelemetry.length > 0)
      .map((sys) => ({
        id: sys.poiTelemetry[0].id,
        system: sys,
        poi: sys.poiTelemetry[0],
        isPrimary: false,
        shortCode: getShortCode(sys.code),
      }));
  }, [activeSystem, visibleSystems]);

  // Clear stale smooth positions whenever activeSystem changes so new badges snap cleanly
  useEffect(() => {
    smoothPosRef.current.clear();
    lastFrameTimeRef.current = null;
  }, [activeSystem]);

  useEffect(() => {
    const clearAll = () => {
      lastFrameTimeRef.current = null;
      badgeRefs.current.forEach((el) => {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      });
      lineRefs.current.forEach((line) => {
        line.setAttribute('opacity', '0');
      });
      dotRefs.current.forEach((dot) => {
        dot.setAttribute('opacity', '0');
      });
      haloRefs.current.forEach((halo) => {
        halo.setAttribute('opacity', '0');
      });
    };

    const update = (
      projectedItems: ProjectedPoiItem[],
      viewportWidth: number,
      viewportHeight: number,
    ) => {
      if (viewportWidth <= 0 || viewportHeight <= 0) {
        clearAll();
        return;
      }

      const isMobile = viewportWidth < 768;
      const isDesktop = viewportWidth >= 1024;
      const isIsolated = activeSystem !== null;
      const reduced = reducedMotionRef.current;

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const prevTime = lastFrameTimeRef.current;
      const dt = prevTime === null ? 1 / 60 : Math.min(Math.max((now - prevTime) / 1000, 0.001), 0.1);
      lastFrameTimeRef.current = now;
      const smoothAlpha = reduced ? 1 : 1 - Math.exp(-16 * dt);

      const safeLeft = isMobile ? 10 : 18;
      const safeRight = Math.max(safeLeft + 100, viewportWidth - (isMobile ? 10 : 18));
      const safeTop = isMobile ? 54 : 66;
      // On mobile (< 768px), layer dock & telemetry panel sit BELOW the 3D stage box, so the entire canvas bottom is free
      const safeBottom = Math.max(
        safeTop + 60,
        viewportHeight - (isMobile ? 18 : 102),
      );

      // Avoid covering the desktop bottom-right telemetry card in isolated mode
      const telemetryObstacle =
        isIsolated && isDesktop
          ? {
              x: viewportWidth - 356,
              y: viewportHeight - 230,
              w: 344,
              h: 220,
            }
          : null;

      const centerX = viewportWidth * 0.5;
      const centerY = viewportHeight * 0.48;
      const radialPush = isMobile ? 26 : 46;

      const boxes: LayoutBox[] = [];
      const hiddenIds = new Set<string>();

      for (let i = 0; i < projectedItems.length; i += 1) {
        const item = projectedItems[i];
        const badgeEl = badgeRefs.current.get(item.id);
        if (!badgeEl || !item.visible) {
          hiddenIds.add(item.id);
          continue;
        }

        // Hide anchors way outside the canvas bounds
        const inCanvas =
          item.anchorX >= -40 &&
          item.anchorX <= viewportWidth + 40 &&
          item.anchorY >= -40 &&
          item.anchorY <= viewportHeight + 40;
        if (!inCanvas) {
          hiddenIds.add(item.id);
          continue;
        }

        const w = badgeEl.offsetWidth || (isIsolated ? 196 : isMobile ? 76 : 124);
        const h = badgeEl.offsetHeight || (isIsolated ? 46 : 28);

        let dx = item.anchorX - centerX;
        let dy = item.anchorY - centerY;
        const len = Math.hypot(dx, dy);
        if (len < 12) {
          dx = i % 2 === 0 ? -0.75 : 0.75;
          dy = -0.66;
        } else {
          dx /= len;
          dy /= len;
        }

        const targetX = clamp(
          item.anchorX + dx * radialPush - w * 0.5,
          safeLeft,
          safeRight - w,
        );
        const targetY = clamp(
          item.anchorY + dy * radialPush - h * 0.5 - (isMobile ? 6 : 10),
          safeTop,
          safeBottom - h,
        );

        const prev = smoothPosRef.current.get(item.id);
        const smoothX = !prev || reduced ? targetX : prev.x + (targetX - prev.x) * smoothAlpha;
        const smoothY = !prev || reduced ? targetY : prev.y + (targetY - prev.y) * smoothAlpha;

        boxes.push({
          id: item.id,
          anchorX: item.anchorX,
          anchorY: item.anchorY,
          x: smoothX,
          y: smoothY,
          w,
          h,
        });
      }

      // Run 2D AABB collision resolution AFTER temporal smoothing so badges never overlap mid-motion
      resolvePoiLayout(boxes, safeLeft, safeTop, safeRight, safeBottom, telemetryObstacle);

      // Hide invisible POIs
      hiddenIds.forEach((id) => {
        const badgeEl = badgeRefs.current.get(id);
        if (badgeEl) {
          badgeEl.style.opacity = '0';
          badgeEl.style.pointerEvents = 'none';
        }
        lineRefs.current.get(id)?.setAttribute('opacity', '0');
        dotRefs.current.get(id)?.setAttribute('opacity', '0');
        haloRefs.current.get(id)?.setAttribute('opacity', '0');
      });

      // Apply resolved transforms & SVG leader lines imperatively
      for (let i = 0; i < boxes.length; i += 1) {
        const box = boxes[i];
        smoothPosRef.current.set(box.id, { x: box.x, y: box.y });

        const badgeEl = badgeRefs.current.get(box.id);
        if (badgeEl) {
          badgeEl.style.transform = `translate3d(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px, 0)`;
          badgeEl.style.opacity = '1';
          badgeEl.style.pointerEvents = isIsolated ? 'none' : 'auto';
        }

        // Nearest point on badge perimeter for crisp architectural leader line
        const edgeX = clamp(box.anchorX, box.x, box.x + box.w);
        const edgeY = clamp(box.anchorY, box.y, box.y + box.h);

        const lineEl = lineRefs.current.get(box.id);
        if (lineEl) {
          lineEl.setAttribute('x1', box.anchorX.toFixed(1));
          lineEl.setAttribute('y1', box.anchorY.toFixed(1));
          lineEl.setAttribute('x2', edgeX.toFixed(1));
          lineEl.setAttribute('y2', edgeY.toFixed(1));
          lineEl.setAttribute('opacity', '0.82');
        }

        const dotEl = dotRefs.current.get(box.id);
        if (dotEl) {
          dotEl.setAttribute('cx', box.anchorX.toFixed(1));
          dotEl.setAttribute('cy', box.anchorY.toFixed(1));
          dotEl.setAttribute('opacity', '1');
        }

        const haloEl = haloRefs.current.get(box.id);
        if (haloEl) {
          haloEl.setAttribute('cx', box.anchorX.toFixed(1));
          haloEl.setAttribute('cy', box.anchorY.toFixed(1));
          haloEl.setAttribute('opacity', '0.32');
        }
      }
    };

    overlayHandleRef.current = { update, clear: clearAll };
    return () => {
      if (overlayHandleRef.current) {
        overlayHandleRef.current = null;
      }
    };
  }, [activeSystem, overlayHandleRef]);

  return (
    <div
      data-testid="poi-overlay"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none"
    >
      {/* Architectural SVG Leader Lines + 3px Anchor Dots */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        {entries.map(({ id, system }) => (
          <g key={`leader-${id}`}>
            <line
              ref={(el) => {
                if (el) lineRefs.current.set(id, el);
                else lineRefs.current.delete(id);
              }}
              x1="0"
              y1="0"
              x2="0"
              y2="0"
              stroke={system.color}
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeDasharray="2.5 2"
              opacity="0"
            />
            <circle
              ref={(el) => {
                if (el) haloRefs.current.set(id, el);
                else haloRefs.current.delete(id);
              }}
              cx="0"
              cy="0"
              r="5.5"
              fill={system.color}
              opacity="0"
            />
            <circle
              ref={(el) => {
                if (el) dotRefs.current.set(id, el);
                else dotRefs.current.delete(id);
              }}
              cx="0"
              cy="0"
              r="3"
              fill={system.color}
              stroke="var(--bg-canvas)"
              strokeWidth="1"
              opacity="0"
            />
          </g>
        ))}
      </svg>

      {/* Collision-Free Screen-Space POI Pills / Telemetry Badges */}
      {entries.map(({ id, system, poi, isPrimary, shortCode }) =>
        isPrimary ? (
          <div
            key={id}
            ref={(el) => {
              if (el) badgeRefs.current.set(id, el);
              else badgeRefs.current.delete(id);
            }}
            data-poi-id={id}
            style={{
              opacity: 0,
              borderColor: `${system.color}88`,
              boxShadow: `0 6px 20px rgba(0, 0, 0, 0.22), 0 0 0 1px ${system.color}22`,
            }}
            className="hud-glass pointer-events-none absolute top-0 left-0 rounded-[4px] px-2.5 py-1.5 whitespace-nowrap will-change-transform"
          >
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: system.color,
                  boxShadow: `0 0 8px ${system.color}`,
                }}
                aria-hidden="true"
              />
              <span>{poi.label}</span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                {poi.metric}
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">{poi.unit}</span>
              <span
                className="ml-1.5 rounded-[2px] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: `${system.color}24`,
                  color: getReadableSystemColor(system.slug, theme, system.color),
                }}
              >
                {poi.status === 'active' ? 'АКТИВ' : 'НОРМА'}
              </span>
            </div>
          </div>
        ) : (
          <button
            key={id}
            ref={(el) => {
              if (el) badgeRefs.current.set(id, el);
              else badgeRefs.current.delete(id);
            }}
            type="button"
            data-poi-id={id}
            onClick={() => setActiveSystem(system.slug)}
            style={{
              opacity: 0,
              borderColor: `${system.color}70`,
            }}
            aria-label={`Изолировать систему: ${system.shortName}`}
            className="hud-glass pointer-events-auto absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-[4px] px-2 py-1 text-left shadow-sm transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap will-change-transform"
          >
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: system.color,
                boxShadow: `0 0 6px ${system.color}`,
              }}
              aria-hidden="true"
            />
            {/* Compact icon + code on mobile (< 640px) */}
            <span className="inline-flex items-center gap-1 sm:hidden">
              <TwinSystemIcon
                name={system.iconName}
                color={system.color}
                className="h-3 w-3 shrink-0"
              />
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--text-primary)]">
                {shortCode}
              </span>
            </span>
            {/* Clean shortName on sm+ */}
            <span className="hidden sm:inline text-[11px] font-medium text-[var(--text-primary)]">
              {system.shortName}
            </span>
          </button>
        ),
      )}
    </div>
  );
}
