import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
) {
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
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders interactive 2D SVG SchematicFallback when WebGL2 is unavailable', () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);

    renderViewport(<DigitalTwinViewport mode="hero" />);

    const fallback = screen.getByTestId('schematic-fallback');
    expect(fallback).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /разрез здания/i })).toBeInTheDocument();
    expect(screen.queryByTestId('mock-webgl-canvas')).not.toBeInTheDocument();
    expect(document.querySelector('h1')).toBeNull();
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

  it('renders 5 visible systems and zero mentions of fire-safety in HUD and 2D SVG', () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);

    const { container } = renderViewport(<DigitalTwinViewport mode="hero" />);

    const layerGroup = screen.getByRole('group', { name: /Инженерные слои здания/i });
    expect(layerGroup).toHaveTextContent('Энергетика');
    expect(layerGroup).toHaveTextContent('Механика');
    expect(layerGroup).toHaveTextContent('Автоматика и BMS');
    expect(layerGroup).toHaveTextContent('СКУД');
    expect(layerGroup).toHaveTextContent('Видеонаблюдение');

    // Verify 5 visible system buttons + 1 "Все системы" button = 6 total in layer dock
    const layerButtons = layerGroup.querySelectorAll('button');
    expect(layerButtons).toHaveLength(6);

    const fullText = container.textContent ?? '';
    expect(fullText).not.toMatch(/fire-safety/i);
    expect(fullText).not.toMatch(/Пожарная сигнализация/i);
    expect(fullText).not.toMatch(/ППКП/i);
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

  it('sets aria-hidden="true", hidden class, and data-frameloop="never" when mode="paused"', async () => {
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
    expect(viewport.className).toContain('hidden');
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

  it('syncs routeSystemSlug into TwinContext when mode="system"', () => {
    vi.spyOn(webglModule, 'isWebGL2Available').mockReturnValue(false);

    renderViewport(<DigitalTwinViewport mode="system" routeSystemSlug="mechanics" />);

    const telemetry = screen.getByTestId('twin-telemetry-panel');
    expect(telemetry).toHaveTextContent('SYS-MEC-02');
    expect(telemetry).toHaveTextContent('7.2 / 12.1');
    expect(telemetry).toHaveTextContent('°C');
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

    const viewport = screen.getByTestId('digital-twin-viewport');
    expect(viewport.style.touchAction).toBe('pan-y');

    await waitFor(() => {
      expect(screen.getByTestId('mock-webgl-canvas')).toBeInTheDocument();
    });
    expect(latestCanvasProps?.isInteractive).toBe(false);

    const orbitToggle = screen.getByRole('button', { name: /Вращать 3D/i });
    expect(orbitToggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(orbitToggle);
    expect(orbitToggle).toHaveAttribute('aria-pressed', 'true');
    expect(viewport.style.touchAction).toBe('none');
    expect(latestCanvasProps?.isInteractive).toBe(true);
  });
});
