import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { getVisibleSystems } from '../../../data/systems';
import { Header } from '../Header';

function renderHeader(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Header />
    </MemoryRouter>
  );
}

describe('Header', () => {
  it('renders all 5 visible systems in the desktop Systems dropdown and excludes fire-safety', async () => {
    const user = userEvent.setup();
    renderHeader();

    const systemsTrigger = screen.getByRole('button', { name: /Системы/i });
    expect(systemsTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(systemsTrigger).toHaveAttribute('aria-haspopup', 'true');

    await user.click(systemsTrigger);
    expect(systemsTrigger).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu', { name: /Инженерные системы/i });
    const visibleSystems = getVisibleSystems();
    expect(visibleSystems).toHaveLength(5);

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

  it('opens and closes the mobile navigation drawer and closes on Escape', async () => {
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
