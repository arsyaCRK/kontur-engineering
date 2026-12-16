import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';
import { getVisibleSystems } from '../../data/systems';
import { SystemIcon } from '../ui/SystemIcon';

const MAIN_NAV_LINKS = [
  { to: '/comprehensive', label: 'Комплексное ТО' },
  { to: '/cases', label: 'Кейсы' },
  { to: '/about', label: 'О компании' },
  { to: '/contacts', label: 'Контакты' },
] as const;

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="h-7 w-7 shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="3"
        fill="#11161E"
        stroke="#263040"
        strokeWidth="1.5"
      />
      <path
        d="M7 20V8H13.5M14.5 8H21V14.5M21 20H12.5"
        stroke="#F1F5F9"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <rect x="11.5" y="11.5" width="5" height="5" rx="1" fill="#22D3EE" />
    </svg>
  );
}

export function Header() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const location = useLocation();
  const [systemsOpen, setSystemsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const systemsButtonRef = useRef<HTMLButtonElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);

  const isSystemRoute = location.pathname.startsWith('/systems/');

  useEffect(() => {
    setSystemsOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!systemsOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent | PointerEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setSystemsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSystemsOpen(false);
        systemsButtonRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [systemsOpen]);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const dispatchHref = `tel:${SITE_CONFIG.dispatchPhone24x7.replace(/[^\d+]/g, '')}`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#263040] bg-[#0A0D12]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex min-w-0 items-center gap-2.5 rounded-[4px] py-1"
        >
          <BrandMark />
          <span className="truncate text-xs font-bold tracking-[0.12em] text-[#F1F5F9] sm:text-sm">
            {SITE_CONFIG.brandName}
          </span>
        </Link>

        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-1 lg:flex"
        >
          <div ref={dropdownRef} className="relative">
            <button
              ref={systemsButtonRef}
              type="button"
              aria-expanded={systemsOpen}
              aria-haspopup="true"
              aria-controls="desktop-systems-menu"
              onClick={() => setSystemsOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-2 text-sm font-medium transition-colors ${
                systemsOpen || isSystemRoute
                  ? 'border-[#263040] bg-[#18202B] text-[#F1F5F9]'
                  : 'border-transparent text-[#94A3B8] hover:bg-[#11161E] hover:text-[#F1F5F9]'
              }`}
            >
              <span>Системы</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 transition-transform ${systemsOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {systemsOpen ? (
              <div
                id="desktop-systems-menu"
                role="menu"
                aria-label="Инженерные системы"
                className="absolute left-0 top-full mt-2 w-80 rounded-[6px] border border-[#263040] bg-[#11161E] p-1.5 shadow-2xl"
              >
                <div className="border-b border-[#263040] px-2.5 py-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]">
                    Контуры технического обслуживания
                  </p>
                </div>
                <ul className="mt-1 space-y-0.5">
                  {visibleSystems.map((sys) => (
                    <li key={sys.slug} role="none">
                      <NavLink
                        to={`/systems/${sys.slug}`}
                        role="menuitem"
                        onClick={() => setSystemsOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center justify-between gap-3 rounded-[4px] px-2.5 py-2 text-sm transition-colors ${
                            isActive
                              ? 'bg-[#18202B] text-[#F1F5F9]'
                              : 'text-[#CBD5E1] hover:bg-[#18202B] hover:text-[#F1F5F9]'
                          }`
                        }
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
                          <span className="truncate font-medium">{sys.shortName}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#94A3B8]">
                          {sys.code}
                        </span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          {MAIN_NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-[4px] border px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[#263040] bg-[#18202B] text-[#F1F5F9]'
                    : 'border-transparent text-[#94A3B8] hover:bg-[#11161E] hover:text-[#F1F5F9]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <a
            href={dispatchHref}
            className="hidden items-center gap-2 rounded-[4px] border border-[#263040] bg-[#11161E] px-2.5 py-1.5 transition-colors hover:border-[#3A475C] xl:inline-flex"
            title="Круглосуточная аварийная диспетчерская 24/7"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#94A3B8]">
              24/7
            </span>
            <span className="font-mono text-xs font-medium tabular-nums text-[#F1F5F9]">
              {SITE_CONFIG.dispatchPhone24x7}
            </span>
          </a>

          <Link
            to="/contacts"
            className="inline-flex shrink-0 items-center rounded-[4px] bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
          >
            Запросить аудит
          </Link>
        </div>

        <button
          ref={mobileButtonRef}
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[#263040] bg-[#11161E] text-[#F1F5F9] transition-colors hover:bg-[#18202B] lg:hidden"
        >
          {mobileOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-[#263040] bg-[#0A0D12] lg:hidden"
        >
          <nav
            aria-label="Мобильная навигация"
            className="mx-auto max-w-7xl space-y-5 px-3 py-5 sm:px-6"
          >
            <div>
              <p className="mb-2 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]">
                Инженерные системы
              </p>
              <ul className="space-y-1">
                {visibleSystems.map((sys) => (
                  <li key={sys.slug}>
                    <NavLink
                      to={`/systems/${sys.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2.5 text-sm transition-colors ${
                          isActive
                            ? 'border-[#263040] bg-[#18202B] text-[#F1F5F9]'
                            : 'border-transparent text-[#CBD5E1] hover:bg-[#11161E] hover:text-[#F1F5F9]'
                        }`
                      }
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
                        <span className="truncate font-medium">{sys.shortName}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#94A3B8]">
                        {sys.code}
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#263040] pt-4">
              <p className="mb-2 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]">
                Разделы портала
              </p>
              <ul className="space-y-1">
                {MAIN_NAV_LINKS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `block rounded-[4px] border px-2.5 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? 'border-[#263040] bg-[#18202B] text-[#F1F5F9]'
                            : 'border-transparent text-[#CBD5E1] hover:bg-[#11161E] hover:text-[#F1F5F9]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 border-t border-[#263040] pt-4">
              <a
                href={dispatchHref}
                className="flex items-center justify-between gap-2 rounded-[4px] border border-[#263040] bg-[#11161E] px-3 py-2.5"
              >
                <span className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Phone aria-hidden="true" className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Диспетчерская 24/7</span>
                </span>
                <span className="shrink-0 whitespace-nowrap font-mono text-xs font-medium tabular-nums text-[#F1F5F9]">
                  {SITE_CONFIG.dispatchPhone24x7}
                </span>
              </a>

              <Link
                to="/contacts"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center rounded-[4px] bg-[#22D3EE] px-4 py-2.5 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
              >
                Запросить аудит
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
