import { useMemo } from 'react';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import { getVisibleSystems } from '../../data/systems';
import { useSafeTheme } from './theme';
import { useTwin } from './TwinContext';
import { TwinSystemIcon } from './TwinSystemIcon';

export interface SchematicFallbackProps {
  reason?: 'no-webgl' | 'context-lost' | 'error' | 'loading';
}

export function SchematicFallback({ reason = 'no-webgl' }: SchematicFallbackProps) {
  const { activeSystem, viewMode, setActiveSystem } = useTwin();
  const theme = useSafeTheme();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const fireSafetyEnabled = isSystemEnabled('fire-safety');

  const isLight = theme === 'light';
  const isExploded = viewMode === 'exploded';
  const isSolid = viewMode === 'solid';

  const layerOpacity = (slug: SystemSlug): number => {
    if (activeSystem === null) return 0.94;
    return activeSystem === slug ? 1 : 0.16;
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

  // Theme-adaptive architectural fills/strokes for 2D SVG cross-section
  const svgColors = isLight
    ? {
        datum: '#737A84',
        label: '#3B3F47',
        slab: isSolid ? '#A6ACB5' : '#BCC0C7',
        slabStroke: '#4E545E',
        shell: isSolid ? 'rgba(166, 172, 181, 0.86)' : 'rgba(214, 217, 222, 0.80)',
        shellStroke: '#737A84',
        basementFill: 'rgba(188, 192, 199, 0.80)',
        powerFill: 'rgba(245, 158, 11, 0.18)',
        mechFill: 'rgba(34, 211, 238, 0.18)',
        bmsFill: 'rgba(16, 185, 129, 0.18)',
        skudFill: 'rgba(249, 115, 22, 0.18)',
        cctvFill: 'rgba(59, 130, 246, 0.22)',
        sksFill: 'rgba(132, 204, 22, 0.20)',
        fireFill: 'rgba(239, 68, 68, 0.18)',
        powerText: '#92400E',
        mechText: '#0E5A70',
        bmsText: '#065F46',
        skudText: '#9A3412',
        cctvText: '#1E40AF',
        sksText: '#3F6212',
        fireText: '#991B1B',
      }
    : {
        datum: '#263040',
        label: '#94A3B8',
        slab: isSolid ? '#243244' : '#18202B',
        slabStroke: '#384B66',
        shell: isSolid ? 'rgba(24, 34, 48, 0.85)' : 'rgba(17, 22, 30, 0.45)',
        shellStroke: '#263040',
        basementFill: 'rgba(17, 22, 30, 0.72)',
        powerFill: '#2A1F0D',
        mechFill: '#112633',
        bmsFill: '#0D261F',
        skudFill: '#2C180B',
        cctvFill: 'rgba(59, 130, 246, 0.24)',
        sksFill: '#1B2A0F',
        fireFill: '#2E1014',
        powerText: '#F59E0B',
        mechText: '#22D3EE',
        bmsText: '#10B981',
        skudText: '#F97316',
        cctvText: '#3B82F6',
        sksText: '#84CC16',
        fireText: '#EF4444',
      };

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
      data-theme-mode={theme}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-4 py-14 sm:px-8"
    >
      {/* Subtle CAD coordinate grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Subtle architectural scan-beam sweep while 3D WebGL scene initializes */}
      {reason === 'loading' && (
        <div
          aria-hidden="true"
          className="kontur-scan-beam pointer-events-none absolute inset-x-0 top-0 z-10 h-28"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, var(--accent-soft) 50%, transparent 100%)',
          }}
        />
      )}

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
          <span
            className={`h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] ${
              reason === 'loading' ? 'animate-pulse' : ''
            }`}
            aria-hidden="true"
          />
          <span>{reasonLabel}</span>
        </div>

        {/* Interactive 2D Architectural Cross-Section SVG */}
        <svg
          viewBox="0 0 800 440"
          role="img"
          aria-label="Интерактивный инженерный разрез здания по уровням от -1 до +5"
          className="h-auto max-h-[360px] w-full select-none"
        >
          <title>Инженерный разрез здания КОНТУР ИНЖИНИРИНГ (уровни -1..+5)</title>

          {/* Architectural Grid / Datum Axes */}
          <line
            x1="60"
            y1="336"
            x2="740"
            y2="336"
            stroke={svgColors.datum}
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text x="64" y="330" fill={svgColors.label} fontSize="10" fontFamily="JetBrains Mono, monospace">
            ОТМ. 0.000
          </text>

          {/* LEVEL +5: ROOF / КРОВЛЯ */}
          <g transform={`translate(0, ${dy.roof})`}>
            <rect
              x="160"
              y="72"
              width="480"
              height="12"
              fill={svgColors.slab}
              stroke={svgColors.slabStroke}
              strokeWidth="1.2"
            />
            {/* Roof parapet + safety railing */}
            <rect x="160" y="56" width="10" height="16" fill={svgColors.slab} stroke={svgColors.slabStroke} />
            <rect x="630" y="56" width="10" height="16" fill={svgColors.slab} stroke={svgColors.slabStroke} />
            <line x1="165" y1="50" x2="635" y2="50" stroke={svgColors.slabStroke} strokeWidth="1" strokeDasharray="3 3" />
            <text x="86" y="76" fill={svgColors.label} fontSize="11" fontFamily="JetBrains Mono, monospace">
              +5 КРОВЛЯ
            </text>

            {/* Mechanics: Rooftop Chillers & AHU (#22D3EE) */}
            <g
              opacity={layerOpacity('mechanics')}
              onClick={() => setActiveSystem('mechanics')}
              className="cursor-pointer"
            >
              {/* AHU / ПВУ */}
              <rect x="200" y="42" width="110" height="30" rx="2" fill={svgColors.mechFill} stroke="#22D3EE" strokeWidth="1.5" />
              <text x="218" y="61" fill={svgColors.mechText} fontSize="10" fontFamily="JetBrains Mono, monospace">
                ПВУ / AHU
              </text>
              {/* Twin V-Coil Chillers */}
              <rect x="445" y="38" width="150" height="34" rx="2" fill={svgColors.mechFill} stroke="#22D3EE" strokeWidth="1.5" />
              <circle cx="476" cy="55" r="7.5" fill="none" stroke="#22D3EE" strokeWidth="1.3" />
              <circle cx="502" cy="55" r="7.5" fill="none" stroke="#22D3EE" strokeWidth="1.3" />
              <circle cx="546" cy="55" r="7.5" fill="none" stroke="#22D3EE" strokeWidth="1.3" />
              <circle cx="572" cy="55" r="7.5" fill="none" stroke="#22D3EE" strokeWidth="1.3" />
              <text x="514" y="34" fill={svgColors.mechText} fontSize="9" fontFamily="JetBrains Mono, monospace">
                КР-01 / 02
              </text>
            </g>
          </g>

          {/* LEVELS +4, +3, +2: TYPICAL FLOORS */}
          {[
            { label: '+4 ЭТАЖ', y: 138, offset: dy.f4, floorNum: 4 },
            { label: '+3 ЭТАЖ', y: 202, offset: dy.f3, floorNum: 3 },
            { label: '+2 ЭТАЖ', y: 266, offset: dy.f2, floorNum: 2 },
          ].map((floor) => (
            <g key={floor.label} transform={`translate(0, ${floor.offset})`}>
              {/* Architectural shell */}
              <rect
                x="168"
                y={floor.y - 54}
                width="464"
                height="54"
                fill={svgColors.shell}
                stroke={svgColors.shellStroke}
                strokeWidth="1.2"
              />
              {/* Floor slab */}
              <rect x="164" y={floor.y} width="472" height="10" fill={svgColors.slab} stroke={svgColors.slabStroke} strokeWidth="1" />
              <text x="86" y={floor.y - 22} fill={svgColors.label} fontSize="11" fontFamily="JetBrains Mono, monospace">
                {floor.label}
              </text>

              {/* Power floor panel (#F59E0B) */}
              <g
                opacity={layerOpacity('power')}
                onClick={() => setActiveSystem('power')}
                className="cursor-pointer"
              >
                <rect x="224" y={floor.y - 34} width="32" height="30" rx="2" fill={svgColors.powerFill} stroke="#F59E0B" strokeWidth="1.3" />
                <text x="229" y={floor.y - 16} fill={svgColors.powerText} fontSize="9" fontFamily="JetBrains Mono, monospace">
                  ЩС
                </text>
              </g>

              {/* Mechanics HVAC plenum duct + Precision AC on +2 (#22D3EE) */}
              <g
                opacity={layerOpacity('mechanics')}
                onClick={() => setActiveSystem('mechanics')}
                className="cursor-pointer"
              >
                <rect x="442" y={floor.y - 47} width="170" height="9" rx="1" fill={svgColors.mechFill} stroke="#22D3EE" strokeWidth="1.2" />
                {floor.floorNum === 2 && (
                  <>
                    <rect x="272" y={floor.y - 38} width="64" height="34" rx="2" fill={svgColors.mechFill} stroke="#22D3EE" strokeWidth="1.4" />
                    <text x="277" y={floor.y - 18} fill={svgColors.mechText} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                      ПРЕЦ.АС
                    </text>
                  </>
                )}
              </g>

              {/* Automation central BMS / PLC rack (#10B981) */}
              <g
                opacity={layerOpacity('automation')}
                onClick={() => setActiveSystem('automation')}
                className="cursor-pointer"
              >
                <rect x="372" y={floor.y - 40} width="56" height="36" rx="2" fill={svgColors.bmsFill} stroke="#10B981" strokeWidth="1.5" />
                <text x="380" y={floor.y - 18} fill={svgColors.bmsText} fontSize="9" fontFamily="JetBrains Mono, monospace">
                  {floor.floorNum === 3 ? 'SCADA' : 'BMS'}
                </text>
              </g>

              {/* SKS (#84CC16): 19" 42U Telecom / Cross-Connect Racks & Horizontal Trays */}
              <g
                opacity={layerOpacity('sks')}
                onClick={() => setActiveSystem('sks')}
                className="cursor-pointer"
              >
                {/* Horizontal structured cable tray */}
                <line
                  x1="442"
                  y1={floor.y - 34}
                  x2="585"
                  y2={floor.y - 34}
                  stroke="#84CC16"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                />
                {floor.floorNum <= 3 && (
                  <>
                    <rect
                      x="546"
                      y={floor.y - 34}
                      width="66"
                      height="30"
                      rx="2"
                      fill={svgColors.sksFill}
                      stroke="#84CC16"
                      strokeWidth="1.4"
                    />
                    <text x="553" y={floor.y - 16} fill={svgColors.sksText} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                      {floor.floorNum === 2 ? 'СКС ODF' : 'СКС 42U'}
                    </text>
                  </>
                )}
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
              fill={svgColors.shell}
              stroke={svgColors.shellStroke}
              strokeWidth="1.2"
            />
            <rect x="160" y="336" width="480" height="10" fill={svgColors.slab} stroke={svgColors.slabStroke} strokeWidth="1.2" />
            <text x="86" y="310" fill={svgColors.label} fontSize="11" fontFamily="JetBrains Mono, monospace">
              +1 ЛОББИ
            </text>

            {/* SKUD Turnstiles & Access Zone (#F97316) */}
            <g
              opacity={layerOpacity('skud')}
              onClick={() => setActiveSystem('skud')}
              className="cursor-pointer"
            >
              <rect x="310" y="302" width="180" height="32" rx="2" fill={svgColors.skudFill} stroke="#F97316" strokeWidth="1.5" />
              <line x1="355" y1="302" x2="355" y2="334" stroke="#F97316" strokeWidth="1.2" />
              <line x1="400" y1="302" x2="400" y2="334" stroke="#F97316" strokeWidth="1.2" />
              <line x1="445" y1="302" x2="445" y2="334" stroke="#F97316" strokeWidth="1.2" />
              <text x="366" y="296" fill={svgColors.skudText} fontSize="10" fontFamily="JetBrains Mono, monospace">
                СКУД · 4 ПРОХОДА
              </text>
            </g>

            {/* CCTV Cameras + Cobalt FOV Cones (#3B82F6) */}
            <g
              opacity={layerOpacity('cctv')}
              onClick={() => setActiveSystem('cctv')}
              className="cursor-pointer"
            >
              <polygon points="184,284 268,334 184,334" fill={svgColors.cctvFill} stroke="#3B82F6" strokeWidth="1.2" />
              <circle cx="184" cy="284" r="5" fill="#3B82F6" />
              <polygon points="616,284 532,334 616,334" fill={svgColors.cctvFill} stroke="#3B82F6" strokeWidth="1.2" />
              <circle cx="616" cy="284" r="5" fill="#3B82F6" />
              <text x="546" y="292" fill={svgColors.cctvText} fontSize="10" fontFamily="JetBrains Mono, monospace">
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
                <rect x="498" y="302" width="38" height="28" rx="2" fill={svgColors.fireFill} stroke="#EF4444" strokeWidth="1.5" />
                <text x="502" y="320" fill={svgColors.fireText} fontSize="9" fontFamily="JetBrains Mono, monospace">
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
              fill={svgColors.basementFill}
              stroke={svgColors.shellStroke}
              strokeWidth="1.2"
            />
            <rect x="152" y="408" width="496" height="10" fill={svgColors.slab} stroke={svgColors.slabStroke} strokeWidth="1.2" />
            <text x="86" y="382" fill={svgColors.label} fontSize="11" fontFamily="JetBrains Mono, monospace">
              -1 ПОДВАЛ
            </text>

            {/* Power: 10kV entry + ГРЩ & АВР (#F59E0B) */}
            <g
              opacity={layerOpacity('power')}
              onClick={() => setActiveSystem('power')}
              className="cursor-pointer"
            >
              <line x1="112" y1="382" x2="184" y2="382" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 2" />
              <rect x="184" y="358" width="150" height="44" rx="2" fill={svgColors.powerFill} stroke="#F59E0B" strokeWidth="1.6" />
              <text x="196" y="384" fill={svgColors.powerText} fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                ГРЩ-0.4 кВ / АВР
              </text>
            </g>

            {/* Mechanics: ИТП & КНС (#22D3EE) */}
            <g
              opacity={layerOpacity('mechanics')}
              onClick={() => setActiveSystem('mechanics')}
              className="cursor-pointer"
            >
              <rect x="450" y="358" width="166" height="44" rx="2" fill={svgColors.mechFill} stroke="#22D3EE" strokeWidth="1.6" />
              <text x="468" y="384" fill={svgColors.mechText} fontSize="10.5" fontFamily="JetBrains Mono, monospace">
                ИТП / НАСОСЫ КНС
              </text>
            </g>
          </g>

          {/* VERTICAL RISER TRUNKS */}
          <line
            x1="240"
            y1={108 + dy.f4}
            x2="240"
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
            x1="514"
            y1={72 + dy.roof}
            x2="514"
            y2={358 + dy.basement}
            stroke="#22D3EE"
            strokeWidth="3"
            opacity={layerOpacity('mechanics')}
          />
          {/* SKS Lime Optical Fiber Backbone Riser (+1..+4) */}
          <line
            x1="578"
            y1={108 + dy.f4}
            x2="578"
            y2={302 + dy.lobby}
            stroke="#84CC16"
            strokeWidth="2.8"
            opacity={layerOpacity('sks')}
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
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <TwinSystemIcon name={activeDef.iconName} color={activeDef.color} className="h-3.5 w-3.5" />
              {activeDef.shortName}
            </span>
            {activeDef.poiTelemetry.map((poi) => (
              <span
                key={poi.id}
                className="font-mono tabular-nums text-[var(--text-muted)]"
              >
                {poi.label}:{' '}
                <strong className="text-[var(--text-primary)]">
                  {poi.metric} {poi.unit}
                </strong>
              </span>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[var(--text-muted)]">
            {visibleSystems.map((sys) => (
              <button
                key={sys.slug}
                type="button"
                onClick={() => setActiveSystem(sys.slug)}
                className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-2 py-1 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: sys.color }}
                  aria-hidden="true"
                />
                <TwinSystemIcon name={sys.iconName} color={sys.color} className="h-3 w-3" />
                <span className="text-[var(--text-primary)]">{sys.shortName}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
