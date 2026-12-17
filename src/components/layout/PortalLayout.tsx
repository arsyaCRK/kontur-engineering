import { useEffect } from 'react';
import { matchPath, Outlet, useLocation } from 'react-router-dom';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import { DigitalTwinViewport } from '../twin/DigitalTwinViewport';
import { TwinProvider } from '../twin/TwinContext';
import type { TwinViewportMode } from '../twin/types';
import { PageTransition } from '../ui/Motion';
import { Footer } from './Footer';
import { Header } from './Header';

export function PortalLayout() {
  const { pathname } = useLocation();

  const systemMatch = matchPath('/systems/:slug', pathname);
  const rawSlug = systemMatch?.params.slug ?? '';

  let mode: TwinViewportMode = 'paused';
  let routeSystemSlug: SystemSlug | null = null;

  if (pathname === '/') {
    mode = 'hero';
    routeSystemSlug = null;
  } else if (systemMatch && isSystemEnabled(rawSlug)) {
    mode = 'system';
    routeSystemSlug = rawSlug;
  }

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }
    }
  }, [pathname]);

  return (
    <TwinProvider>
      <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <Header />
        <main className="flex-1">
          <DigitalTwinViewport mode={mode} routeSystemSlug={routeSystemSlug} />
          <PageTransition routeKey={pathname}>
            <Outlet />
          </PageTransition>
        </main>
        <Footer />
      </div>
    </TwinProvider>
  );
}
