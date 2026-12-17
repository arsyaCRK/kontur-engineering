import {
  AlertOctagon,
  ArrowRight,
  Clock,
  FileCheck2,
  Mail,
  Phone,
  Radio,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/ui/Motion';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SITE_CONFIG } from '../config/site';

const SLA_PILLARS = [
  {
    code: 'SLA-01',
    icon: Clock,
    title: 'Гарантированное время реакции и прибытия',
    description:
      'Фиксируем в договоре максимальные нормативы приёма заявки диспетчером, удалённой диагностики по BMS и выезда профильной аварийной бригады.',
  },
  {
    code: 'SLA-02',
    icon: Wrench,
    title: 'Локализация и восстановление контуров',
    description:
      'Определяем целевые окна локализации аварии и восстановления работоспособности оборудования, включая переключение на резервные вводы и подменный ЗИП.',
  },
  {
    code: 'SLA-03',
    icon: ShieldCheck,
    title: 'Персональная инженерная ответственность',
    description:
      'За каждым объектом закрепляется ответственный инженер и регламент эскалации с измеримыми KPI доступности и финансовой ответственностью за сроки.',
  },
  {
    code: 'SLA-04',
    icon: FileCheck2,
    title: 'Цифровая отчётность и журнал инцидентов',
    description:
      'Все обращения, время реакции, выполненные действия и первопричины сбоев фиксируются в электронном журнале с ежемесячным отчётом по SLA.',
  },
] as const;

const PRIORITY_MATRIX = [
  {
    code: 'P1',
    severity: 'P1 — Аварийный / критический',
    badgeClass:
      'border-[var(--status-danger)]/40 bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
    description:
      'Остановка ГРЩ/АВР, протечка ИТП или контура охлаждения, перегрев серверной/ЦОД, полная блокировка входной группы СКУД, отказ центрального узла BMS.',
    reaction: 'до 15 мин',
    dispatch: 'до 2 часов',
    restoration: 'до 4 часов',
  },
  {
    code: 'P2',
    severity: 'P2 — Срочный / деградация',
    badgeClass:
      'border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] text-[var(--status-warn)]',
    description:
      'Отказ отдельной ПВУ или сплит-системы без угрозы серверной, выпадение группы камер CCTV, сбой локального контроллера СКУД или линии СКС.',
    reaction: 'до 30 мин',
    dispatch: 'до 4 часов',
    restoration: 'до 8 часов',
  },
  {
    code: 'P3',
    severity: 'P3 — Плановый / запрос на обслуживание',
    badgeClass:
      'border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)] text-[var(--status-ok)]',
    description:
      'Корректировка расписаний BMS, донастройка прав СКУД, добавление кроссировки порта СКС, плановые заявки и консультации по эксплуатации.',
    reaction: 'до 2 часов',
    dispatch: 'в плановый визит',
    restoration: 'до 24–48 часов',
  },
] as const;

export function SlaPage() {
  const dispatchPhoneHref = `tel:${SITE_CONFIG.dispatchPhone24x7.replace(/[^\d+]/g, '')}`;

  return (
    <div className="bg-[var(--bg-canvas)]">
      {/* Hero */}
      <section className="border-b border-[var(--border-subtle)] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            eyebrow="Service Level Agreement · Круглосуточная поддержка"
            title="Диспетчеризация 24/7 и SLA"
            subtitle="Формализованные нормативы времени реакции, выезда аварийных бригад и восстановления инженерных систем по договору технического обслуживания."
          />

          <div className="mt-8 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--status-ok)]"
                />
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--status-ok)]">
                    Статус услуги
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
                    {SITE_CONFIG.sla24x7Notice}
                  </p>
                </div>
              </div>
              <Link
                to="/contacts"
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <span>Направить ТЗ на расчёт КП</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What is SLA in Technical Maintenance */}
      <section className="border-b border-[var(--border-subtle)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Инженерный стандарт"
              title="Что такое SLA в техническом обслуживании"
              subtitle="SLA (Service Level Agreement) — это соглашение об уровне сервиса, которое переводит эксплуатацию здания из устных договорённостей в измеримые временные и качественные метрики."
            />
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {SLA_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <Reveal key={pillar.code} delayMs={idx * 60}>
                  <div className="kontur-card-hover h-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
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
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Incident Priority Matrix */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeader
              eyebrow="Матрица приоритетов инцидентов"
              title="Нормативы реакции, выезда и восстановления"
              subtitle="Временные параметры фиксируются в приложении к договору на ТО и могут быть адаптированы под критичность вашего объекта (включая ЦОД и непрерывные производства)."
            />
          </Reveal>

          <Reveal delayMs={60}>
            <div className="mt-8 overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="hidden grid-cols-12 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)] lg:grid">
                <div className="col-span-6">Приоритет и типовые инциденты</div>
                <div className="col-span-2">Реакция диспетчера</div>
                <div className="col-span-2">Выезд бригады</div>
                <div className="col-span-2">Восстановление</div>
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {PRIORITY_MATRIX.map((row) => (
                  <div
                    key={row.code}
                    className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-center"
                  >
                    <div className="space-y-2 lg:col-span-6">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs font-semibold ${row.badgeClass}`}
                      >
                        <AlertOctagon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                        <span>{row.severity}</span>
                      </span>
                      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                        {row.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-3 lg:col-span-6 lg:border-t-0 lg:pt-0">
                      <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] lg:hidden">
                          Реакция
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)] lg:mt-0">
                          {row.reaction}
                        </p>
                      </div>
                      <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] lg:hidden">
                          Выезд
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)] lg:mt-0">
                          {row.dispatch}
                        </p>
                      </div>
                      <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)] lg:hidden">
                          Восстановление
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--accent-primary)] lg:mt-0">
                          {row.restoration}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Dedicated 24/7 Dispatch Contacts Section */}
      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:p-10">
              <div className="flex flex-wrap items-center gap-2.5">
                <Radio
                  aria-hidden="true"
                  className="h-4 w-4 text-[var(--status-ok)]"
                />
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--status-ok)]">
                  Выделенная линия по договору ТО
                </span>
              </div>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                Контакты при заключении договора на ТО с SLA 24/7
              </h2>

              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                {SITE_CONFIG.sla24x7Notice} Круглосуточная диспетчерская служба и дежурные
                аварийные бригады выделяются объектам при заключении договора на техническое
                обслуживание с опцией SLA 24/7.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    <Phone
                      aria-hidden="true"
                      className="h-4 w-4 text-[var(--accent-primary)]"
                    />
                    <span>Круглосуточная диспетчерская линия (SLA 24/7)</span>
                  </div>
                  <a
                    href={dispatchPhoneHref}
                    className="mt-2.5 block font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    {SITE_CONFIG.dispatchPhone24x7}
                  </a>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    Приём аварийных заявок и координация дежурных бригад для объектов на
                    договоре ТО с SLA 24/7.
                  </p>
                </div>

                <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    <Mail
                      aria-hidden="true"
                      className="h-4 w-4 text-[var(--accent-primary)]"
                    />
                    <span>Email диспетчерского центра (SLA 24/7)</span>
                  </div>
                  <a
                    href={`mailto:${SITE_CONFIG.dispatchEmail24x7}`}
                    className="mt-2.5 block break-all font-mono text-lg font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    {SITE_CONFIG.dispatchEmail24x7}
                  </a>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    Регистрация инцидентов, автоматические уведомления BMS и обмен актами по
                    аварийным выездам.
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[var(--text-muted)]">
                  Нужен расчёт договора ТО с включённым SLA 24/7? Прикрепите ТЗ и регламенты.
                </p>
                <Link
                  to="/contacts"
                  className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                >
                  <span>Направить ТЗ на расчёт КП</span>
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
