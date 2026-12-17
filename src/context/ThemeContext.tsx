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
  const color = theme === 'light' ? '#E4E5E7' : '#0A0D12';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document.documentElement.style.backgroundColor = color;
  if (document.body) {
    document.body.style.backgroundColor = color;
  }

  // Update meta[name="theme-color"] in-place and re-insert so iOS Safari / Android Chrome repaint status bar immediately
  const existingThemeMetas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (existingThemeMetas.length === 1) {
    existingThemeMetas[0].setAttribute('content', color);
    // Re-appending the same node nudges iOS Safari to re-sample theme-color without dropping KVO listeners
    document.head.appendChild(existingThemeMetas[0]);
  } else {
    existingThemeMetas.forEach((node) => node.remove());
    const nextMeta = document.createElement('meta');
    nextMeta.name = 'theme-color';
    nextMeta.content = color;
    document.head.appendChild(nextMeta);
  }

  let appleStatus = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-status-bar-style"]'
  );
  if (!appleStatus) {
    appleStatus = document.createElement('meta');
    appleStatus.name = 'apple-mobile-web-app-status-bar-style';
    document.head.appendChild(appleStatus);
  }
  appleStatus.content = theme === 'light' ? 'default' : 'black-translucent';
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
