import { ArrowRight, ArrowUpRight, Check, FileSpreadsheet, Layers, Phone } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/ui/Motion';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SystemIcon } from '../components/ui/SystemIcon';
import { SITE_CONFIG } from '../config/site';
import { getVisibleSystems } from '../data/systems';

const WORKFLOW_STAGES = [
  {
    step: '01',
    code: 'TZ-INTAKE',
    title: 'Приём ТЗ и регламентов',
    summary:
      'Заказчик направляет техническое задание, перечень оборудования и регламенты эксплуатации. Выездное обследование проводится только после согласования ТЗ/КП или по итогам торгов.',
    deliverables: [
      'Анализ спецификации узлов, паспортов и технологических карт',
      'Уточнение режима работы объекта и требований к доступности',
      'Определение перечня обслуживаемых инженерных контуров',
    ],
  },
  {
    step: '02',
    code: 'KP-CONTRACT',
    title: 'Расчёт КП и договор ТО',
    summary:
      'Формирование коммерческого предложения, календарного графика планово-предупредительных работ (ППР), состава бригады и условий SLA.',
    deliverables: [
      'Прозрачный расчёт стоимости по регламентам и объёму оборудования',
      'Согласование графика ППР и матриц ответственности по узлам',
      'Фиксация параметров SLA и подписание договора на ТО',
    ],
  },
  {
    step: '03',
    code: 'OPS-PPR',
    title: 'Регламентное ТО и сопровождение',
    summary:
      'Выполнение плановых работ по утверждённому графику, ведение электронных журналов эксплуатации, сезонные испытания и техническая поддержка по договору.',
    deliverables: [
      'Ежемесячные, ежеквартальные и сезонные работы по техкартам',
      'Электронный журнал выполненных работ, протоколы и фотофиксация',
      'Оперативная техподдержка и отчётность по KPI доступности',
    ],
  },
] as const;

export function HomePage() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const phoneHref = `tel:${SITE_CONFIG.phone.replace(/[^\d+]/g, '')}`;

  return (
    <div className="bg-[var(--bg-canvas)]">
      {/* Engineering Command Hero Header Bar */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-4 lg:col-span-8">
              <div className="inline-flex flex-wrap items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-[1px] bg-[var(--accent-primary)]"
                />
                <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  DIGITAL TWIN · B2B ЭКСПЛУАТАЦИЯ ЗДАНИЙ
                </span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                Техническое обслуживание инженерных систем зданий
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                Единый инженерный подрядчик для бизнес-центров, ЦОД, логистических терминалов и
                производственных корпусов: регламентные ППР, тепловизионная диагностика,
                диспетчеризация BMS и сопровождение по SLA.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col xl:flex-row xl:justify-end">
              <Link
                to="/contacts"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <span>Направить ТЗ</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </Link>
              <Link
                to="/comprehensive"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Layers aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span>Подобрать состав ТО</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SLA Metrics Strip */}
      <section
        aria-label="Показатели SLA"
        className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {SITE_CONFIG.slaMetrics.map((metric) => (
              <div
                key={metric.label}
                className="flex flex-col justify-between gap-2 py-5 sm:px-4 lg:px-6 first:sm:pl-0 last:lg:pr-0"
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {metric.label}
                </dt>
                <dd className="flex items-baseline gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)] sm:text-3xl">
                  <span>{metric.value}</span>
                  {metric.unit ? (
                    <span className="text-sm font-normal text-[var(--accent-primary)]">
                      {metric.unit}
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Technical Engineering Index */}
      <section className="border-b border-[var(--border-subtle)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeader
                eyebrow="Инженерный реестр · Контуры ТО"
                title="Обслуживаемые инженерные системы"
                subtitle="Каждый контур ведётся по выделенной технологической карте ППР с контролем параметров, журналом профилактики и закреплённой ответственностью."
              />
              <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                АКТИВНЫХ КОНТУРОВ: {visibleSystems.length}
              </span>
            </div>
          </Reveal>

          <Reveal delayMs={60}>
            <div className="mt-10 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {visibleSystems.map((system) => {
                const primarySla = system.sla[0];
                return (
                  <article
                    key={system.slug}
                    className="grid grid-cols-1 gap-6 p-5 transition-colors hover:bg-[var(--bg-elevated)]/60 sm:p-6 lg:grid-cols-12 lg:items-start"
                  >
                    <div className="space-y-2.5 lg:col-span-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: system.color }}
                        />
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                          {system.code}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          · {system.levelLabel}
                        </span>
                      </div>
                      <h3 className="flex items-start gap-2.5 text-lg font-semibold text-[var(--text-primary)]">
                        <SystemIcon
                          name={system.iconName}
                          color={system.color}
                          className="mt-1 h-5 w-5 shrink-0"
                        />
                        <span>{system.name}</span>
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                        {system.summary}
                      </p>
                    </div>

                    <div className="lg:col-span-5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                        Ключевые узлы в контуре
                      </p>
                      <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-primary)]">
                        {system.scope.slice(0, 3).map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              aria-hidden="true"
                              className="mt-0.5 h-4 w-4 shrink-0"
                              style={{ color: system.color }}
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      {primarySla ? (
                        <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                            {primarySla.label}
                          </p>
                          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                            {primarySla.value}
                          </p>
                        </div>
                      ) : null}

                      <Link
                        to={`/systems/${system.slug}`}
                        className="inline-flex items-center justify-between gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <span>Паспорт системы</span>
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Порядок работы"
              title="От приёма ТЗ до регламентного обслуживания"
              subtitle="Понятный трёхэтапный цикл подготовки КП и ввода объекта в плановую эксплуатацию с измеримыми точками контроля."
            />
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {WORKFLOW_STAGES.map((stage, idx) => (
              <Reveal key={stage.step} delayMs={idx * 70}>
                <div className="kontur-card-hover flex h-full flex-col justify-between rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                      <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
                        {stage.step}
                      </span>
                      <span className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                        {stage.code}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-[var(--text-primary)]">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                      {stage.summary}
                    </p>
                  </div>

                  <ul className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed text-[var(--text-primary)]">
                    {stage.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-[1px] bg-[var(--accent-primary)]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* TZ & KP Callout Banner */}
      <section className="border-b border-[var(--border-subtle)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid grid-cols-1 gap-8 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:p-10">
              <div className="space-y-4 lg:col-span-8">
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[var(--status-ok)]">
                  <FileSpreadsheet aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>Единый инженерный контракт · Расчёт по документам</span>
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Расчёт КП по вашему ТЗ и регламентам
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                  Объединяем обслуживание СКУД, видеонаблюдения, СКС, автоматики BMS, систем
                  ОВиК/кондиционирования/ИТП и электроснабжения ГРЩ под единым договором ТО —
                  подберите предварительный состав систем или сразу прикрепите ТЗ для расчёта.
                </p>
              </div>

              <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
                <Link
                  to="/comprehensive"
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)] lg:w-auto"
                >
                  <span>Открыть конфигуратор ТО</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                </Link>
                <Link
                  to="/contacts"
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] lg:w-auto"
                >
                  <span>Прикрепить ТЗ и регламенты</span>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Final KP CTA Band */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col gap-6 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                  Подготовка коммерческого предложения
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Направьте ТЗ на расчёт стоимости ТО
                </h2>
                <p className="max-w-2xl text-sm text-[var(--text-muted)]">
                  Передайте параметры объекта, перечень оборудования и регламенты — подготовим
                  коммерческое предложение и сводный график ППР за 1–2 рабочих дня.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={phoneHref}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 font-mono text-sm tabular-nums text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
                >
                  <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <span>{SITE_CONFIG.phone}</span>
                </a>
                <Link
                  to="/contacts"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                >
                  <span>Направить ТЗ</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
