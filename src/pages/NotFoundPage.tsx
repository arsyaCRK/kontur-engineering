import { ArrowLeft, ArrowUpRight, Terminal } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SystemIcon } from '../components/ui/SystemIcon';
import { getVisibleSystems } from '../data/systems';

export function NotFoundPage() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  return (
    <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border-subtle)] pb-6">
          <span className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--status-warn)]">
            <Terminal aria-hidden="true" className="h-3.5 w-3.5" />
            <span>404 // МАРШРУТ НЕ НАЙДЕН</span>
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            KONTUR-PORTAL · ROUTE CHECK
          </span>
        </div>

        <div className="mt-8 space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Запрошенный раздел не существует или недоступен
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            Проверьте адрес страницы или перейдите к доступным инженерным контурам и
            разделам портала технического обслуживания.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>На главную</span>
          </Link>
          <Link
            to="/comprehensive"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
          >
            <span>Комплексное ТО</span>
          </Link>
          <Link
            to="/contacts"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
          >
            <span>Направить ТЗ</span>
          </Link>
        </div>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-8">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Доступные инженерные системы
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSystems.map((sys) => (
              <Link
                key={sys.slug}
                to={`/systems/${sys.slug}`}
                className="group flex items-center justify-between gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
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
                  <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {sys.shortName}
                  </span>
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent-primary)]"
                />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
