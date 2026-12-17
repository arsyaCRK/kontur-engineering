import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';
import { getVisibleSystems } from '../../data/systems';
import { SystemIcon } from '../ui/SystemIcon';

const PORTAL_LINKS = [
  { to: '/comprehensive', label: 'Комплексное ТО' },
  { to: '/sla-24-7', label: 'SLA 24/7' },
  { to: '/cases', label: 'Кейсы' },
  { to: '/about', label: 'О компании' },
  { to: '/contacts', label: 'Контакты' },
] as const;

export function Footer() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const phoneHref = `tel:${SITE_CONFIG.phone.replace(/[^\d+]/g, '')}`;

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-sm font-bold tracking-[0.12em] text-[var(--text-primary)]"
            >
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-[2px] bg-[var(--accent-primary)]"
              />
              <span>{SITE_CONFIG.brandName}</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
              {SITE_CONFIG.tagline}
            </p>
            <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-primary)]">
                Расчёт КП по ТЗ и регламентам
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                Направьте техническое задание для подготовки коммерческого предложения и
                графика ППР.
              </p>
              <Link
                to="/contacts"
                className="mt-2.5 inline-flex items-center font-mono text-xs font-medium text-[var(--text-primary)] underline decoration-[var(--accent-primary)] underline-offset-4 transition-colors hover:text-[var(--accent-primary)]"
              >
                Перейти к форме запроса КП →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)]">
              Инженерные системы
            </h2>
            <ul className="mt-4 space-y-2.5">
              {visibleSystems.map((sys) => (
                <li key={sys.slug}>
                  <Link
                    to={`/systems/${sys.slug}`}
                    className="group flex items-center justify-between gap-2 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: sys.color }}
                      />
                      <SystemIcon
                        name={sys.iconName}
                        color={sys.color}
                        className="h-3.5 w-3.5 shrink-0"
                      />
                      <span className="truncate">{sys.shortName}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                      {sys.code}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)]">
              Навигация
            </h2>
            <ul className="mt-4 space-y-2.5">
              {PORTAL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)]">
              Контакты
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                />
                <a
                  href={phoneHref}
                  className="font-mono tabular-nums text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
                >
                  {SITE_CONFIG.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                />
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="break-all font-mono text-xs text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
                >
                  {SITE_CONFIG.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                />
                <span className="leading-relaxed">{SITE_CONFIG.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                />
                <span className="leading-relaxed">{SITE_CONFIG.workHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono tabular-nums">© 2026 {SITE_CONFIG.brandName}</p>
          <p>
            Контакты, реквизиты и проектные кейсы на портале представлены в качестве
            демонстрационных плейсхолдеров.
          </p>
        </div>
      </div>
    </footer>
  );
}
