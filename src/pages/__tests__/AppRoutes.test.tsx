import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../App';

function renderRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AppRoutes />
    </MemoryRouter>
  );
}

describe('AppRoutes integration', () => {
  beforeAll(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });
  it.each([
    ['/', /Комплексное техническое обслуживание инженерных систем зданий/i],
    ['/systems/skud', /СКУД — контроль и управление доступом/i],
    ['/systems/cctv', /Видеонаблюдение \(CCTV\)/i],
    ['/systems/automation', /Автоматика и диспетчеризация \(BMS\)/i],
    ['/systems/mechanics', /Механика: ОВиК, ИТП и водоотведение/i],
    ['/systems/power', /Энергетика и электроснабжение/i],
    ['/comprehensive', /Комплексное ТО инженерных систем здания/i],
    ['/cases', /Объекты на обслуживании/i],
    ['/about', /Инженерный подход к эксплуатации/i],
    ['/contacts', /Контакты и заявка на аудит/i],
  ])('renders expected h1 for route %s', (path, expectedHeading) => {
    renderRoute(path);
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(expectedHeading);
  });

  it.each([
    '/systems/fire-safety',
    '/systems/unknown',
    '/systems/%3Cscript%3E',
    '/nonexistent',
  ])('renders NotFoundPage (404) for invalid or disabled route %s', (path) => {
    renderRoute(path);
    expect(screen.getByText(/404 \/\/ МАРШРУТ НЕ НАЙДЕН/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Запрошенный раздел не существует/i,
      })
    ).toBeInTheDocument();
  });

  it.each(['/', '/comprehensive', '/cases', '/contacts'])(
    'never leaks fire-safety or Пожарная сигнализация on %s',
    (path) => {
      const { container } = renderRoute(path);
      expect(container.textContent).not.toMatch(/Пожарная сигнализация/i);
      expect(container.textContent).not.toMatch(/fire-safety/i);
      expect(container.querySelector('a[href*="fire-safety"]')).toBeNull();
    }
  );

  it('calculates PPR summary without prices on /comprehensive and prefills /contacts on transfer', async () => {
    const user = userEvent.setup();
    const { container } = renderRoute('/comprehensive');

    await user.click(screen.getByRole('button', { name: /Производственный корпус/i }));
    await user.click(screen.getByRole('button', { name: /20 000 – 50 000 м²/i }));

    expect(container.textContent).not.toMatch(/[₽$€]/);
    expect(screen.getByText(/Ежемесячный регламент ППР/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Передать состав в заявку на аудит/i })
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Контакты и заявка на аудит/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Тип объекта/i)).toHaveValue('industrial');
    expect(screen.getByLabelText(/Площадь объекта/i)).toHaveValue('20k-50k');
    const commentField = screen.getByLabelText(/Комментарий/i) as HTMLTextAreaElement;
    expect(commentField.value).toContain('Производственный корпус');
    expect(commentField.value).toContain('20 000 – 50 000 м²');

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(5);
    for (const box of checkboxes) {
      expect(box).toBeChecked();
    }
  });

  it('prefills enabled system from /contacts?system=power and ignores disabled /contacts?system=fire-safety', () => {
    const { unmount } = renderRoute('/contacts?system=power');

    const checkboxes = screen.getAllByRole('checkbox');
    const powerBox = checkboxes.find((el) => (el as HTMLInputElement).value === 'power');
    const skudBox = checkboxes.find((el) => (el as HTMLInputElement).value === 'skud');
    expect(powerBox).toBeChecked();
    expect(skudBox).not.toBeChecked();

    unmount();

    renderRoute('/contacts?system=fire-safety');
    const boxesAfter = screen.getAllByRole('checkbox');
    expect(boxesAfter).toHaveLength(5);
    for (const box of boxesAfter) {
      expect(box).not.toBeChecked();
    }
    expect(screen.queryByText(/Пожарная сигнализация/i)).not.toBeInTheDocument();
  });
});
