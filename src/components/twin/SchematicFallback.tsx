import { useMemo } from 'react';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import { getVisibleSystems } from '../../data/systems';
import { useTwin } from './TwinContext';
import { TwinSystemIcon } from './TwinSystemIcon';

export interface SchematicFallbackProps {
  reason?: 'no-webgl' | 'context-lost' | 'error' | 'loading';
}

export function SchematicFallback({ reason = 'no-webgl' }: SchematicFallbackProps) {
  const { activeSystem, viewMode, setActiveSystem } = useTwin();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const fireSafetyEnabled = isSystemEnabled('fire-safety');

  const isExploded = viewMode === 'exploded';
  const isSolid = viewMode === 'solid';

  const layerOpacity = (slug: SystemSlug): number => {
    if (activeSystem === null) return 0.92;
    return activeSystem === slug ? 1 : 0.18;
  };

  const activeDef = activeSystem
    ? visibleSystems.find((sys) => sys.slug === activeSystem)
    : undefined;

  const reasonLabel =
    reason === 'loading'
      ? 'Загрузка 3D-сцены…'
      : reason === 'context-lost'
        ? '2D-схема · WebGL-контекст приостановлен'
        : reason === 'error'
          ? '2D-схема · Резервный режим отображения'
          : '2D-схема · Интерактивный разрез здания';

  // Vertical floor offsets expand cleanly in `exploded` viewMode
  const dy = {
    roof: isExploded ? -14 : 0,
    f4: isExploded ? -7 : 0,
    f3: 0,
    f2: isExploded ? 7 : 0,
    lobby: isExploded ? 14 : 0,
    basement: isExploded ? 22 : 0,
  };

  return (
    <div
      data-testid="schematic-fallback"
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0A0D12] px-4 py-14 sm:px-8"
    >
      {/* Subtle CAD coordinate grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(38, 48, 64, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(38, 48, 64, 0.45) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#263040] bg-[#11161E]/90 px-2.5 py-1 font-mono text-[11px] text-[#94A3B8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true" />
          <span>{reasonLabel}</span>
        </div>

        {/* Interactive 2D Architectural Cross-Section SVG */}
        <svg
          viewBox="0 0 800 440"
          role="img"
          aria-label="Интерактивный инженерный разрез здания по уровням от -1 до +5"
          className="h-auto max-h-[340px] w-full select-none"
        >
          <title>Инженерный разрез здания КОНТУР ИНЖИНИРИНГ (уровни -1..+5)</title>

          {/* Architectural Grid / Datum Axes */}
          <line x1="60" y1="336" x2="740" y2="336" stroke="#263040" strokeDasharray="4 4" strokeWidth="1" />
          <text x="64" y="330" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
            ОТМ. 0.000
          </text>

          {/* LEVEL +5: ROOF / КРОВЛЯ */}
          <g transform={`translate(0, ${dy.roof})`}>
            <rect
              x="160"
              y="72"
              width="480"
              height="12"
              fill={isSolid ? '#243244' : '#18202B'}
              stroke="#384B66"
              strokeWidth="1.2"
            />
            {/* Roof parapet */}
            <rect x="160" y="56" width="10" height="16" fill="#18202B" stroke="#384B66" />
            <rect x="630" y="56" width="10" height="16" fill="#18202B" stroke="#384B66" />
            <text x="86" y="76" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
              +5 КРОВЛЯ
            </text>

            {/* Mechanics: Rooftop Chillers & AHU (#22D3EE) */}
            <g
              opacity={layerOpacity('mechanics')}
              onClick={() => setActiveSystem('mechanics')}
              className="cursor-pointer"
            >
              {/* AHU / ПВУ */}
              <rect x="200" y="42" width="110" height="30" rx="2" fill="#112633" stroke="#22D3EE" strokeWidth="1.5" />
              <text x="218" y="61" fill="#22D3EE" fontSize="10" fontFamily="JetBrains Mono, monospace">
                ПВУ / AHU
              </text>
              {/* Twin Chillers */}
              <rect x="445" y="38" width="150" height="34" rx="2" fill="#112633" stroke="#22D3EE" strokeWidth="1.5" />
              <circle cx="485" cy="55" r="9" fill="none" stroke="#22D3EE" strokeWidth="1.3" />
              <circle cx="555" cy="55" r="9" fill="none" stroke="#22D3EE" strokeWidth="1.3" />
              <text x="502" y="58" fill="#22D3EE" fontSize="9" fontFamily="JetBrains Mono, monospace">
                КР-01
              </text>
            </g>
          </g>

          {/* LEVELS +4, +3, +2: TYPICAL FLOORS */}
          {[
            { label: '+4 ЭТАЖ', y: 138, offset: dy.f4 },
            { label: '+3 ЭТАЖ', y: 202, offset: dy.f3 },
            { label: '+2 ЭТАЖ', y: 266, offset: dy.f2 },
          ].map((floor, idx) => (
            <g key={floor.label} transform={`translate(0, ${floor.offset})`}>
              {/* Architectural shell */}
              <rect
                x="168"
                y={floor.y - 54}
                width="464"
                height="54"
                fill={isSolid ? 'rgba(24, 34, 48, 0.85)' : 'rgba(17, 22, 30, 0.45)'}
                stroke="#263040"
                strokeWidth="1.2"
              />
              {/* Floor slab */}
              <rect x="164" y={floor.y} width="472" height="10" fill="#18202B" stroke="#384B66" strokeWidth="1" />
              <text x="86" y={floor.y - 22} fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
                {floor.label}
              </text>

              {/* Power floor panel (#F59E0B) */}
              <g
                opacity={layerOpacity('power')}
                onClick={() => setActiveSystem('power')}
                className="cursor-pointer"
              >
                <rect x="230" y={floor.y - 34} width="32" height="30" rx="2" fill="#2A1F0D" stroke="#F59E0B" strokeWidth="1.3" />
                <text x="234" y={floor.y - 16} fill="#F59E0B" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  ЩС
                </text>
              </g>

              {/* Mechanics HVAC plenum duct (#22D3EE) */}
              <g
                opacity={layerOpacity('mechanics')}
                onClick={() => setActiveSystem('mechanics')}
                className="cursor-pointer"
              >
                <rect x="445" y={floor.y - 46} width="165" height="10" rx="1" fill="#112633" stroke="#22D3EE" strokeWidth="1.2" />
              </g>

              {/* Automation central BMS / PLC rack (#10B981) */}
              <g
                opacity={layerOpacity('automation')}
                onClick={() => setActiveSystem('automation')}
                className="cursor-pointer"
              >
                <rect x="372" y={floor.y - 40} width="56" height="36" rx="2" fill="#0D261F" stroke="#10B981" strokeWidth="1.5" />
                <text x="380" y={floor.y - 18} fill="#10B981" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {idx === 1 ? 'BMS' : 'ПЛК'}
                </text>
              </g>

              {/* Conditional Fire-Safety Detectors (ONLY when feature flag is enabled!) */}
              {fireSafetyEnabled && (
                <g
                  opacity={layerOpacity('fire-safety')}
                  onClick={() => setActiveSystem('fire-safety')}
                  className="cursor-pointer"
                >
                  <circle cx="290" cy={floor.y - 48} r="4.5" fill="#EF4444" />
                  <circle cx="515" cy={floor.y - 48} r="4.5" fill="#EF4444" />
                </g>
              )}
            </g>
          ))}

          {/* LEVEL +1: LOBBY / ВХОДНАЯ ГРУППА */}
          <g transform={`translate(0, ${dy.lobby})`}>
            <rect
              x="168"
              y="276"
              width="464"
              height="60"
              fill={isSolid ? 'rgba(24, 34, 48, 0.85)' : 'rgba(17, 22, 30, 0.5)'}
              stroke="#263040"
              strokeWidth="1.2"
            />
            <rect x="160" y="336" width="480" height="10" fill="#18202B" stroke="#384B66" strokeWidth="1.2" />
            <text x="86" y="310" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
              +1 ЛОББИ
            </text>

            {/* SKUD Turnstiles & Access Zone (#F97316) */}
            <g
              opacity={layerOpacity('skud')}
              onClick={() => setActiveSystem('skud')}
              className="cursor-pointer"
            >
              <rect x="310" y="302" width="180" height="32" rx="2" fill="#2C180B" stroke="#F97316" strokeWidth="1.5" />
              <line x1="355" y1="302" x2="355" y2="334" stroke="#F97316" strokeWidth="1.2" />
              <line x1="400" y1="302" x2="400" y2="334" stroke="#F97316" strokeWidth="1.2" />
              <line x1="445" y1="302" x2="445" y2="334" stroke="#F97316" strokeWidth="1.2" />
              <text x="366" y="296" fill="#F97316" fontSize="10" fontFamily="JetBrains Mono, monospace">
                СКУД · 4 ПРОХОДА
              </text>
            </g>

            {/* CCTV Cameras + Cobalt FOV Cones (#3B82F6) */}
            <g
              opacity={layerOpacity('cctv')}
              onClick={() => setActiveSystem('cctv')}
              className="cursor-pointer"
            >
              {/* Left camera + FOV */}
              <polygon points="184,284 268,334 184,334" fill="rgba(59, 130, 246, 0.24)" stroke="#3B82F6" strokeWidth="1.2" />
              <circle cx="184" cy="284" r="5" fill="#3B82F6" />
              {/* Right camera + FOV */}
              <polygon points="616,284 532,334 616,334" fill="rgba(59, 130, 246, 0.24)" stroke="#3B82F6" strokeWidth="1.2" />
              <circle cx="616" cy="284" r="5" fill="#3B82F6" />
              <text x="546" y="292" fill="#3B82F6" fontSize="10" fontFamily="JetBrains Mono, monospace">
                CCTV FOV
              </text>
            </g>

            {/* Conditional Fire-Safety ППКП */}
            {fireSafetyEnabled && (
              <g
                opacity={layerOpacity('fire-safety')}
                onClick={() => setActiveSystem('fire-safety')}
                className="cursor-pointer"
              >
                <rect x="498" y="302" width="38" height="28" rx="2" fill="#2E1014" stroke="#EF4444" strokeWidth="1.5" />
                <text x="502" y="320" fill="#EF4444" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  ППКП
                </text>
              </g>
            )}
          </g>

          {/* LEVEL -1: BASEMENT / ТЕХПОДПОЛЬЕ */}
          <g transform={`translate(0, ${dy.basement})`}>
            <rect
              x="160"
              y="346"
              width="480"
              height="62"
              fill="rgba(17, 22, 30, 0.72)"
              stroke="#263040"
              strokeWidth="1.2"
            />
            <rect x="152" y="408" width="496" height="10" fill="#18202B" stroke="#384B66" strokeWidth="1.2" />
            <text x="86" y="382" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono, monospace">
              -1 ПОДВАЛ
            </text>

            {/* Power: ГРЩ & АВР (#F59E0B) */}
            <g
              opacity={layerOpacity('power')}
              onClick={() => setActiveSystem('power')}
              className="cursor-pointer"
            >
              <rect x="184" y="358" width="150" height="44" rx="2" fill="#2A1F0D" stroke="#F59E0B" strokeWidth="1.6" />
              <text x="200" y="384" fill="#F59E0B" fontSize="11" fontFamily="JetBrains Mono, monospace">
                ГРЩ-0.4 кВ / АВР
              </text>
            </g>

            {/* Mechanics: ИТП & КНС (#22D3EE) */}
            <g
              opacity={layerOpacity('mechanics')}
              onClick={() => setActiveSystem('mechanics')}
              className="cursor-pointer"
            >
              <rect x="450" y="358" width="166" height="44" rx="2" fill="#112633" stroke="#22D3EE" strokeWidth="1.6" />
              <text x="468" y="384" fill="#22D3EE" fontSize="11" fontFamily="JetBrains Mono, monospace">
                ИТП / НАСОСЫ КНС
              </text>
            </g>
          </g>

          {/* VERTICAL RISER TRUNKS */}
          <line
            x1="246"
            y1={108 + dy.f4}
            x2="246"
            y2={358 + dy.basement}
            stroke="#F59E0B"
            strokeWidth="3"
            opacity={layerOpacity('power')}
          />
          <line
            x1="400"
            y1={72 + dy.roof}
            x2="400"
            y2={392 + dy.basement}
            stroke="#10B981"
            strokeWidth="3"
            strokeDasharray="6 3"
            opacity={layerOpacity('automation')}
          />
          <line
            x1="518"
            y1={72 + dy.roof}
            x2="518"
            y2={358 + dy.basement}
            stroke="#22D3EE"
            strokeWidth="3"
            opacity={layerOpacity('mechanics')}
          />
          {fireSafetyEnabled && (
            <line
              x1="432"
              y1={98 + dy.f4}
              x2="432"
              y2={380 + dy.basement}
              stroke="#EF4444"
              strokeWidth="2.5"
              opacity={layerOpacity('fire-safety')}
            />
          )}
        </svg>

        {/* Compact inline semantic legend & quick telemetry readout for 2D fallback */}
        {activeDef ? (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-[4px] border border-[#263040] bg-[#11161E]/90 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#F1F5F9]">
              <TwinSystemIcon name={activeDef.iconName} color={activeDef.color} className="h-3.5 w-3.5" />
              {activeDef.shortName}
            </span>
            {activeDef.poiTelemetry.map((poi) => (
              <span
                key={poi.id}
                className="font-mono tabular-nums text-[#94A3B8]"
              >
                {poi.label}:{' '}
                <strong className="text-[#F1F5F9]">
                  {poi.metric} {poi.unit}
                </strong>
              </span>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#94A3B8]">
            {visibleSystems.map((sys) => (
              <button
                key={sys.slug}
                type="button"
                onClick={() => setActiveSystem(sys.slug)}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#263040] bg-[#11161E]/85 px-2 py-1 hover:bg-[#18202B] transition-colors cursor-pointer"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: sys.color }}
                  aria-hidden="true"
                />
                <TwinSystemIcon name={sys.iconName} color={sys.color} className="h-3 w-3" />
                <span className="text-[#F1F5F9]">{sys.shortName}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
