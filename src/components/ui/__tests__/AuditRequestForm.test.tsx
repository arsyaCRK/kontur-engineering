import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AuditRequestForm } from '../AuditRequestForm';

describe('AuditRequestForm', () => {
  it('blocks empty submission and renders accessible inline validation errors', async () => {
    const user = userEvent.setup();
    render(<AuditRequestForm />);

    await user.click(
      screen.getByRole('button', { name: /Отправить заявку на аудит/i })
    );

    const orgInput = screen.getByLabelText(/Организация/i);
    const nameInput = screen.getByLabelText(/Контактное лицо/i);
    const contactInput = screen.getByLabelText(/Телефон или Email/i);

    expect(orgInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(contactInput).toHaveAttribute('aria-invalid', 'true');

    expect(orgInput).toHaveAccessibleDescription(/Укажите наименование организации/i);
    expect(nameInput).toHaveAccessibleDescription(/Укажите контактное лицо/i);
    expect(contactInput).toHaveAccessibleDescription(/Укажите телефон или email/i);
  });

  it('validates contact format for phone or email', async () => {
    const user = userEvent.setup();
    render(<AuditRequestForm />);

    await user.type(screen.getByLabelText(/Организация/i), 'ООО «Технопарк»');
    await user.type(screen.getByLabelText(/Контактное лицо/i), 'Иван Петров');
    await user.type(screen.getByLabelText(/Телефон или Email/i), '12345');

    await user.click(
      screen.getByRole('button', { name: /Отправить заявку на аудит/i })
    );

    const contactInput = screen.getByLabelText(/Телефон или Email/i);
    expect(contactInput).toHaveAttribute('aria-invalid', 'true');
    expect(contactInput).toHaveAccessibleDescription(/не менее 10 цифр/i);
  });

  it('applies prefill for enabled systems and strips disabled fire-safety', () => {
    render(
      <AuditRequestForm
        prefill={{
          buildingType: 'industrial',
          areaTier: '20k-50k',
          systems: ['power', 'mechanics', 'fire-safety'],
          summaryNote: 'Обследование ГРЩ и чиллеров на кровле.',
        }}
      />
    );

    expect(screen.getByLabelText(/Тип объекта/i)).toHaveValue('industrial');
    expect(screen.getByLabelText(/Площадь объекта/i)).toHaveValue('20k-50k');
    expect(screen.getByLabelText(/Комментарий/i)).toHaveValue(
      'Обследование ГРЩ и чиллеров на кровле.'
    );

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(5);

    const powerCheckbox = checkboxes.find(
      (el) => (el as HTMLInputElement).value === 'power'
    );
    const mechanicsCheckbox = checkboxes.find(
      (el) => (el as HTMLInputElement).value === 'mechanics'
    );
    const skudCheckbox = checkboxes.find(
      (el) => (el as HTMLInputElement).value === 'skud'
    );

    expect(powerCheckbox).toBeChecked();
    expect(mechanicsCheckbox).toBeChecked();
    expect(skudCheckbox).not.toBeChecked();

    expect(screen.queryByText(/Пожарная сигнализация/i)).not.toBeInTheDocument();
    expect(
      checkboxes.find((el) => (el as HTMLInputElement).value === 'fire-safety')
    ).toBeUndefined();
  });

  it('submits a valid request and displays a KI-2026-XXXX ticket inside an aria-live status region', async () => {
    const user = userEvent.setup();
    render(
      <AuditRequestForm
        prefill={{
          systems: ['power', 'fire-safety'],
        }}
      />
    );

    await user.type(screen.getByLabelText(/Организация/i), 'АО «Логистик Центр»');
    await user.type(screen.getByLabelText(/Контактное лицо/i), 'Мария Орлова');
    await user.type(
      screen.getByLabelText(/Телефон или Email/i),
      'orlova@logistic.example'
    );

    await user.click(
      screen.getByRole('button', { name: /Отправить заявку на аудит/i })
    );

    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toHaveAttribute('aria-live', 'polite');
    expect(statusRegion.textContent).toMatch(/KI-2026-\d{4}/);
    expect(within(statusRegion).getByText('Энергетика')).toBeInTheDocument();
    expect(
      within(statusRegion).queryByText(/Пожарная сигнализация/i)
    ).not.toBeInTheDocument();

    await user.click(
      within(statusRegion).getByRole('button', {
        name: /Отправить ещё одну заявку/i,
      })
    );
    expect(screen.getByLabelText(/Организация/i)).toBeInTheDocument();
  });
});
