import { AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, Shield } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Reveal } from '../components/ui/Motion';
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
    summaryNote: `Запрос расчёта КП и регламента ППР по системе: ${system.name} (${system.code}).`,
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
    <div className="bg-[var(--bg-canvas)]">
      {/* Technical Passport Header */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <nav
            aria-label="Хлебные крошки"
            className="mb-5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-[var(--text-muted)]"
          >
            <Link to="/" className="transition-colors hover:text-[var(--text-primary)]">
              Главная
            </Link>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Системы</span>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="text-[var(--text-primary)]">{system.shortName}</span>
          </nav>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-8">
              <div className="inline-flex flex-wrap items-center gap-2.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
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
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                  {system.code}
                </span>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  · {system.levelLabel}
                </span>
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {system.name}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                {system.summary}
              </p>
            </div>

            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:col-span-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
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
      <section
        aria-label="Показатели SLA системы"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {system.sla.map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between gap-2 py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0"
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {item.label}
                </dt>
                <dd className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Scope of Equipment */}
      <section className="border-b border-[var(--border-subtle)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow={`${system.code} · Состав оборудования`}
              title="Область обслуживания"
              subtitle="Узлы, магистрали и программно-аппаратные компоненты, входящие в регламентный контур."
            />

            <ul className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
              {system.scope.map((item, idx) => (
                <li
                  key={item}
                  className="flex items-start gap-3 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm leading-relaxed text-[var(--text-primary)]">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Accessible PPR Schedule Tabs */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Технологические карты"
              title="Регламент планово-предупредительных работ (ППР)"
              subtitle="Периодичность и состав обязательных операций для поддержания проектного ресурса оборудования."
            />

            <div className="mt-8 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div
                role="tablist"
                aria-label="Периодичность ППР"
                className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-1.5"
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
                          ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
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
                    className="kontur-panel-fade p-5 sm:p-6"
                  >
                    <ul className="space-y-3">
                      {system.ppr[tab.key].map((task) => (
                        <li
                          key={task}
                          className="flex items-start gap-3 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed text-[var(--text-primary)]"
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
          </Reveal>
        </div>
      </section>

      {/* Prevented Risks Matrix */}
      <section className="border-b border-[var(--border-subtle)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Управление надёжностью"
              title="Предотвращаемые риски и аварийные сценарии"
            />

            <div className="mt-8 overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="hidden grid-cols-12 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] md:grid">
                <div className="col-span-5">Риск / Аварийный сценарий</div>
                <div className="col-span-7">Инженерная профилактика</div>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {system.risks.map((risk) => (
                  <div
                    key={risk.title}
                    className="grid grid-cols-1 gap-4 p-5 md:grid-cols-12 md:items-start"
                  >
                    <div className="flex items-start gap-2.5 md:col-span-5">
                      <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warn)]"
                      />
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {risk.title}
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 md:col-span-7">
                      <Shield
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-ok)]"
                      />
                      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                        {risk.mitigation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* System CTA */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col gap-6 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                  Расчёт КП по контуру · {system.code}
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Запросить расчёт ТО системы «{system.shortName}»
                </h2>
                <p className="max-w-2xl text-sm text-[var(--text-muted)]">
                  Форма запроса автоматически предзаполнится выбранным инженерным контуром —
                  прикрепите ТЗ и регламенты для подготовки КП.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={`/contacts?system=${system.slug}`}
                  state={prefillState}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                >
                  <span>Направить ТЗ по системе</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  to="/comprehensive"
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
                >
                  <span>Подобрать комплексное ТО</span>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
