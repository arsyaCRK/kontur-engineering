import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getTimeBasedTheme,
  THEME_STORAGE_KEY,
  ThemeProvider,
  useTheme,
} from '../ThemeContext';

function ThemeProbe() {
  const { theme, isAuto, setTheme, toggleTheme, resetToAuto } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="is-auto">{String(isAuto)}</span>
      <button type="button" onClick={toggleTheme}>
        toggle
      </button>
      <button type="button" onClick={() => setTheme('light')}>
        set-light
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        set-dark
      </button>
      <button type="button" onClick={resetToAuto}>
        reset-auto
      </button>
    </div>
  );
}

describe('ThemeContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.documentElement.style.colorScheme = '';
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('returns light theme for day hours (7, 12, 19) and dark theme for night hours (20, 23, 0, 6)', () => {
    for (const hour of [7, 12, 19]) {
      const date = new Date(2026, 4, 15, hour, 0, 0);
      expect(getTimeBasedTheme(date)).toBe('light');
    }

    for (const hour of [20, 23, 0, 6]) {
      const date = new Date(2026, 4, 15, hour, 0, 0);
      expect(getTimeBasedTheme(date)).toBe('dark');
    }
  });

  it('defaults to time-based auto theme when localStorage is empty', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 15, 12, 30, 0));

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme').textContent).toBe('light');
    expect(screen.getByTestId('is-auto').textContent).toBe('true');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('persists manual toggle to localStorage and restores it on remount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 15, 12, 0, 0));

    const { unmount } = render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme').textContent).toBe('light');
    fireEvent.click(screen.getByText('toggle'));

    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(screen.getByTestId('is-auto').textContent).toBe('false');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    unmount();

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(screen.getByTestId('is-auto').textContent).toBe('false');
  });

  it('clears storage and returns to time-based theme on resetToAuto', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 15, 22, 0, 0));
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme').textContent).toBe('light');
    expect(screen.getByTestId('is-auto').textContent).toBe('false');

    fireEvent.click(screen.getByText('reset-auto'));

    expect(screen.getByTestId('theme').textContent).toBe('dark');
    expect(screen.getByTestId('is-auto').textContent).toBe('true');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
