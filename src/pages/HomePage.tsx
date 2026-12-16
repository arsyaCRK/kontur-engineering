import { ArrowRight, ArrowUpRight, Check, Layers, Phone } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SystemIcon } from '../components/ui/SystemIcon';
import { SITE_CONFIG } from '../config/site';
import { getVisibleSystems } from '../data/systems';

const WORKFLOW_STAGES = [
  {
    step: '01',
    code: 'AUDIT-INIT',
    title: 'Инженерный аудит',
    summary:
      'Выездное обследование ГРЩ, ИТП, чиллеров, BMS, СКУД и CCTV, инвентаризация узлов и дефектная ведомость.',
    deliverables: [
      'Паспортизация оборудования и аудит однолинейных схем',
      'Карта критических рисков и узких мест по контурам',
      'Расчёт состава бригады и графика ППР под режим объекта',
    ],
  },
  {
    step: '02',
    code: 'PPR-CYCLE',
    title: 'Регламент ППР',
    summary:
      'Ежемесячные, ежеквартальные и сезонные планово-предупредительные работы по утверждённым технологическим картам.',
    deliverables: [
      'Тепловизионный контроль, замеры параметров и чистка узлов',
      'Электронный журнал выполненных работ и фотофиксация',
      'Сезонная подготовка чиллеров, ИТП и уличных контуров',
    ],
  },
  {
    step: '03',
    code: 'OPS-24X7',
    title: 'Диспетчеризация 24/7',
    summary:
      'Круглосуточный мониторинг телеметрии BMS, приём заявок и оперативный выезд мобильной бригады с подменным ЗИП.',
    deliverables: [
      'Реакция дежурного инженера-диспетчера менее 15 минут',
      'Локализация аварий и переключение на резервные контуры',
      'Ежемесячная отчётность по KPI доступности и SLA',
    ],
  },
] as const;

export function HomePage() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const dispatchHref = `tel:${SITE_CONFIG.dispatchPhone24x7.replace(/[^\d+]/g, '')}`;

  return (
    <div className="bg-[#0A0D12]">
      {/* Engineering Command Hero Header Bar */}
      <section className="border-b border-[#263040] bg-[#0A0D12]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-4 lg:col-span-8">
              <div className="inline-flex flex-wrap items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-[1px] bg-[#22D3EE]"
                />
                <span className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#94A3B8]">
                  DIGITAL TWIN · B2B ЭКСПЛУАТАЦИЯ ЗДАНИЙ
                </span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-[#F1F5F9] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                Комплексное техническое обслуживание инженерных систем зданий
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                Единый инженерный подрядчик для бизнес-центров, логистических терминалов и
                производственных корпусов: регламентные ППР, тепловизионная диагностика,
                диспетчеризация BMS и аварийный выезд 24/7.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col xl:flex-row xl:justify-end">
              <Link
                to="/contacts"
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
              >
                <span>Запросить аудит</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                to="/comprehensive"
                className="inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#263040] bg-[#11161E] px-5 py-3 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:bg-[#18202B]"
              >
                <Layers aria-hidden="true" className="h-4 w-4 text-[#22D3EE]" />
                <span>Собрать состав ТО</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SLA Metrics Strip */}
      <section aria-label="Показатели SLA" className="border-b border-[#263040] bg-[#11161E]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-1 divide-y divide-[#263040] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {SITE_CONFIG.slaMetrics.map((metric) => (
              <div
                key={metric.label}
                className="flex flex-col justify-between gap-2 py-5 sm:px-4 lg:px-6 first:sm:pl-0 last:lg:pr-0"
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                  {metric.label}
                </dt>
                <dd className="flex items-baseline gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9] sm:text-3xl">
                  <span>{metric.value}</span>
                  {metric.unit ? (
                    <span className="text-sm font-normal text-[#22D3EE]">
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
      <section className="border-b border-[#263040] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeader
              eyebrow="Инженерный реестр · Контуры ТО"
              title="Обслуживаемые инженерные системы"
              subtitle="Каждый контур ведётся по выделенной технологической карте ППР с контролем параметров, журналом профилактики и закреплённой ответственностью."
            />
            <span className="shrink-0 font-mono text-xs tabular-nums text-[#94A3B8]">
              АКТИВНЫХ КОНТУРОВ: {visibleSystems.length}
            </span>
          </div>

          <div className="mt-10 divide-y divide-[#263040] overflow-hidden rounded-[6px] border border-[#263040] bg-[#11161E]">
            {visibleSystems.map((system) => {
              const primarySla = system.sla[0];
              return (
                <article
                  key={system.slug}
                  className="grid grid-cols-1 gap-6 p-5 transition-colors hover:bg-[#18202B]/60 sm:p-6 lg:grid-cols-12 lg:items-start"
                >
                  <div className="space-y-2.5 lg:col-span-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: system.color }}
                      />
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#F1F5F9]">
                        {system.code}
                      </span>
                      <span className="font-mono text-[11px] text-[#94A3B8]">
                        · {system.levelLabel}
                      </span>
                    </div>
                    <h3 className="flex items-start gap-2.5 text-lg font-semibold text-[#F1F5F9]">
                      <SystemIcon
                        name={system.iconName}
                        color={system.color}
                        className="mt-1 h-5 w-5 shrink-0"
                      />
                      <span>{system.name}</span>
                    </h3>
                    <p className="text-sm leading-relaxed text-[#94A3B8]">
                      {system.summary}
                    </p>
                  </div>

                  <div className="lg:col-span-5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                      Ключевые узлы в контуре
                    </p>
                    <ul className="mt-2.5 space-y-1.5 text-sm text-[#CBD5E1]">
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

                  <div className="flex flex-col justify-between gap-4 border-t border-[#263040] pt-4 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    {primarySla ? (
                      <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#94A3B8]">
                          {primarySla.label}
                        </p>
                        <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#F1F5F9]">
                          {primarySla.value}
                        </p>
                      </div>
                    ) : null}

                    <Link
                      to={`/systems/${system.slug}`}
                      className="inline-flex items-center justify-between gap-2 rounded-[4px] border border-[#263040] bg-[#18202B] px-3.5 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/70 hover:text-[#22D3EE]"
                    >
                      <span>Паспорт системы</span>
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="border-b border-[#263040] bg-[#11161E]/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Регламент эксплуатации"
            title="От обследования объекта до круглосуточного контроля"
            subtitle="Прозрачный трёхэтапный цикл ввода объекта в эксплуатацию с измеримыми точками контроля на каждом шаге."
          />

          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {WORKFLOW_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="flex flex-col justify-between rounded-[6px] border border-[#263040] bg-[#11161E] p-6"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-[#263040] pb-4">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#22D3EE]">
                      {stage.step}
                    </span>
                    <span className="rounded-[4px] border border-[#263040] bg-[#0A0D12] px-2.5 py-1 font-mono text-[11px] text-[#94A3B8]">
                      {stage.code}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[#F1F5F9]">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                    {stage.summary}
                  </p>
                </div>

                <ul className="mt-5 space-y-2 border-t border-[#263040] pt-4 text-xs leading-relaxed text-[#CBD5E1]">
                  {stage.deliverables.map((item) => (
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
        </div>
      </section>

      {/* Comprehensive Contract Banner */}
      <section className="border-b border-[#263040] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 rounded-[6px] border border-[#263040] bg-[#11161E] p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:p-10">
            <div className="space-y-4 lg:col-span-8">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#10B981]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[#10B981]"
                />
                <span>Единый инженерный контракт · Single Point of Accountability</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#F1F5F9] sm:text-3xl">
                Комплексное ТО здания в одном окне
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
                Объединяем обслуживание СКУД, видеонаблюдения, автоматики BMS, систем
                ОВиК/ИТП/чиллеров и электроснабжения ГРЩ под единым SLA — без перекладывания
                ответственности между подрядчиками на стыке смежных систем.
              </p>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
              <Link
                to="/comprehensive"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9] lg:w-auto"
              >
                <span>Открыть конфигуратор ТО</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <p className="font-mono text-[11px] text-[#94A3B8]">
                Расчёт бригады и графика ППР за 1 минуту
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final Audit CTA Band */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 rounded-[6px] border border-[#263040] bg-[#11161E] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#22D3EE]">
                Готовы к обследованию объекта
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#F1F5F9]">
                Запросите первичный инженерный аудит
              </h2>
              <p className="max-w-2xl text-sm text-[#94A3B8]">
                Передайте параметры здания и перечень систем — подготовим сводный регламент
                ППР и согласуем выезд главного инженера.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href={dispatchHref}
                className="inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#263040] bg-[#0A0D12] px-4 py-3 font-mono text-sm tabular-nums text-[#F1F5F9] transition-colors hover:border-[#3A475C]"
              >
                <Phone aria-hidden="true" className="h-4 w-4 text-[#10B981]" />
                <span>{SITE_CONFIG.dispatchPhone24x7}</span>
              </a>
              <Link
                to="/contacts"
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
              >
                <span>Запросить аудит</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
