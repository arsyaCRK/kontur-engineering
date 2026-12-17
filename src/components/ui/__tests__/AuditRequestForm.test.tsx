import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AuditRequestForm } from '../AuditRequestForm';

describe('AuditRequestForm', () => {
  it('blocks empty submission, renders inline errors, and never contains «аудит»', async () => {
    const user = userEvent.setup();
    const { container } = render(<AuditRequestForm />);

    expect(container.textContent).not.toMatch(/аудит/i);

    await user.click(
      screen.getByRole('button', { name: /Отправить ТЗ на расчёт КП/i })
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
      screen.getByRole('button', { name: /Отправить ТЗ на расчёт КП/i })
    );

    const contactInput = screen.getByLabelText(/Телефон или Email/i);
    expect(contactInput).toHaveAttribute('aria-invalid', 'true');
    expect(contactInput).toHaveAccessibleDescription(/не менее 10 цифр/i);
  });

  it('supports data-center/other, under-1k/1k-5k, all 6 visible systems incl. sks, and strips disabled fire-safety', async () => {
    const user = userEvent.setup();
    render(
      <AuditRequestForm
        prefill={{
          buildingType: 'data-center',
          areaTier: 'under-1k',
          systems: ['power', 'sks', 'fire-safety'],
          summaryNote: 'ТЗ на обслуживание ГРЩ, прецизионных кондиционеров и СКС.',
        }}
      />
    );

    const buildingSelect = screen.getByLabelText(/Тип объекта/i);
    const areaSelect = screen.getByLabelText(/Площадь объекта/i);

    expect(buildingSelect).toHaveValue('data-center');
    expect(areaSelect).toHaveValue('under-1k');
    expect(screen.getByLabelText(/Ссылка на ТЗ/i)).toHaveValue(
      'ТЗ на обслуживание ГРЩ, прецизионных кондиционеров и СКС.'
    );

    await user.selectOptions(buildingSelect, 'other');
    expect(buildingSelect).toHaveValue('other');

    await user.selectOptions(areaSelect, '1k-5k');
    expect(areaSelect).toHaveValue('1k-5k');

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(6);

    const powerCheckbox = checkboxes.find(
      (el) => (el as HTMLInputElement).value === 'power'
    );
    const sksCheckbox = checkboxes.find(
      (el) => (el as HTMLInputElement).value === 'sks'
    );
    const skudCheckbox = checkboxes.find(
      (el) => (el as HTMLInputElement).value === 'skud'
    );

    expect(powerCheckbox).toBeChecked();
    expect(sksCheckbox).toBeChecked();
    expect(skudCheckbox).not.toBeChecked();

    expect(screen.queryByText(/Пожарная сигнализация/i)).not.toBeInTheDocument();
    expect(
      checkboxes.find((el) => (el as HTMLInputElement).value === 'fire-safety')
    ).toBeUndefined();
  });

  it('attaches TZ files, allows removing a file, and submits a KI-2026-XXXX confirmation inside aria-live', async () => {
    const user = userEvent.setup();
    render(
      <AuditRequestForm
        prefill={{
          systems: ['power', 'sks', 'fire-safety'],
        }}
      />
    );

    const fileInput = screen.getByLabelText(/Прикрепить ТЗ и регламенты/i);
    const tzPdf = new File(['tz content'], 'tz-object-2026.pdf', {
      type: 'application/pdf',
    });
    const specXlsx = new File(['spec'], 'equipment-spec.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    await user.upload(fileInput, [tzPdf, specXlsx]);
    expect(screen.getByText('tz-object-2026.pdf')).toBeInTheDocument();
    expect(screen.getByText('equipment-spec.xlsx')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Удалить файл equipment-spec\.xlsx/i })
    );
    expect(screen.queryByText('equipment-spec.xlsx')).not.toBeInTheDocument();
    expect(screen.getByText('tz-object-2026.pdf')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Организация/i), 'АО «Логистик Центр»');
    await user.type(screen.getByLabelText(/Контактное лицо/i), 'Мария Орлова');
    await user.type(
      screen.getByLabelText(/Телефон или Email/i),
      'orlova@logistic.example'
    );

    await user.click(
      screen.getByRole('button', { name: /Отправить ТЗ на расчёт КП/i })
    );

    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toHaveAttribute('aria-live', 'polite');
    expect(statusRegion.textContent).toMatch(/KI-2026-\d{4}/);
    expect(statusRegion.textContent).not.toMatch(/аудит/i);
    expect(within(statusRegion).getByText('Энергетика')).toBeInTheDocument();
    expect(within(statusRegion).getByText('СКС')).toBeInTheDocument();
    expect(within(statusRegion).getByText('tz-object-2026.pdf')).toBeInTheDocument();
    expect(
      within(statusRegion).queryByText(/Пожарная сигнализация/i)
    ).not.toBeInTheDocument();

    await user.click(
      within(statusRegion).getByRole('button', {
        name: /Направить ещё один запрос КП/i,
      })
    );
    expect(screen.getByLabelText(/Организация/i)).toBeInTheDocument();
  });
});
