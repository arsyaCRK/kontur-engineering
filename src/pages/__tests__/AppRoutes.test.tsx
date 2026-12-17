import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../App';
import { THEME_STORAGE_KEY } from '../../context/ThemeContext';

function renderRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppRoutes />
    </MemoryRouter>
  );
}

const ALL_PUBLIC_ROUTES: ReadonlyArray<[string, RegExp]> = [
  ['/', /Техническое обслуживание инженерных систем зданий/i],
  ['/systems/skud', /СКУД — контроль и управление доступом/i],
  ['/systems/cctv', /Видеонаблюдение \(CCTV\)/i],
  ['/systems/automation', /Автоматика и диспетчеризация \(BMS\)/i],
  ['/systems/mechanics', /Механика: ОВиК, кондиционирование, ИТП и водоотведение/i],
  ['/systems/power', /Энергетика и электроснабжение/i],
  ['/systems/sks', /Структурированные кабельные системы \(СКС\)/i],
  ['/comprehensive', /Комплексное ТО инженерных систем здания/i],
  ['/sla-24-7', /Диспетчеризация 24\/7 и SLA/i],
  ['/cases', /Объекты на обслуживании/i],
  ['/about', /Инженерный подход к эксплуатации/i],
  ['/contacts', /Контакты и запрос расчёта КП/i],
];

describe('AppRoutes integration', () => {
  beforeAll(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  beforeEach(() => {
    window.localStorage.removeItem(THEME_STORAGE_KEY);
    delete document.documentElement.dataset.theme;
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it.each(ALL_PUBLIC_ROUTES)(
    'renders expected h1 and zero «аудит» for route %s',
    (path, expectedHeading) => {
      const { container } = renderRoute(path);
      const headings = screen.getAllByRole('heading', { level: 1 });
      expect(headings).toHaveLength(1);
      expect(headings[0]).toHaveTextContent(expectedHeading);
      expect(container.textContent).not.toMatch(/аудит/i);
    }
  );

  it('contains zero «комплексное» and zero «24/7» inside <main> on /', () => {
    renderRoute('/');
    const main = screen.getByRole('main');
    expect(main.textContent).not.toMatch(/комплексное/i);
    expect(main.textContent).not.toMatch(/24\/7/i);
    expect(main.textContent).not.toMatch(/аудит/i);
  });

  it.each([
    '/systems/fire-safety',
    '/systems/unknown',
    '/systems/%3Cscript%3E',
    '/nonexistent',
  ])('renders NotFoundPage (404) for invalid or disabled route %s', (path) => {
    const { container } = renderRoute(path);
    expect(screen.getByText(/404 \/\/ МАРШРУТ НЕ НАЙДЕН/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Запрошенный раздел не существует/i,
      })
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/аудит/i);
  });

  it.each(['/', '/comprehensive', '/sla-24-7', '/cases', '/contacts'])(
    'never leaks fire-safety or Пожарная сигнализация on %s',
    (path) => {
      const { container } = renderRoute(path);
      expect(container.textContent).not.toMatch(/Пожарная сигнализация/i);
      expect(container.textContent).not.toMatch(/fire-safety/i);
      expect(container.querySelector('a[href*="fire-safety"]')).toBeNull();
    }
  );

  it('toggles theme via Header button inside AppRoutes', async () => {
    const user = userEvent.setup();
    renderRoute('/');

    const initialTheme = document.documentElement.dataset.theme;
    const toggleButtons = screen.getAllByRole('button', {
      name: /Переключить на (светлую|тёмную) тему/i,
    });

    await user.click(toggleButtons[0]);
    expect(document.documentElement.dataset.theme).toBe(
      initialTheme === 'dark' ? 'light' : 'dark'
    );
  });

  it('calculates PPR summary without prices on /comprehensive and prefills /contacts on transfer', async () => {
    const user = userEvent.setup();
    const { container } = renderRoute('/comprehensive');

    await user.click(screen.getByRole('button', { name: /ЦОД/i }));
    await user.click(screen.getByRole('button', { name: /1 000 – 5 000 м²/i }));

    expect(container.textContent).not.toMatch(/[₽$€]/);
    expect(screen.getByText(/Ежемесячный регламент ППР/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Передать состав в запрос КП/i })
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Контакты и запрос расчёта КП/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Тип объекта/i)).toHaveValue('data-center');
    expect(screen.getByLabelText(/Площадь объекта/i)).toHaveValue('1k-5k');
    const commentField = screen.getByLabelText(/Ссылка на ТЗ/i) as HTMLTextAreaElement;
    expect(commentField.value).toContain('ЦОД');
    expect(commentField.value).toContain('1 000 – 5 000 м²');

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(6);
    for (const box of checkboxes) {
      expect(box).toBeChecked();
    }
  });

  it('prefills enabled system from /contacts?system=sks and ignores disabled /contacts?system=fire-safety', () => {
    const { unmount } = renderRoute('/contacts?system=sks');

    const checkboxes = screen.getAllByRole('checkbox');
    const sksBox = checkboxes.find((el) => (el as HTMLInputElement).value === 'sks');
    const skudBox = checkboxes.find((el) => (el as HTMLInputElement).value === 'skud');
    expect(sksBox).toBeChecked();
    expect(skudBox).not.toBeChecked();

    unmount();

    renderRoute('/contacts?system=fire-safety');
    const boxesAfter = screen.getAllByRole('checkbox');
    expect(boxesAfter).toHaveLength(6);
    for (const box of boxesAfter) {
      expect(box).not.toBeChecked();
    }
    expect(screen.queryByText(/Пожарная сигнализация/i)).not.toBeInTheDocument();
  });
});
