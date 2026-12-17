import { ArrowRight, Building2, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/ui/Motion';
import { SectionHeader } from '../components/ui/SectionHeader';
import { SystemIcon } from '../components/ui/SystemIcon';
import type { SystemSlug } from '../config/features';
import { getVisibleCases } from '../data/cases';
import { getVisibleSystems } from '../data/systems';

export function CasesPage() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const systemMap = useMemo(
    () => new Map(visibleSystems.map((s) => [s.slug, s])),
    [visibleSystems]
  );

  const [activeFilter, setActiveFilter] = useState<SystemSlug | null>(null);
  const cases = useMemo(() => getVisibleCases(activeFilter), [activeFilter]);

  return (
    <div className="bg-[var(--bg-canvas)] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="Портфель эксплуатации"
          title="Объекты на обслуживании"
          subtitle="Технические досье типовых проектов комплексного и профильного обслуживания коммерческих, серверных, складских и производственных зданий."
        />

        {/* Interactive Filter Bar */}
        <div
          role="group"
          aria-label="Фильтр кейсов по инженерным системам"
          className="mt-8 flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={activeFilter === null}
            onClick={() => setActiveFilter(null)}
            className={`rounded-[4px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeFilter === null
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            Все объекты
          </button>

          {visibleSystems.map((sys) => {
            const active = activeFilter === sys.slug;
            return (
              <button
                key={sys.slug}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveFilter(sys.slug)}
                className={`inline-flex items-center gap-2 rounded-[4px] border px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: sys.color }}
                />
                <SystemIcon name={sys.iconName} color={sys.color} className="h-3.5 w-3.5" />
                <span>{sys.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Case Dossiers */}
        <div key={activeFilter ?? 'all'} className="kontur-panel-fade mt-8 space-y-6">
          {cases.map((item) => (
            <article
              key={item.id}
              className="kontur-card-hover overflow-hidden rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--accent-primary)]">
                    <Building2 aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>{item.objectTypeLabel}</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    Площадь: {item.areaLabel}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {item.systems.map((slug) => {
                    const sys = systemMap.get(slug);
                    if (!sys) {
                      return null;
                    }
                    return (
                      <Link
                        key={slug}
                        to={`/systems/${sys.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: sys.color }}
                        />
                        <span>{sys.shortName}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-8">
                  <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--status-warn)]">
                        Исходная задача
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                        {item.challenge}
                      </p>
                    </div>
                    <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--status-ok)]">
                        Инженерное решение
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
                        {item.result}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                  <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
                    {item.metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                      >
                        <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                          {metric.label}
                        </dt>
                        <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                          {metric.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </article>
          ))}
        </div>

        <Reveal>
          <div className="mt-8 flex flex-col gap-4 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
              <Info
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
              />
              <p>
                Представленные кейсы являются репрезентативными техническими бенчмарками и
                демонстрируют типовую структуру работ и KPI технического обслуживания.
              </p>
            </div>
            <Link
              to="/contacts"
              className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Направить ТЗ на расчёт КП</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
