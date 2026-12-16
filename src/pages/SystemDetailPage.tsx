import { AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, Shield } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SystemIcon } from '../components/ui/SystemIcon';
import type { AuditPrefillState } from '../data/configurator';
import { getSystemBySlug, getVisibleSystems, type PprSchedule } from '../data/systems';
import { NotFoundPage } from './NotFoundPage';

type PprTabKey = keyof PprSchedule;

const PPR_TABS: ReadonlyArray<{ key: PprTabKey; label: string; code: string }> = [
  { key: 'monthly', label: 'Ежемесячно', code: 'M-30' },
  { key: 'quarterly', label: 'Ежеквартально', code: 'Q-90' },
  { key: 'seasonal', label: 'Сезонно', code: 'S-180' },
];

export function SystemDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const system = getSystemBySlug(slug ?? '');
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const [activeTab, setActiveTab] = useState<PprTabKey>('monthly');

  if (!system) {
    return <NotFoundPage />;
  }

  const prefillState: AuditPrefillState = {
    systems: [system.slug],
    summaryNote: `Запрос технического аудита и регламента ППР по системе: ${system.name} (${system.code}).`,
  };

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = PPR_TABS[(index + 1) % PPR_TABS.length];
      setActiveTab(next.key);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = PPR_TABS[(index - 1 + PPR_TABS.length) % PPR_TABS.length];
      setActiveTab(prev.key);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveTab(PPR_TABS[0].key);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveTab(PPR_TABS[PPR_TABS.length - 1].key);
    }
  }

  return (
    <div className="bg-[#0A0D12]">
      {/* Technical Passport Header */}
      <section className="border-b border-[#263040] bg-[#0A0D12]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <nav aria-label="Хлебные крошки" className="mb-5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-[#94A3B8]">
            <Link to="/" className="transition-colors hover:text-[#F1F5F9]">
              Главная
            </Link>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[#64748B]" />
            <span>Системы</span>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[#64748B]" />
            <span className="text-[#F1F5F9]">{system.shortName}</span>
          </nav>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-8">
              <div className="inline-flex flex-wrap items-center gap-2.5 rounded-[4px] border border-[#263040] bg-[#11161E] px-3 py-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: system.color }}
                />
                <SystemIcon
                  name={system.iconName}
                  color={system.color}
                  className="h-4 w-4 shrink-0"
                />
                <span className="font-mono text-xs font-semibold tabular-nums text-[#F1F5F9]">
                  {system.code}
                </span>
                <span className="font-mono text-xs text-[#94A3B8]">
                  · {system.levelLabel}
                </span>
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-[#F1F5F9] sm:text-4xl">
                {system.name}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                {system.summary}
              </p>
            </div>

            <div className="rounded-[6px] border border-[#263040] bg-[#11161E] p-4 lg:col-span-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]">
                Перейти к другому контуру
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {visibleSystems.map((item) => {
                  const isCurrent = item.slug === system.slug;
                  return (
                    <Link
                      key={item.slug}
                      to={`/systems/${item.slug}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isCurrent
                          ? 'border-[#22D3EE]/70 bg-[#18202B] text-[#F1F5F9]'
                          : 'border-[#263040] bg-[#0A0D12] text-[#94A3B8] hover:border-[#3A475C] hover:text-[#F1F5F9]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.shortName}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SLA Metrics Bar */}
      <section aria-label="Показатели SLA системы" className="border-b border-[#263040] bg-[#11161E]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-1 divide-y divide-[#263040] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {system.sla.map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between gap-2 py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0"
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                  {item.label}
                </dt>
                <dd
                  className="font-mono text-2xl font-semibold tabular-nums"
                  style={{ color: system.color }}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Scope of Equipment */}
      <section className="border-b border-[#263040] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow={`${system.code} · Состав оборудования`}
            title="Область обслуживания"
            subtitle="Узлы, магистрали и программно-аппаратные компоненты, входящие в регламентный контур."
          />

          <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
            {system.scope.map((item, idx) => (
              <li
                key={item}
                className="flex items-start gap-3 rounded-[4px] border border-[#263040] bg-[#11161E] p-4"
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold tabular-nums text-[#94A3B8]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-sm leading-relaxed text-[#F1F5F9]">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Accessible PPR Schedule Tabs */}
      <section className="border-b border-[#263040] bg-[#11161E]/40 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Технологические карты"
            title="Регламент планово-предупредительных работ (ППР)"
            subtitle="Периодичность и состав обязательных операций для поддержания проектного ресурса оборудования."
          />

          <div className="mt-8 rounded-[6px] border border-[#263040] bg-[#11161E]">
            <div
              role="tablist"
              aria-label="Периодичность ППР"
              className="flex flex-wrap border-b border-[#263040] bg-[#0A0D12]/60 p-1.5"
            >
              {PPR_TABS.map((tab, index) => {
                const isSelected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    id={`ppr-tab-${tab.key}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`ppr-panel-${tab.key}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={`inline-flex items-center gap-2 rounded-[4px] border px-4 py-2.5 text-sm font-medium transition-colors ${
                      isSelected
                        ? 'border-[#263040] bg-[#18202B] text-[#F1F5F9]'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                      {tab.code}
                    </span>
                  </button>
                );
              })}
            </div>

            {PPR_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              if (!isSelected) {
                return null;
              }
              return (
                <div
                  key={tab.key}
                  id={`ppr-panel-${tab.key}`}
                  role="tabpanel"
                  aria-labelledby={`ppr-tab-${tab.key}`}
                  className="p-5 sm:p-6"
                >
                  <ul className="space-y-3">
                    {system.ppr[tab.key].map((task) => (
                      <li
                        key={task}
                        className="flex items-start gap-3 rounded-[4px] border border-[#263040] bg-[#0A0D12]/70 p-4 text-sm leading-relaxed text-[#F1F5F9]"
                      >
                        <CheckCircle2
                          aria-hidden="true"
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: system.color }}
                        />
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Prevented Risks Matrix */}
      <section className="border-b border-[#263040] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Управление надёжностью"
            title="Предотвращаемые риски и аварийные сценарии"
          />

          <div className="mt-8 overflow-hidden rounded-[6px] border border-[#263040] bg-[#11161E]">
            <div className="hidden grid-cols-12 border-b border-[#263040] bg-[#0A0D12]/70 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8] md:grid">
              <div className="col-span-5">Риск / Аварийный сценарий</div>
              <div className="col-span-7">Инженерная профилактика</div>
            </div>
            <div className="divide-y divide-[#263040]">
              {system.risks.map((risk) => (
                <div
                  key={risk.title}
                  className="grid grid-cols-1 gap-4 p-5 md:grid-cols-12 md:items-start"
                >
                  <div className="flex items-start gap-2.5 md:col-span-5">
                    <AlertTriangle
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    />
                    <p className="text-sm font-medium text-[#F1F5F9]">{risk.title}</p>
                  </div>
                  <div className="flex items-start gap-2.5 md:col-span-7">
                    <Shield
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                    />
                    <p className="text-sm leading-relaxed text-[#94A3B8]">
                      {risk.mitigation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* System CTA */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 rounded-[6px] border border-[#263040] bg-[#11161E] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#22D3EE]">
                Аудит контура · {system.code}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#F1F5F9]">
                Запросить аудит системы «{system.shortName}»
              </h2>
              <p className="max-w-2xl text-sm text-[#94A3B8]">
                Форма заявки автоматически предзаполнится выбранным инженерным контуром для
                подготовки регламента ППР.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/contacts?system=${system.slug}`}
                state={prefillState}
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
              >
                <span>Перейти к заявке</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                to="/comprehensive"
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#263040] bg-[#18202B] px-4 py-3 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60"
              >
                <span>Собрать комплексное ТО</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
