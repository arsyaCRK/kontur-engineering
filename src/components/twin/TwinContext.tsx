import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  isSystemEnabled,
  type SystemSlug,
  type ViewMode,
} from '../../config/features';

export interface TwinState {
  activeSystem: SystemSlug | null;
  viewMode: ViewMode;
  setActiveSystem: (slug: SystemSlug | null) => void;
  setViewMode: (mode: ViewMode) => void;
  resetView: () => void;
}

const TwinContext = createContext<TwinState | null>(null);
const TwinCameraRevisionContext = createContext<number>(0);

export function TwinProvider({ children }: { children: ReactNode }) {
  const [activeSystem, setActiveSystemRaw] = useState<SystemSlug | null>(null);
  const [viewMode, setViewModeState] = useState<ViewMode>('xray');
  const [cameraRevision, setCameraRevision] = useState<number>(0);

  const setActiveSystem = useCallback((slug: SystemSlug | null) => {
    if (slug !== null && !isSystemEnabled(slug)) {
      setActiveSystemRaw(null);
      return;
    }
    setActiveSystemRaw(slug);
    setCameraRevision((rev) => rev + 1);
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
  }, []);

  const resetView = useCallback(() => {
    setActiveSystemRaw(null);
    setCameraRevision((rev) => rev + 1);
  }, []);

  const value = useMemo<TwinState>(
    () => ({
      activeSystem,
      viewMode,
      setActiveSystem,
      setViewMode,
      resetView,
    }),
    [activeSystem, viewMode, setActiveSystem, setViewMode, resetView],
  );

  return (
    <TwinContext.Provider value={value}>
      <TwinCameraRevisionContext.Provider value={cameraRevision}>
        {children}
      </TwinCameraRevisionContext.Provider>
    </TwinContext.Provider>
  );
}

export function useTwin(): TwinState {
  const ctx = useContext(TwinContext);
  if (!ctx) {
    throw new Error('useTwin must be used within a TwinProvider');
  }
  return ctx;
}

export function useTwinCameraRevision(): number {
  return useContext(TwinCameraRevisionContext);
}
