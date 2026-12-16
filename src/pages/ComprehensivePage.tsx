import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SystemIcon } from '../components/ui/SystemIcon';
import type { SystemSlug } from '../config/features';
import type { BuildingType } from '../data/cases';
import {
  AREA_TIERS,
  BUILDING_TYPES,
  calculateMaintenancePlan,
  type AreaTier,
  type AuditPrefillState,
} from '../data/configurator';
import { getVisibleSystems } from '../data/systems';

const COMPARISON_ROWS = [
  {
    criterion: 'Ответственность на стыке систем',
    fragmented: 'Подрядчики по ОВиК, BMS и электрике перекладывают причину сбоя друг на друга.',
    unified: 'Единый главный инженер объекта и сквозная ответственность за все смежные узлы.',
  },
  {
    criterion: 'График выездов и ППР',
    fragmented: 'Разрозненные визиты, дублирование допусков и несогласованные отключения.',
    unified: 'Синхронизированный календарь ППР с единым журналом работ и окнами обслуживания.',
  },
  {
    criterion: 'Диспетчеризация и реакция',
    fragmented: 'Разные телефоны аварийных служб, нет общей картины телеметрии здания.',
    unified: 'Единая диспетчерская 24/7, реакция менее 15 минут и общий мониторинг BMS.',
  },
  {
    criterion: 'Документооборот и отчётность',
    fragmented: '4–6 договоров, разные форматы актов и непрозрачная история ремонтов.',
    unified: 'Один договор, единый электронный паспорт объекта и ежемесячный KPI-отчёт.',
  },
] as const;

export function ComprehensivePage() {
  const navigate = useNavigate();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  const [buildingType, setBuildingType] = useState<BuildingType>('business-center');
  const [areaTier, setAreaTier] = useState<AreaTier>('5k-20k');
  const [selectedSystems, setSelectedSystems] = useState<SystemSlug[]>(() =>
    visibleSystems.map((s) => s.slug)
  );

  const plan = useMemo(
    () =>
      calculateMaintenancePlan({
        buildingType,
        areaTier,
        systems: selectedSystems,
      }),
    [buildingType, areaTier, selectedSystems]
  );

  function toggleSystem(slug: SystemSlug) {
    setSelectedSystems((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  }

  function handleTransferToAudit() {
    if (!plan.valid) {
      return;
    }
    const prefill: AuditPrefillState = {
      buildingType,
      areaTier,
      systems: selectedSystems,
      summaryNote: plan.summaryNote,
    };
    navigate('/contacts', { state: prefill });
  }

  return (
    <div className="bg-[#0A0D12]">
      {/* Header & Comparison */}
      <section className="border-b border-[#263040] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            eyebrow="Единый договор эксплуатации"
            title="Комплексное ТО инженерных систем здания"
            subtitle="Объединяем обслуживание силовых, механических, автоматизированных и слаботочных систем в одном регламенте с прозрачным SLA и единой точкой ответственности."
          />

          <div className="mt-10 overflow-hidden rounded-[6px] border border-[#263040] bg-[#11161E]">
            <div className="hidden grid-cols-12 border-b border-[#263040] bg-[#0A0D12]/80 px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8] lg:grid">
              <div className="col-span-3">Критерий</div>
              <div className="col-span-4">Разрозненные подрядчики</div>
              <div className="col-span-5 text-[#22D3EE]">Единый инженерный контракт</div>
            </div>
            <div className="divide-y divide-[#263040]">
              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.criterion}
                  className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-start"
                >
                  <div className="font-semibold text-sm text-[#F1F5F9] lg:col-span-3">
                    {row.criterion}
                  </div>
                  <div className="flex items-start gap-2.5 text-sm text-[#94A3B8] lg:col-span-4">
                    <XCircle
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]"
                    />
                    <span>{row.fragmented}</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-sm text-[#F1F5F9] lg:col-span-5">
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                    />
                    <span>{row.unified}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Maintenance Scope Configurator */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Конфигуратор объёма ТО"
            title="Расчёт состава бригады и регламента ППР"
            subtitle="Укажите тип объекта, площадь и обслуживаемые контуры, чтобы сформировать предварительный план эксплуатации и передать его в заявку на аудит."
          />

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Controls Column */}
            <div className="space-y-6 rounded-[6px] border border-[#263040] bg-[#11161E] p-5 sm:p-6 lg:col-span-5">
              {/* Building Type */}
              <fieldset>
                <legend className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9]">
                  1. Тип объекта
                </legend>
                <div className="mt-3 grid grid-cols-1 gap-2">
                  {BUILDING_TYPES.map((item) => {
                    const active = buildingType === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBuildingType(item.value)}
                        className={`rounded-[4px] border p-3 text-left transition-colors ${
                          active
                            ? 'border-[#22D3EE] bg-[#18202B] text-[#F1F5F9]'
                            : 'border-[#263040] bg-[#0A0D12] text-[#94A3B8] hover:border-[#3A475C] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <span className="block text-sm font-semibold">{item.label}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[#94A3B8]">
                          {item.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Area Tier */}
              <fieldset>
                <legend className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9]">
                  2. Площадь здания
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {AREA_TIERS.map((tier) => {
                    const active = areaTier === tier.value;
                    return (
                      <button
                        key={tier.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAreaTier(tier.value)}
                        className={`rounded-[4px] border px-3 py-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                          active
                            ? 'border-[#22D3EE] bg-[#18202B] text-[#F1F5F9]'
                            : 'border-[#263040] bg-[#0A0D12] text-[#94A3B8] hover:border-[#3A475C] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Systems */}
              <fieldset>
                <div className="flex items-center justify-between gap-2">
                  <legend className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9]">
                    3. Инженерные системы
                  </legend>
                  <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                    {selectedSystems.length} / {visibleSystems.length}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {visibleSystems.map((sys) => {
                    const active = selectedSystems.includes(sys.slug);
                    return (
                      <button
                        key={sys.slug}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSystem(sys.slug)}
                        className={`flex w-full items-center justify-between gap-3 rounded-[4px] border px-3.5 py-2.5 text-left text-sm transition-colors ${
                          active
                            ? 'border-[#22D3EE]/70 bg-[#18202B] text-[#F1F5F9]'
                            : 'border-[#263040] bg-[#0A0D12] text-[#94A3B8] hover:border-[#3A475C] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: sys.color }}
                          />
                          <SystemIcon
                            name={sys.iconName}
                            color={sys.color}
                            className="h-4 w-4 shrink-0"
                          />
                          <span className="truncate font-medium">{sys.shortName}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#94A3B8]">
                          {sys.code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {/* Live Result Panel */}
            <div className="rounded-[6px] border border-[#263040] bg-[#11161E] p-5 sm:p-7 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263040] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#22D3EE]">
                    Сводный профиль эксплуатации
                  </p>
                  <h3 className="mt-1 text-xl font-semibold text-[#F1F5F9]">
                    Предварительный регламент ППР
                  </h3>
                </div>
                <span className="rounded-[4px] border border-[#263040] bg-[#0A0D12] px-2.5 py-1 font-mono text-[11px] text-[#94A3B8]">
                  БЕЗ СТОИМОСТИ · ПО АУДИТУ
                </span>
              </div>

              {!plan.valid ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-6 flex items-start gap-3 rounded-[4px] border border-[#F59E0B]/40 bg-[#0A0D12] p-5"
                >
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#F1F5F9]">
                      Не выбрана ни одна инженерная система
                    </p>
                    <p className="mt-1 text-sm text-[#94A3B8]">{plan.summaryNote}</p>
                  </div>
                </div>
              ) : (
                <>
                  <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12] p-4">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#94A3B8]">
                        <Users aria-hidden="true" className="h-3.5 w-3.5 text-[#22D3EE]" />
                        <span>Рекомендуемая бригада</span>
                      </dt>
                      <dd className="mt-2 text-sm font-semibold text-[#F1F5F9]">
                        {plan.teamSizeLabel}
                      </dd>
                    </div>
                    <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12] p-4">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#94A3B8]">
                        <Clock aria-hidden="true" className="h-3.5 w-3.5 text-[#22D3EE]" />
                        <span>Периодичность визитов</span>
                      </dt>
                      <dd className="mt-2 text-sm font-semibold text-[#F1F5F9]">
                        {plan.visitFrequency}
                      </dd>
                    </div>
                    <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12] p-4">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#94A3B8]">
                        <ShieldCheck
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-[#10B981]"
                        />
                        <span>Целевой SLA</span>
                      </dt>
                      <dd className="mt-2 text-sm font-semibold text-[#F1F5F9]">
                        {plan.responseSla}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-6 space-y-4">
                    <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#94A3B8]">
                      <ClipboardList aria-hidden="true" className="h-4 w-4 text-[#22D3EE]" />
                      <span>Сводный перечень регламентных работ</span>
                    </div>

                    {plan.pprChecklist.map((group) => (
                      <div
                        key={group.period}
                        className="rounded-[4px] border border-[#263040] bg-[#0A0D12]/70 p-4"
                      >
                        <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#F1F5F9]">
                          {group.title}
                        </h4>
                        <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                          {group.items.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[#22D3EE]"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <p className="mt-6 rounded-[4px] border border-[#263040] bg-[#0A0D12]/60 p-3.5 text-xs leading-relaxed text-[#94A3B8]">
                Ориентировочный состав регламента ППР. Точный расчёт формируется после
                выездного инженерного аудита.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={!plan.valid}
                  onClick={handleTransferToAudit}
                  className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Передать состав в заявку на аудит</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </button>
                {!plan.valid ? (
                  <span className="text-xs text-[#94A3B8]">
                    Выберите хотя бы одну систему слева для отправки состава.
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
