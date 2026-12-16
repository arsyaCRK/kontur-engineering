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

export interface TwinHudProps {
  mode: TwinViewportMode;
  isFallback: boolean;
  showTouchOrbitToggle: boolean;
  touchOrbitEnabled: boolean;
  onToggleTouchOrbit: () => void;
}

export function TwinHud({
  mode,
  isFallback,
  showTouchOrbitToggle,
  touchOrbitEnabled,
  onToggleTouchOrbit,
}: TwinHudProps) {
  const { activeSystem, viewMode, setActiveSystem, setViewMode, resetView } = useTwin();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  const activeSystemDef = useMemo(
    () => (activeSystem ? visibleSystems.find((sys) => sys.slug === activeSystem) : undefined),
    [activeSystem, visibleSystems],
  );

  return (
    <div
      data-testid="twin-hud"
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 lg:p-5"
    >
      {/* TOP BAR: Status badge + View Mode segmented controls + Mobile orbit toggle */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="hud-glass pointer-events-auto flex items-center gap-2 rounded-[4px] px-2.5 py-1.5">
          <span
            className="h-2 w-2 rounded-full bg-[#10B981]"
            style={{ boxShadow: '0 0 8px #10B981' }}
            aria-hidden="true"
          />
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-[#F1F5F9]">
            DIGITAL TWIN
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-[#94A3B8]">
            // {isFallback ? '2D SVG' : 'WEBGL2'} · УРОВНИ -1..+5
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
                  className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#18202B] text-[#F1F5F9] shadow-sm ring-1 ring-[#22D3EE]/50'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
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
              onClick={onToggleTouchOrbit}
              className={`hud-glass pointer-events-auto inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                touchOrbitEnabled
                  ? 'border-[#22D3EE]/60 bg-[#18202B]/90 text-[#F1F5F9]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {touchOrbitEnabled ? (
                <Hand className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
              )}
              <span>{touchOrbitEnabled ? '3D: активно' : 'Вращать 3D'}</span>
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM DOCK: Layer Selector Pills + Live Telemetry Card */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
        {/* Layer selector dock */}
        <div
          role="group"
          aria-label="Инженерные слои здания"
          className="hud-glass pointer-events-auto flex max-w-full flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto rounded-[4px] p-1.5"
        >
          <button
            type="button"
            aria-pressed={activeSystem === null}
            onClick={resetView}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeSystem === null
                ? 'bg-[#18202B] text-[#F1F5F9] ring-1 ring-[#94A3B8]/50'
                : 'text-[#94A3B8] hover:bg-[#18202B]/60 hover:text-[#F1F5F9]'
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#18202B] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:bg-[#18202B]/60 hover:text-[#F1F5F9]'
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

        {/* Telemetry Readout Panel (hidden on < lg when no system is isolated to keep building unobstructed) */}
        <div
          data-testid="twin-telemetry-panel"
          className={`hud-glass pointer-events-auto w-full rounded-[4px] p-3 sm:max-w-sm lg:w-80 shrink-0 ${
            activeSystemDef ? 'block' : 'hidden lg:block'
          }`}
          style={
            activeSystemDef
              ? { borderColor: `${activeSystemDef.color}66` }
              : undefined
          }
        >
          {activeSystemDef ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: activeSystemDef.color }}
                      aria-hidden="true"
                    />
                    <span>{activeSystemDef.code}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs sm:text-sm font-semibold text-[#F1F5F9]">
                    {activeSystemDef.name}
                  </p>
                  <p className="font-mono text-[10px] text-[#94A3B8]">
                    {activeSystemDef.levelLabel}
                  </p>
                </div>
                <TwinSystemIcon
                  name={activeSystemDef.iconName}
                  color={activeSystemDef.color}
                  className="h-4 w-4 shrink-0 mt-0.5"
                />
              </div>

              <div className="grid grid-cols-1 gap-1.5 border-t border-[#263040] pt-2">
                {activeSystemDef.poiTelemetry.map((poi) => (
                  <div
                    key={poi.id}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="truncate text-[#94A3B8]">{poi.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#F1F5F9] whitespace-nowrap">
                      {poi.metric}{' '}
                      <span className="font-normal text-[#94A3B8]">{poi.unit}</span>
                    </span>
                  </div>
                ))}
              </div>

              {mode === 'hero' && (
                <div className="border-t border-[#263040] pt-2">
                  <Link
                    to={`/systems/${activeSystemDef.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium transition-colors hover:underline"
                    style={{ color: activeSystemDef.color }}
                  >
                    <span>Подробнее о системе</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  КОНТУР МОНИТОРИНГА 24/7
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#F1F5F9]">
                  Выберите инженерный слой для изоляции и телеметрии
                </p>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <p className="text-sm font-semibold text-[#10B981]">
                  {visibleSystems.length} / {visibleSystems.length}
                </p>
                <p className="text-[10px] text-[#94A3B8]">систем</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
