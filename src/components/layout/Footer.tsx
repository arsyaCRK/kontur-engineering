import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';
import { getVisibleSystems } from '../../data/systems';
import { SystemIcon } from '../ui/SystemIcon';

const PORTAL_LINKS = [
  { to: '/comprehensive', label: 'Комплексное ТО' },
  { to: '/cases', label: 'Кейсы' },
  { to: '/about', label: 'О компании' },
  { to: '/contacts', label: 'Контакты' },
] as const;

export function Footer() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const phoneHref = `tel:${SITE_CONFIG.phone.replace(/[^\d+]/g, '')}`;
  const dispatchHref = `tel:${SITE_CONFIG.dispatchPhone24x7.replace(/[^\d+]/g, '')}`;

  return (
    <footer className="border-t border-[#263040] bg-[#0A0D12] text-[#94A3B8]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-sm font-bold tracking-[0.12em] text-[#F1F5F9]"
            >
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-[2px] bg-[#22D3EE]"
              />
              <span>{SITE_CONFIG.brandName}</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#94A3B8]">
              {SITE_CONFIG.tagline}
            </p>
            <div className="rounded-[4px] border border-[#263040] bg-[#11161E] p-3.5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full bg-[#10B981] animate-pulse"
                />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                  Диспетчерская служба 24/7
                </span>
              </div>
              <a
                href={dispatchHref}
                className="mt-1.5 inline-block font-mono text-base font-semibold tabular-nums text-[#F1F5F9] transition-colors hover:text-[#22D3EE]"
              >
                {SITE_CONFIG.dispatchPhone24x7}
              </a>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9]">
              Инженерные системы
            </h2>
            <ul className="mt-4 space-y-2.5">
              {visibleSystems.map((sys) => (
                <li key={sys.slug}>
                  <Link
                    to={`/systems/${sys.slug}`}
                    className="group flex items-center justify-between gap-2 text-sm text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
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
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#94A3B8] group-hover:text-[#CBD5E1]">
                      {sys.code}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9]">
              Навигация
            </h2>
            <ul className="mt-4 space-y-2.5">
              {PORTAL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F1F5F9]">
              Контакты
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <a
                  href={phoneHref}
                  className="font-mono tabular-nums text-[#F1F5F9] transition-colors hover:text-[#22D3EE]"
                >
                  {SITE_CONFIG.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="break-all font-mono text-xs text-[#CBD5E1] transition-colors hover:text-[#22D3EE]"
                >
                  {SITE_CONFIG.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <span className="leading-relaxed">{SITE_CONFIG.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <span className="leading-relaxed">{SITE_CONFIG.workHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#263040] pt-6 text-xs text-[#94A3B8] sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono tabular-nums">
            © 2026 {SITE_CONFIG.brandName}
          </p>
          <p>
            Контакты, реквизиты и проектные кейсы на портале представлены в качестве
            демонстрационных плейсхолдеров.
          </p>
        </div>
      </div>
    </footer>
  );
}
