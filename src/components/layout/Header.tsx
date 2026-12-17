import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';
import { useTheme } from '../../context/ThemeContext';
import { getVisibleSystems } from '../../data/systems';
import { SystemIcon } from '../ui/SystemIcon';

const MAIN_NAV_LINKS = [
  { to: '/comprehensive', label: 'Комплексное ТО' },
  { to: '/sla-24-7', label: 'SLA 24/7' },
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
        fill="var(--bg-surface)"
        stroke="var(--border-subtle)"
        strokeWidth="1.5"
      />
      <path
        d="M7 20V8H13.5M14.5 8H21V14.5M21 20H12.5"
        stroke="var(--text-primary)"
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      <rect x="11.5" y="11.5" width="5" height="5" rx="1" fill="var(--accent-primary)" />
    </svg>
  );
}

export function Header() {
  const visibleSystems = useMemo(() => getVisibleSystems(), []);
  const location = useLocation();
  const { theme, isAuto, toggleTheme } = useTheme();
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

  const themeSwitchLabel =
    theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на тёмную тему';
  const themeTooltip = `${
    theme === 'dark' ? 'Тёмная тема' : 'Светлая тема'
  }${isAuto ? ' (авто по времени суток)' : ''} — нажмите для переключения`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--header-bg)] pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex min-w-0 items-center gap-2 rounded-[4px] py-1 sm:gap-2.5"
        >
          <BrandMark />
          <span className="whitespace-nowrap text-[11px] font-bold tracking-[0.1em] text-[var(--text-primary)] sm:text-sm sm:tracking-[0.18em]">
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
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 py-2 text-sm font-medium transition-colors ${
                systemsOpen || isSystemRoute
                  ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>Системы</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 transition-transform duration-200 ${
                  systemsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {systemsOpen ? (
              <div
                id="desktop-systems-menu"
                role="menu"
                aria-label="Инженерные системы"
                className="kontur-dropdown-enter absolute left-0 top-full mt-2 w-80 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-2xl"
              >
                <div className="border-b border-[var(--border-subtle)] px-2.5 py-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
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
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {sys.shortName}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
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
                `whitespace-nowrap rounded-[4px] border px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeSwitchLabel}
            title={themeTooltip}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-all duration-200 hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] active:scale-95"
          >
            {theme === 'dark' ? (
              <Sun key="sun-d" aria-hidden="true" className="kontur-icon-pop h-4 w-4 text-[var(--accent-primary)]" />
            ) : (
              <Moon key="moon-d" aria-hidden="true" className="kontur-icon-pop h-4 w-4 text-[var(--accent-primary)]" />
            )}
          </button>

          <Link
            to="/contacts"
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-fg)] transition-all duration-200 hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
          >
            Направить ТЗ
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeSwitchLabel}
            title={themeTooltip}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-all duration-200 hover:bg-[var(--bg-elevated)] active:scale-95"
          >
            {theme === 'dark' ? (
              <Sun key="sun-m" aria-hidden="true" className="kontur-icon-pop h-4 w-4 text-[var(--accent-primary)]" />
            ) : (
              <Moon key="moon-m" aria-hidden="true" className="kontur-icon-pop h-4 w-4 text-[var(--accent-primary)]" />
            )}
          </button>

          <button
            ref={mobileButtonRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Закрыть меню навигации' : 'Открыть меню навигации'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            {mobileOpen ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-navigation-drawer"
          className="kontur-drawer-enter border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] lg:hidden"
        >
          <nav
            aria-label="Мобильная навигация"
            className="mx-auto max-w-7xl space-y-5 px-3 py-5 sm:px-6"
          >
            <div>
              <p className="mb-2 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                            ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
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
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {sys.shortName}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                        {sys.code}
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4">
              <p className="mb-2 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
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
                            ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4">
              <Link
                to="/contacts"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                Направить ТЗ
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
