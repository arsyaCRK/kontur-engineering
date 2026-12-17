import {
  ArrowRight,
  ClipboardCheck,
  Cpu,
  HardHat,
  Radio,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/ui/Motion';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SITE_CONFIG } from '../config/site';

const METHODOLOGY_PILLARS = [
  {
    code: 'OPS-01',
    icon: ClipboardCheck,
    title: 'Регламентная дисциплина ППР',
    description:
      'Работаем по технологическим картам производителей оборудования и нормативным интервалам — предупреждаем износ до аварийной остановки.',
  },
  {
    code: 'OPS-02',
    icon: Cpu,
    title: 'Цифровые журналы и телеметрия',
    description:
      'Каждый обход, замер токов, тепловизионный снимок и акт испытаний фиксируются в электронном журнале эксплуатации с историей по каждому узлу.',
  },
  {
    code: 'OPS-03',
    icon: Radio,
    title: 'Диспетчеризация по условиям SLA',
    description:
      'Собственный диспетчерский центр принимает сигналы BMS и аварийные заявки объектов на договоре ТО с SLA с целевым временем реакции менее 15 минут.',
    linkTo: '/sla-24-7',
    linkLabel: 'Подробнее об условиях SLA',
  },
  {
    code: 'OPS-04',
    icon: Wrench,
    title: 'Выездные бригады и подменный ЗИП',
    description:
      'Мобильные экипажи укомплектованы тепловизорами, анализаторами качества сети и СКС, манометрическими коллекторами и оперативным запасом ЗИП.',
  },
] as const;

const SAFETY_STANDARDS = [
  {
    code: 'EL-1000V',
    title: 'Допуски по электробезопасности',
    detail:
      'Инженерный персонал аттестован по III–V группам электробезопасности для обслуживания электроустановок до и выше 1000 В.',
  },
  {
    code: 'HT-WORK',
    title: 'Работы на высоте и кровельных узлах',
    detail:
      'Допуски 1–3 групп для безопасного обслуживания чиллеров, ККБ, приточно-вытяжных установок и камер периметра на кровле и фасадах.',
  },
  {
    code: 'TH-HEAT',
    title: 'Тепловые энергоустановки и ИТП',
    detail:
      'Аттестация персонала по правилам технической эксплуатации тепловых энергоустановок, опрессовке и подготовке к отопительному сезону.',
  },
  {
    code: 'OT-CTRL',
    title: 'Охрана труда и наряд-допускная система',
    detail:
      'Строгое соблюдение нарядов-допусков, блокировки источников энергии (LOTO) и регламентов проведения работ на действующих объектах.',
  },
] as const;

export function AboutPage() {
  return (
    <div className="bg-[var(--bg-canvas)]">
      {/* Hero */}
      <section className="border-b border-[var(--border-subtle)] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            eyebrow={`${SITE_CONFIG.brandName} · Методология`}
            title="Инженерный подход к эксплуатации"
            subtitle="Строим техническое обслуживание коммерческих, серверных и промышленных зданий на регламентах ППР, измеримых SLA и прозрачной инженерной ответственности."
          />

          <dl className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SITE_CONFIG.slaMetrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {metric.label}
                </dt>
                <dd className="mt-2 flex items-baseline gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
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

      {/* Methodology Pillars */}
      <section className="border-b border-[var(--border-subtle)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Операционная архитектура"
              title="Принципы организации технического обслуживания"
            />
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {METHODOLOGY_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <Reveal key={pillar.code} delayMs={idx * 60}>
                  <div className="kontur-card-hover flex h-full flex-col justify-between rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <div>
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--accent-primary)]">
                          <Icon aria-hidden="true" className="h-4 w-4" />
                        </div>
                        <span className="font-mono text-xs text-[var(--text-muted)]">
                          {pillar.code}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                        {pillar.description}
                      </p>
                    </div>
                    {'linkTo' in pillar ? (
                      <div className="mt-4 pt-2">
                        <Link
                          to={pillar.linkTo}
                          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent-primary)] hover:underline"
                        >
                          <span>{pillar.linkLabel}</span>
                          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Safety & Qualifications */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/40 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeader
                eyebrow="Допуски и охрана труда"
                title="Квалификация инженерного персонала"
                subtitle="Подтверждённые допуски к работам повышенной опасности и строгий контроль соблюдения правил промышленной безопасности на объекте заказчика."
              />
              <span className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--status-ok)]">
                <HardHat aria-hidden="true" className="h-4 w-4" />
                <span>100% АТТЕСТОВАННЫЕ БРИГАДЫ</span>
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              {SAFETY_STANDARDS.map((item) => (
                <div
                  key={item.code}
                  className="flex items-start gap-3.5 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <ShieldCheck
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-ok)]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {item.code}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col gap-6 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--accent-primary)]">
                  Следующий шаг
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Направьте ТЗ на расчёт коммерческого предложения
                </h2>
                <p className="max-w-2xl text-sm text-[var(--text-muted)]">
                  Подготовим КП, график планово-предупредительных работ и условия SLA по всем
                  инженерным контурам здания.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/comprehensive"
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
                >
                  <span>Конфигуратор ТО</span>
                </Link>
                <Link
                  to="/contacts"
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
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
