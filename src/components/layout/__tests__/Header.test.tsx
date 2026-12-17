import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { SITE_CONFIG } from '../../../config/site';
import { THEME_STORAGE_KEY, ThemeProvider } from '../../../context/ThemeContext';
import { getVisibleSystems } from '../../../data/systems';
import { Header } from '../Header';

function renderHeader(initialEntry = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Header />
      </MemoryRouter>
    </ThemeProvider>
  );
}

describe('Header', () => {
  beforeEach(() => {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    delete document.documentElement.dataset.theme;
  });

  it('renders all 6 visible systems (including СКС) in desktop dropdown, excludes fire-safety, and has SLA 24/7 & Комплексное ТО without 24/7 phone pill', async () => {
    const user = userEvent.setup();
    const { container } = renderHeader();

    expect(container.textContent).not.toMatch(/аудит/i);
    expect(container.textContent).not.toContain(SITE_CONFIG.dispatchPhone24x7);
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();

    const desktopNav = screen.getByRole('navigation', { name: /Основная навигация/i });
    expect(
      within(desktopNav).getByRole('link', { name: /Комплексное ТО/i })
    ).toHaveAttribute('href', '/comprehensive');
    expect(
      within(desktopNav).getByRole('link', { name: /SLA 24\/7/i })
    ).toHaveAttribute('href', '/sla-24-7');

    const systemsTrigger = screen.getByRole('button', { name: /Системы/i });
    expect(systemsTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(systemsTrigger).toHaveAttribute('aria-haspopup', 'true');

    await user.click(systemsTrigger);
    expect(systemsTrigger).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu', { name: /Инженерные системы/i });
    const visibleSystems = getVisibleSystems();
    expect(visibleSystems).toHaveLength(6);
    expect(visibleSystems.some((s) => s.slug === 'sks')).toBe(true);

    for (const system of visibleSystems) {
      const item = within(menu).getByRole('menuitem', {
        name: new RegExp(system.shortName, 'i'),
      });
      expect(item).toHaveAttribute('href', `/systems/${system.slug}`);
      expect(item).toHaveTextContent(system.code);
    }

    expect(screen.queryByText(/Пожарная сигнализация/i)).not.toBeInTheDocument();
    expect(menu.querySelector('a[href*="fire-safety"]')).toBeNull();

    await user.keyboard('{Escape}');
    expect(systemsTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('toggles document data-theme between light and dark', async () => {
    const user = userEvent.setup();
    renderHeader();

    const initialTheme = document.documentElement.dataset.theme;
    expect(initialTheme === 'light' || initialTheme === 'dark').toBe(true);

    const toggleButtons = screen.getAllByRole('button', {
      name: /Переключить на (светлую|тёмную) тему/i,
    });
    expect(toggleButtons.length).toBeGreaterThanOrEqual(1);

    await user.click(toggleButtons[0]);
    const nextTheme = document.documentElement.dataset.theme;
    expect(nextTheme).toBe(initialTheme === 'dark' ? 'light' : 'dark');
  });

  it('opens and closes the mobile navigation drawer without 24/7 phone link and closes on Escape', async () => {
    const user = userEvent.setup();
    renderHeader();

    const toggleButton = screen.getByRole('button', {
      name: /Открыть меню навигации/i,
    });
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

    const mobileNav = screen.getByRole('navigation', {
      name: /Мобильная навигация/i,
    });
    const visibleSystems = getVisibleSystems();
    for (const system of visibleSystems) {
      expect(
        within(mobileNav).getByRole('link', {
          name: new RegExp(system.shortName, 'i'),
        })
      ).toHaveAttribute('href', `/systems/${system.slug}`);
    }

    expect(
      within(mobileNav).getByRole('link', { name: /SLA 24\/7/i })
    ).toHaveAttribute('href', '/sla-24-7');
    expect(mobileNav.querySelector('a[href^="tel:"]')).toBeNull();
    expect(within(mobileNav).queryByText(/Пожарная сигнализация/i)).not.toBeInTheDocument();
    expect(mobileNav.querySelector('a[href*="fire-safety"]')).toBeNull();

    await user.keyboard('{Escape}');
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByRole('navigation', { name: /Мобильная навигация/i })
    ).not.toBeInTheDocument();

    await user.click(toggleButton);
    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    const closeButton = screen.getByRole('button', {
      name: /Закрыть меню навигации/i,
    });
    await user.click(closeButton);
    expect(
      screen.queryByRole('navigation', { name: /Мобильная навигация/i })
    ).not.toBeInTheDocument();
  });
});
