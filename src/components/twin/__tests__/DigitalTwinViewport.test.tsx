import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY, ThemeProvider } from '../../../context/ThemeContext';
import type { DigitalTwinCanvasProps } from '../DigitalTwinCanvas';
import { DigitalTwinViewport } from '../DigitalTwinViewport';
import { TwinProvider } from '../TwinContext';
import * as webglModule from '../webgl';

let mockCanvasShouldThrow = false;
let latestOnContextLost: (() => void) | null = null;
let latestCanvasProps: DigitalTwinCanvasProps | null = null;

vi.mock('../DigitalTwinCanvas', () => ({
  default: function MockDigitalTwinCanvas(props: DigitalTwinCanvasProps) {
    latestCanvasProps = props;
    latestOnContextLost = props.onContextLost;
    if (mockCanvasShouldThrow) {
      throw new Error('Simulated WebGL2 Canvas crash');
    }
    return (
      <div
        data-testid="mock-webgl-canvas"
        data-paused={String(props.isPaused)}
        data-interactive={String(props.isInteractive)}
      />
    );
  },
}));

function renderViewport(
  ui: React.ReactElement,
  options?: { withTheme?: 'light' | 'dark' },
) {
  if (options?.withTheme) {
    window.localStorage.setItem(THEME_STORAGE_KEY, options.withTheme);
    return render(
      <ThemeProvider>
        <MemoryRouter>
          <TwinProvider>{ui}</TwinProvider>
        </MemoryRouter>
      </ThemeProvider>,
    );
  }

  return render(
    <MemoryRouter>
      <TwinProvider>{ui}</TwinProvider>
    </MemoryRouter>,
  );
}

describe('DigitalTwinViewport', () => {
  beforeEach(() => {
    mockCanvasShouldThrow = false;
    latestOnContextLost = null;
    latestCanvasProps = null;
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders interactive 2D SVG SchematicFallback including SKS when WebGL2 is unavailable', () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);

    const { container } = renderViewport(<DigitalTwinViewport mode="hero" />);

    const fallback = screen.getByTestId('schematic-fallback');
    expect(fallback).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /разрез здания/i })).toBeInTheDocument();
    expect(fallback).toHaveTextContent('СКС ODF');
    expect(fallback).toHaveTextContent('СКС 42U');
    expect(fallback).toHaveTextContent('ПРЕЦ.АС');
    expect(screen.queryByTestId('mock-webgl-canvas')).not.toBeInTheDocument();
    expect(document.querySelector('h1')).toBeNull();
    expect(container.textContent).not.toMatch(/24\/7/);
  });

  it('catches Canvas render errors via ErrorBoundary and renders 2D SVG SchematicFallback', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockCanvasShouldThrow = true;

    renderViewport(<DigitalTwinViewport mode="hero" />);

    await waitFor(() => {
      expect(screen.getByTestId('schematic-fallback')).toBeInTheDocument();
    });
    expect(screen.getByRole('img', { name: /разрез здания/i })).toBeInTheDocument();

    consoleErrorSpy.mockRestore();
  });

  it('switches to 2D SVG SchematicFallback when webglcontextlost occurs', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);

    renderViewport(<DigitalTwinViewport mode="hero" />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });
    expect(latestOnContextLost).not.toBeNull();

    act(() => {
      latestOnContextLost?.();
    });

    expect(screen.getByTestId('schematic-fallback')).toBeInTheDocument();
    expect(screen.getByText(/WebGL-контекст приостановлен/i)).toBeInTheDocument();
  });

  it('renders 6 visible systems incl. SKS, excludes fire-safety, and contains no "24/7"', () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);

    const { container } = renderViewport(<DigitalTwinViewport mode="hero" />);

    const layerGroup = screen.getByRole('group', { name: /Инженерные слои здания/i });
    expect(layerGroup).toHaveTextContent('Энергетика');
    expect(layerGroup).toHaveTextContent('Механика');
    expect(layerGroup).toHaveTextContent('Автоматика и BMS');
    expect(layerGroup).toHaveTextContent('СКУД');
    expect(layerGroup).toHaveTextContent('Видеонаблюдение');
    expect(layerGroup).toHaveTextContent('СКС');

    // 6 visible system buttons + 1 "Все системы" button = 7 total in layer dock
    const layerButtons = layerGroup.querySelectorAll('button');
    expect(layerButtons).toHaveLength(7);

    const telemetry = screen.getByTestId('twin-telemetry-panel');
    expect(telemetry).toHaveTextContent('КОНТУР МОНИТОРИНГА');
    expect(telemetry).toHaveTextContent('6 / 6');

    const fullText = container.textContent ?? '';
    expect(fullText).not.toMatch(/24\/7/);
    expect(fullText).not.toMatch(/fire-safety/i);
    expect(fullText).not.toMatch(/Пожарная сигнализация/i);
    expect(fullText).not.toMatch(/ППКП/i);
  });

  it('renders cleanly in both Light and Dark themes via ThemeProvider with readable light-theme system link', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);
    const user = userEvent.setup();

    const lightRender = renderViewport(<DigitalTwinViewport mode="hero" />, {
      withTheme: 'light',
    });
    expect(screen.getByTestId('schematic-fallback')).toHaveAttribute('data-theme-mode', 'light');
    expect(screen.getByTestId('twin-hud')).toBeInTheDocument();

    // Isolate СКС in light mode and verify high-contrast WCAG AA text color (#4D7C0F -> rgb(77, 124, 15))
    const layerGroup = screen.getByRole('group', { name: /Инженерные слои здания/i });
    const sksBtn = Array.from(layerGroup.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('СКС'),
    );
    await user.click(sksBtn!);
    const detailsLink = screen.getByRole('link', { name: /Подробнее о системе/i });
    expect(detailsLink.style.color).toBe('rgb(63, 98, 18)');
    lightRender.unmount();

    const darkRender = renderViewport(<DigitalTwinViewport mode="hero" />, {
      withTheme: 'dark',
    });
    expect(screen.getByTestId('schematic-fallback')).toHaveAttribute('data-theme-mode', 'dark');
    expect(screen.getByTestId('twin-hud')).toBeInTheDocument();
    darkRender.unmount();
  });

  it('switches view modes (xray -> exploded -> solid) and isolates a system with live telemetry', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);
    const user = userEvent.setup();

    renderViewport(<DigitalTwinViewport mode="hero" />);

    const xrayBtn = screen.getByRole('button', { name: 'Рентген' });
    const explodedBtn = screen.getByRole('button', { name: 'Разрез' });
    const solidBtn = screen.getByRole('button', { name: 'Фасад' });

    expect(xrayBtn).toHaveAttribute('aria-pressed', 'true');
    expect(explodedBtn).toHaveAttribute('aria-pressed', 'false');
    expect(solidBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(explodedBtn);
    expect(xrayBtn).toHaveAttribute('aria-pressed', 'false');
    expect(explodedBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(solidBtn);
    expect(explodedBtn).toHaveAttribute('aria-pressed', 'false');
    expect(solidBtn).toHaveAttribute('aria-pressed', 'true');

    // Select "Энергетика" layer in HUD
    const layerGroup = screen.getByRole('group', { name: /Инженерные слои здания/i });
    const powerBtn = Array.from(layerGroup.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Энергетика'),
    );
    expect(powerBtn).toBeDefined();

    await user.click(powerBtn!);
    expect(powerBtn).toHaveAttribute('aria-pressed', 'true');

    const telemetry = screen.getByTestId('twin-telemetry-panel');
    expect(telemetry).toHaveTextContent('SYS-PWR-01');
    expect(telemetry).toHaveTextContent('418.4');
    expect(telemetry).toHaveTextContent('кВт');
    expect(telemetry).toHaveTextContent('399.8');

    const detailsLink = screen.getByRole('link', { name: /Подробнее о системе/i });
    expect(detailsLink).toHaveAttribute('href', '/systems/power');

    // Reset back to all systems
    const resetBtn = screen.getByRole('button', { name: 'Все системы' });
    await user.click(resetBtn);
    expect(resetBtn).toHaveAttribute('aria-pressed', 'true');
    expect(powerBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders zero-overlap screen-space POI overlay with leader lines and separates colliding POIs', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);
    const user = userEvent.setup();

    renderViewport(<DigitalTwinViewport mode="hero" />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });

    const poiOverlay = screen.getByTestId('poi-overlay');
    const overviewButtons = poiOverlay.querySelectorAll('button[data-poi-id]');
    // 6 visible systems in overview mode
    expect(overviewButtons).toHaveLength(6);

    // Feed 6 intentionally colliding projected anchors at the exact same pixel (500, 300)
    const ids = Array.from(overviewButtons).map((el) => el.getAttribute('data-poi-id')!);
    const handle = latestCanvasProps?.poiOverlayRef?.current;
    expect(handle).toBeTruthy();

    act(() => {
      handle?.update(
        ids.map((id) => ({
          id,
          slug: 'power',
          anchorX: 500,
          anchorY: 300,
          visible: true,
          depth: 10,
        })),
        1200,
        720,
      );
    });

    // Verify every badge received a unique resolved non-overlapping translate3d position
    const rects = Array.from(overviewButtons).map((el) => {
      const transform = (el as HTMLElement).style.transform;
      const match = transform.match(/translate3d\(([-\d.]+)px,\s*([-\d.]+)px/);
      expect(match).not.toBeNull();
      return {
        x: Number(match![1]),
        y: Number(match![2]),
        w: 124,
        h: 28,
      };
    });

    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        const overlapX = a.x < b.x + b.w && a.x + a.w > b.x;
        const overlapY = a.y < b.y + b.h && a.y + a.h > b.y;
        expect(overlapX && overlapY).toBe(false);
      }
    }

    // Clicking the SKS POI pill isolates SKS and displays its telemetry badges
    const sksPoiBtn = screen.getByRole('button', { name: /Изолировать систему: СКС/i });
    await user.click(sksPoiBtn);

    const telemetry = screen.getByTestId('twin-telemetry-panel');
    expect(telemetry).toHaveTextContent('SYS-SKS-06');
    expect(telemetry).toHaveTextContent('96 / 96');
  });

  it('sets aria-hidden="true", smooth collapse classes, and data-frameloop="never" when mode="paused"', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);

    const { rerender } = render(
      <MemoryRouter>
        <TwinProvider>
          <DigitalTwinViewport mode="paused" />
        </TwinProvider>
      </MemoryRouter>,
    );

    const viewport = screen.getByTestId('digital-twin-viewport');
    expect(viewport).toHaveAttribute('aria-hidden', 'true');
    expect(viewport).toHaveAttribute('data-frameloop', 'never');
    expect(viewport.className).toContain('h-0');
    expect(viewport.className).toContain('opacity-0');
    expect(viewport.className).toContain('pointer-events-none');
    // Lazy canvas must NOT mount on direct entry to paused route
    expect(screen.queryByTestId('mock-webgl-canvas')).not.toBeInTheDocument();

    // Enter hero route -> mounts canvas with frameloop="always"
    rerender(
      <MemoryRouter>
        <TwinProvider>
          <DigitalTwinViewport mode="hero" />
        </TwinProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });
    expect(viewport).not.toHaveAttribute('aria-hidden', 'true');
    expect(viewport).toHaveAttribute('data-frameloop', 'always');
    expect(latestCanvasProps?.isPaused).toBe(false);

    // Return to paused route -> canvas stays mounted (persistent WebGL context) with isPaused=true
    rerender(
      <MemoryRouter>
        <TwinProvider>
          <DigitalTwinViewport mode="paused" />
        </TwinProvider>
      </MemoryRouter>,
    );

    expect(viewport).toHaveAttribute('aria-hidden', 'true');
    expect(viewport).toHaveAttribute('data-frameloop', 'never');
    expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    expect(latestCanvasProps?.isPaused).toBe(true);
  });

  it('syncs routeSystemSlug (including SKS) into TwinContext when mode="system"', () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);

    renderViewport(<DigitalTwinViewport mode="system" routeSystemSlug="sks" />);

    const telemetry = screen.getByTestId('twin-telemetry-panel');
    expect(telemetry).toHaveTextContent('SYS-SKS-06');
    expect(telemetry).toHaveTextContent('96 / 96');
    expect(telemetry).toHaveTextContent('10');
    // On system page, "Подробнее о системе" hero CTA link is omitted
    expect(screen.queryByRole('link', { name: /Подробнее о системе/i })).not.toBeInTheDocument();
  });

  it('uses frameloop="demand" when prefers-reduced-motion is active', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);
    vi.spyOn(webglModule, 'prefersReducedMotion').mockReturnValue(true);

    renderViewport(<DigitalTwinViewport mode="hero" />);

    const viewport = screen.getByTestId('digital-twin-viewport');
    expect(viewport).toHaveAttribute('data-frameloop', 'demand');

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });
    expect(latestCanvasProps?.reducedMotion).toBe(true);
  });

  it('keeps mobile touch scroll free (pan-y, isInteractive=false) until 3D orbit is toggled', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string): MediaQueryList => ({
      matches: query.includes('max-width: 767px'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    const user = userEvent.setup();

    renderViewport(<DigitalTwinViewport mode="hero" />);

    const stageBox = screen.getByTestId('twin-stage-box');
    const telemetryDock = screen.getByTestId('twin-hud');
    expect(stageBox.style.touchAction).toBe('pan-y');
    expect(telemetryDock.style.touchAction).toBe('pan-y');

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });
    expect(latestCanvasProps?.isInteractive).toBe(false);

    const orbitToggle = screen.getByRole('button', { name: /Включить вращение 3D/i });
    expect(orbitToggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(orbitToggle);
    expect(orbitToggle).toHaveAttribute('aria-pressed', 'true');
    expect(orbitToggle).toHaveAttribute('aria-label', 'Зафиксировать 3D для прокрутки');
    expect(stageBox.style.touchAction).toBe('none');
    // Telemetry dock below 3D stage ALWAYS keeps pan-y scroll free even while 3D orbit is enabled
    expect(telemetryDock.style.touchAction).toBe('pan-y');
    expect(latestCanvasProps?.isInteractive).toBe(true);
  });

  it('crossfades smoothly from 2D blueprint overlay to 3D canvas once onReady fires', async () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(true);

    renderViewport(<DigitalTwinViewport mode="hero" />);

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });

    const viewport = screen.getByTestId('digital-twin-viewport');
    expect(viewport).toHaveAttribute('data-3d-ready', 'false');
    const transitionLayer = screen.getByTestId('twin-2d-transition-layer');
    expect(transitionLayer.className).toContain('opacity-100');

    act(() => {
      latestCanvasProps?.onReady?.();
    });

    expect(viewport).toHaveAttribute('data-3d-ready', 'true');
    expect(screen.getByTestId('twin-2d-transition-layer').className).toContain('opacity-0');
    expect(screen.getByTestId('twin-canvas-host').className).toContain('opacity-100');

    await waitFor(
      () => {
        expect(screen.queryByTestId('twin-2d-transition-layer')).not.toBeInTheDocument();
      },
      { timeout: 1500 },
    );
  });
});
