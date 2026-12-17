import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  Hand,
  Layers,
  Lock,
  RotateCcw,
  ScanEye,
} from 'lucide-react';
import type { ViewMode } from '../../config/features';
import { getVisibleSystems } from '../../data/systems';
import { getReadableSystemColor, useSafeTheme } from './theme';
import { useTwin } from './TwinContext';
import { TwinSystemIcon } from './TwinSystemIcon';
import type { TwinViewportMode } from './types';

const VIEW_MODES: ReadonlyArray<{
  id: ViewMode;
  label: string;
  icon: typeof ScanEye;
}> = [
  { id: 'xray', label: 'Рентген', icon: ScanEye },
  { id: 'exploded', label: 'Разрез', icon: Layers },
  { id: 'solid', label: 'Фасад', icon: Building2 },
];

export interface TwinHudTopBarProps {
  isFallback: boolean;
  showTouchOrbitToggle: boolean;
  touchOrbitEnabled: boolean;
  onToggleTouchOrbit: () => void;
}

export function TwinHudTopBar({
  isFallback,
  showTouchOrbitToggle,
  touchOrbitEnabled,
  onToggleTouchOrbit,
}: TwinHudTopBarProps) {
  const { viewMode, setViewMode } = useTwin();

  return (
    <div
      data-testid="twin-hud-top"
      className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2.5 sm:p-4 lg:p-5"
    >
      {/* TOP BAR: Compact single row on mobile (view modes + orbit lock) to maximize 3D visibility */}
      <div className="flex flex-nowrap sm:flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <div className="hud-glass pointer-events-auto hidden sm:flex items-center gap-2 rounded-[4px] px-2.5 py-1.5">
          <span
            className="h-2 w-2 rounded-full bg-[#10B981]"
            style={{ boxShadow: '0 0 8px #10B981' }}
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)]">
            DIGITAL TWIN
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            // {isFallback ? '2D SVG' : 'WEBGL2'} · УРОВНИ -1..+5
          </span>
        </div>

        <div className="flex w-full sm:w-auto flex-nowrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
          {/* View-mode segmented buttons */}
          <div
            role="group"
            aria-label="Режим отображения здания"
            className="hud-glass pointer-events-auto inline-flex items-center rounded-[4px] p-0.5"
          >
            {VIEW_MODES.map((item) => {
              const Icon = item.icon;
              const isSelected = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setViewMode(item.id)}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-[3px] px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--accent-primary)]/50'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile touch 3D orbit toggle (keeps page pan-y scroll free by default) */}
          {showTouchOrbitToggle && !isFallback && (
            <button
              type="button"
              aria-pressed={touchOrbitEnabled}
              aria-label={
                touchOrbitEnabled
                  ? 'Зафиксировать 3D для прокрутки'
                  : 'Включить вращение 3D'
              }
              onClick={onToggleTouchOrbit}
              className={`hud-glass pointer-events-auto inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-[4px] px-2 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                touchOrbitEnabled
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-primary)]/60'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {touchOrbitEnabled ? (
                <Hand className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              )}
              <span className="sm:hidden">{touchOrbitEnabled ? '3D ✓' : '3D'}</span>
              <span className="hidden sm:inline">
                {touchOrbitEnabled ? '3D: активно' : 'Вращать 3D'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export interface TwinHudBottomDockProps {
  mode: TwinViewportMode;
}

export function TwinHudBottomDock({ mode }: TwinHudBottomDockProps) {
  const { activeSystem, setActiveSystem, resetView } = useTwin();
  const theme = useSafeTheme();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  const activeSystemDef = useMemo(
    () => (activeSystem ? visibleSystems.find((sys) => sys.slug === activeSystem) : undefined),
    [activeSystem, visibleSystems],
  );

  return (
    <div
      data-testid="twin-hud"
      style={{ touchAction: 'pan-y' }}
      className="relative z-20 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:p-3 md:pointer-events-none md:absolute md:inset-x-0 md:bottom-0 md:border-t-0 md:bg-transparent md:p-4 lg:p-5"
    >
      {/* BOTTOM DOCK: Placed below the 3D model on mobile (< md) so it never covers the building; floats over bottom on md+ */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between lg:gap-2">
        {/* Layer selector dock */}
        <div
          role="group"
          aria-label="Инженерные слои здания"
          style={{ touchAction: 'pan-x pan-y' }}
          className="hud-glass pointer-events-auto flex max-w-full flex-nowrap sm:flex-wrap items-center gap-1 sm:gap-1.5 overflow-x-auto rounded-[4px] p-1 sm:p-1.5"
        >
          <button
            type="button"
            aria-pressed={activeSystem === null}
            onClick={resetView}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.97] cursor-pointer ${
              activeSystem === null
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Все системы</span>
          </button>

          {visibleSystems.map((sys) => {
            const isSelected = activeSystem === sys.slug;
            return (
              <button
                key={sys.slug}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveSystem(sys.slug)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
                }`}
                style={
                  isSelected
                    ? {
                        boxShadow: `inset 0 0 0 1px ${sys.color}99`,
                      }
                    : undefined
                }
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: sys.color,
                    boxShadow: isSelected ? `0 0 8px ${sys.color}` : undefined,
                  }}
                  aria-hidden="true"
                />
                <TwinSystemIcon name={sys.iconName} color={sys.color} className="h-3.5 w-3.5 shrink-0" />
                <span>{sys.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Telemetry Readout Panel: smoothly expands/collapses via CSS grid accordion below 3D stage on mobile (< md), floats bottom-right on md+ */}
        <div
          data-open={activeSystemDef ? 'true' : 'false'}
          className={`kontur-accordion w-full md:max-w-sm lg:w-80 shrink-0 ${
            activeSystemDef ? 'mt-2 lg:mt-0' : 'mt-0 lg:!grid-rows-[1fr] lg:!opacity-100'
          }`}
        >
          <div className="kontur-accordion-inner">
            <div
              data-testid="twin-telemetry-panel"
              style={{
                touchAction: 'pan-y',
                ...(activeSystemDef ? { borderColor: `${activeSystemDef.color}70` } : {}),
              }}
              className="hud-glass pointer-events-auto w-full rounded-[4px] p-3 transition-[border-color] duration-300"
            >
              {activeSystemDef ? (
                <div key={activeSystemDef.slug} className="kontur-panel-fade space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: activeSystemDef.color }}
                          aria-hidden="true"
                        />
                        <span>{activeSystemDef.code}</span>
                      </div>
                      <p className="mt-0.5 text-xs sm:text-sm font-semibold leading-snug text-[var(--text-primary)]">
                        {activeSystemDef.name}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        {activeSystemDef.levelLabel}
                      </p>
                    </div>
                    <TwinSystemIcon
                      name={activeSystemDef.iconName}
                      color={activeSystemDef.color}
                      className="h-4 w-4 shrink-0 mt-0.5"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                    {activeSystemDef.poiTelemetry.map((poi) => (
                      <div
                        key={poi.id}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="truncate text-[var(--text-muted)]">{poi.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {poi.metric}{' '}
                          <span className="font-normal text-[var(--text-muted)]">{poi.unit}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {mode === 'hero' && (
                    <div className="border-t border-[var(--border-subtle)] pt-2">
                      <Link
                        to={`/systems/${activeSystemDef.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:underline"
                        style={{
                          color: getReadableSystemColor(
                            activeSystemDef.slug,
                            theme,
                            activeSystemDef.color,
                          ),
                        }}
                      >
                        <span>Подробнее о системе</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <div key="overview" className="kontur-panel-fade flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      КОНТУР МОНИТОРИНГА
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)]">
                      Выберите инженерный слой для изоляции и телеметрии
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="text-sm font-semibold text-[#10B981]">
                      {visibleSystems.length} / {visibleSystems.length}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">систем</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
