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
    title: 'Круглосуточная диспетчерская 24/7',
    description:
      'Собственный диспетчерский центр принимает сигналы BMS и обращения заказчиков круглосуточно с целевым временем реакции менее 15 минут.',
  },
  {
    code: 'OPS-04',
    icon: Wrench,
    title: 'Выездные бригады и подменный ЗИП',
    description:
      'Мобильные экипажи укомплектованы тепловизорами, анализаторами качества сети, манометрическими коллекторами и оперативным запасом ЗИП.',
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
    <div className="bg-[#0A0D12]">
      {/* Hero */}
      <section className="border-b border-[#263040] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            eyebrow={`${SITE_CONFIG.brandName} · Методология`}
            title="Инженерный подход к эксплуатации"
            subtitle="Строим техническое обслуживание коммерческих и промышленных зданий на регламентах ППР, измеримых SLA и круглосуточной инженерной ответственности."
          />

          <dl className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SITE_CONFIG.slaMetrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-[6px] border border-[#263040] bg-[#11161E] p-5"
              >
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                  {metric.label}
                </dt>
                <dd className="mt-2 flex items-baseline gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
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

      {/* Methodology Pillars */}
      <section className="border-b border-[#263040] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Операционная архитектура"
            title="Принципы организации технического обслуживания"
          />

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {METHODOLOGY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.code}
                  className="rounded-[6px] border border-[#263040] bg-[#11161E] p-6"
                >
                  <div className="flex items-center justify-between border-b border-[#263040] pb-4">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#263040] bg-[#0A0D12] text-[#22D3EE]">
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </div>
                    <span className="font-mono text-xs text-[#94A3B8]">{pillar.code}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-[#F1F5F9]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Safety & Qualifications */}
      <section className="border-b border-[#263040] bg-[#11161E]/40 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeader
              eyebrow="Допуски и охрана труда"
              title="Квалификация инженерного персонала"
              subtitle="Подтверждённые допуски к работам повышенной опасности и строгий контроль соблюдения правил промышленной безопасности на объекте заказчика."
            />
            <span className="inline-flex items-center gap-2 rounded-[4px] border border-[#263040] bg-[#11161E] px-3 py-1.5 font-mono text-xs text-[#10B981]">
              <HardHat aria-hidden="true" className="h-4 w-4" />
              <span>100% АТТЕСТОВАННЫЕ БРИГАДЫ</span>
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {SAFETY_STANDARDS.map((item) => (
              <div
                key={item.code}
                className="flex items-start gap-3.5 rounded-[6px] border border-[#263040] bg-[#11161E] p-5"
              >
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[#F1F5F9]">{item.title}</h3>
                    <span className="font-mono text-[11px] text-[#94A3B8]">{item.code}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 rounded-[6px] border border-[#263040] bg-[#11161E] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#22D3EE]">
                Следующий шаг
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#F1F5F9]">
                Назначьте выездной аудит вашего объекта
              </h2>
              <p className="max-w-2xl text-sm text-[#94A3B8]">
                Подготовим дефектную ведомость и план планово-предупредительных работ по всем
                инженерным контурам здания.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/comprehensive"
                className="inline-flex items-center gap-2 rounded-[4px] border border-[#263040] bg-[#18202B] px-4 py-3 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60"
              >
                <span>Конфигуратор ТО</span>
              </Link>
              <Link
                to="/contacts"
                className="inline-flex items-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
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
