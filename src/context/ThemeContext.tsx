import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'kontur-theme';

export function getTimeBasedTheme(date: Date = new Date()): ThemeMode {
  const hours = date.getHours();
  return hours >= 7 && hours < 20 ? 'light' : 'dark';
}

function readStoredTheme(): ThemeMode | null {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#C6C9CE' : '#0A0D12');
  }
}

export interface ThemeContextValue {
  theme: ThemeMode;
  isAuto: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  resetToAuto: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface InitialThemeState {
  theme: ThemeMode;
  isAuto: boolean;
}

function resolveInitialThemeState(): InitialThemeState {
  const stored = readStoredTheme();
  if (stored) {
    return { theme: stored, isAuto: false };
  }
  return { theme: getTimeBasedTheme(), isAuto: true };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<InitialThemeState>(resolveInitialThemeState);

  useEffect(() => {
    applyThemeToDocument(state.theme);
  }, [state.theme]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors
    }
    setState({ theme: nextTheme, isAuto: false });
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const nextTheme: ThemeMode = prev.theme === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Ignore storage access errors
      }
      return { theme: nextTheme, isAuto: false };
    });
  }, []);

  const resetToAuto = useCallback(() => {
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    setState({ theme: getTimeBasedTheme(), isAuto: true });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: state.theme,
      isAuto: state.isAuto,
      setTheme,
      toggleTheme,
      resetToAuto,
    }),
    [state.theme, state.isAuto, setTheme, toggleTheme, resetToAuto]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
