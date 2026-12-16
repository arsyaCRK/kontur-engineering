import { CheckCircle2, RotateCcw, Send } from 'lucide-react';
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { isSystemEnabled, type SystemSlug } from '../../config/features';
import type { BuildingType } from '../../data/cases';
import {
  AREA_TIERS,
  BUILDING_TYPES,
  type AreaTier,
  type AuditPrefillState,
} from '../../data/configurator';
import { getVisibleSystems } from '../../data/systems';
import { SystemIcon } from './SystemIcon';

export interface AuditRequestFormProps {
  prefill?: AuditPrefillState;
}

interface FormErrors {
  organization?: string;
  contactName?: string;
  contact?: string;
}

interface SubmittedReceipt {
  ticketId: string;
  organization: string;
  contactName: string;
  contact: string;
  buildingTypeLabel: string;
  areaTierLabel: string;
  selectedSlugs: SystemSlug[];
  comment: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_SUMMARY_NOTE_LENGTH = 1000;
const VALID_BUILDING_TYPES = new Set<string>(BUILDING_TYPES.map((b) => b.value));
const VALID_AREA_TIERS = new Set<string>(AREA_TIERS.map((a) => a.value));

function sanitizeBuildingType(value?: unknown): BuildingType | undefined {
  return typeof value === 'string' && VALID_BUILDING_TYPES.has(value)
    ? (value as BuildingType)
    : undefined;
}

function sanitizeAreaTier(value?: unknown): AreaTier | undefined {
  return typeof value === 'string' && VALID_AREA_TIERS.has(value)
    ? (value as AreaTier)
    : undefined;
}

function sanitizeSummaryNote(value?: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  return value.slice(0, MAX_SUMMARY_NOTE_LENGTH);
}

function isValidContactValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (EMAIL_PATTERN.test(trimmed)) {
    return true;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10;
}

function sanitizeEnabledSystems(systems?: readonly string[]): SystemSlug[] {
  if (!systems || systems.length === 0) {
    return [];
  }
  const unique: SystemSlug[] = [];
  for (const slug of systems) {
    if (isSystemEnabled(slug) && !unique.includes(slug)) {
      unique.push(slug);
    }
  }
  return unique;
}

function generateTicketId(): string {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `KI-2026-${suffix}`;
}

export function AuditRequestForm({ prefill }: AuditRequestFormProps) {
  const formId = useId();
  const visibleSystems = useMemo(() => getVisibleSystems(), []);

  const prefillBuildingType = sanitizeBuildingType(prefill?.buildingType);
  const prefillAreaTier = sanitizeAreaTier(prefill?.areaTier);
  const prefillSummaryNote = sanitizeSummaryNote(prefill?.summaryNote);
  const prefillHasSystems = Array.isArray(prefill?.systems);
  const prefillSystemsKey = prefillHasSystems
    ? sanitizeEnabledSystems(prefill?.systems).join(',')
    : '';
  const initialSystems = useMemo(
    () => (prefillSystemsKey ? (prefillSystemsKey.split(',') as SystemSlug[]) : []),
    [prefillSystemsKey]
  );

  const [organization, setOrganization] = useState('');
  const [contactName, setContactName] = useState('');
  const [contact, setContact] = useState('');
  const [buildingType, setBuildingType] = useState<BuildingType>(
    prefillBuildingType ?? BUILDING_TYPES[0].value
  );
  const [areaTier, setAreaTier] = useState<AreaTier>(
    prefillAreaTier ?? AREA_TIERS[1].value
  );
  const [selectedSystems, setSelectedSystems] = useState<SystemSlug[]>(initialSystems);
  const [comment, setComment] = useState(prefillSummaryNote ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  useEffect(() => {
    if (prefillBuildingType) {
      setBuildingType(prefillBuildingType);
    }
    if (prefillAreaTier) {
      setAreaTier(prefillAreaTier);
    }
    if (prefillHasSystems) {
      setSelectedSystems(
        prefillSystemsKey ? (prefillSystemsKey.split(',') as SystemSlug[]) : []
      );
    }
    if (prefillSummaryNote !== undefined) {
      setComment(prefillSummaryNote);
    }
  }, [
    prefillBuildingType,
    prefillAreaTier,
    prefillHasSystems,
    prefillSystemsKey,
    prefillSummaryNote,
  ]);

  function toggleSystem(slug: SystemSlug) {
    if (!isSystemEnabled(slug)) {
      return;
    }
    setSelectedSystems((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  }

  function validate(): FormErrors {
    const nextErrors: FormErrors = {};
    if (!organization.trim()) {
      nextErrors.organization = 'Укажите наименование организации.';
    }
    if (!contactName.trim()) {
      nextErrors.contactName = 'Укажите контактное лицо.';
    }
    if (!contact.trim()) {
      nextErrors.contact = 'Укажите телефон или email для обратной связи.';
    } else if (!isValidContactValue(contact)) {
      nextErrors.contact = 'Введите корректный телефон (не менее 10 цифр) или email.';
    }
    return nextErrors;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    const sanitizedSystems = sanitizeEnabledSystems(selectedSystems);
    const buildingTypeLabel =
      BUILDING_TYPES.find((b) => b.value === buildingType)?.label ?? buildingType;
    const areaTierLabel =
      AREA_TIERS.find((a) => a.value === areaTier)?.label ?? areaTier;

    setReceipt({
      ticketId: generateTicketId(),
      organization: organization.trim(),
      contactName: contactName.trim(),
      contact: contact.trim(),
      buildingTypeLabel,
      areaTierLabel,
      selectedSlugs: sanitizedSystems,
      comment: comment.trim(),
    });
  }

  function handleReset() {
    setReceipt(null);
    setOrganization('');
    setContactName('');
    setContact('');
    setErrors({});
  }

  const orgInputId = `${formId}-organization`;
  const orgErrorId = `${formId}-organization-error`;
  const nameInputId = `${formId}-contact-name`;
  const nameErrorId = `${formId}-contact-name-error`;
  const contactInputId = `${formId}-contact`;
  const contactErrorId = `${formId}-contact-error`;
  const buildingSelectId = `${formId}-building-type`;
  const areaSelectId = `${formId}-area-tier`;
  const commentInputId = `${formId}-comment`;

  if (receipt) {
    const selectedDefs = visibleSystems.filter((sys) =>
      receipt.selectedSlugs.includes(sys.slug)
    );

    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-[6px] border border-[#263040] bg-[#11161E] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#263040] pb-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-6 w-6 shrink-0 text-[#10B981]"
            />
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#10B981]">
                Обращение зарегистрировано
              </p>
              <h3 className="mt-1 text-xl font-semibold text-[#F1F5F9]">
                Заявка на инженерный аудит принята
              </h3>
            </div>
          </div>
          <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2">
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]">
              Номер заявки
            </span>
            <span className="font-mono text-base font-semibold tabular-nums text-[#22D3EE]">
              {receipt.ticketId}
            </span>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12]/60 p-3.5">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
              Организация
            </dt>
            <dd className="mt-1 font-medium text-[#F1F5F9]">{receipt.organization}</dd>
          </div>
          <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12]/60 p-3.5">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
              Контактное лицо
            </dt>
            <dd className="mt-1 font-medium text-[#F1F5F9]">
              {receipt.contactName}{' '}
              <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                · {receipt.contact}
              </span>
            </dd>
          </div>
          <div className="rounded-[4px] border border-[#263040] bg-[#0A0D12]/60 p-3.5 sm:col-span-2">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
              Параметры объекта
            </dt>
            <dd className="mt-1 font-medium text-[#F1F5F9]">
              {receipt.buildingTypeLabel} ·{' '}
              <span className="font-mono tabular-nums text-[#94A3B8]">
                {receipt.areaTierLabel}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#94A3B8]">
            Выбранные инженерные системы
          </p>
          {selectedDefs.length > 0 ? (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {selectedDefs.map((sys) => (
                <li
                  key={sys.slug}
                  className="inline-flex items-center gap-2 rounded-[4px] border border-[#263040] bg-[#18202B] px-2.5 py-1.5 text-xs font-medium text-[#F1F5F9]"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: sys.color }}
                  />
                  <SystemIcon name={sys.iconName} color={sys.color} className="h-3.5 w-3.5" />
                  <span>{sys.shortName}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-sm text-[#94A3B8]">
              Состав систем будет уточнён главным инженером при обследовании объекта.
            </p>
          )}
        </div>

        <p className="mt-5 text-xs leading-relaxed text-[#94A3B8]">
          Демонстрационный режим: данные формы обработаны локально в браузере без передачи на
          внешний сервер.
        </p>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#263040] bg-[#18202B] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:bg-[#1E2836]"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4 text-[#22D3EE]" />
            <span>Отправить ещё одну заявку</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[6px] border border-[#263040] bg-[#11161E] p-5 sm:p-7"
    >
      <div className="mb-6 flex items-center justify-between border-b border-[#263040] pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#22D3EE]">
            Запрос технического аудита
          </p>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Заполните параметры объекта для расчёта регламента ППР и согласования выезда инженера.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor={orgInputId}
            className="mb-1.5 block text-sm font-medium text-[#F1F5F9]"
          >
            Организация <span className="text-[#F59E0B]">*</span>
          </label>
          <input
            id={orgInputId}
            name="organization"
            type="text"
            required
            autoComplete="organization"
            placeholder="ООО «Бизнес-Парк Север»"
            value={organization}
            onChange={(e) => {
              setOrganization(e.target.value);
              if (errors.organization) {
                setErrors((prev) => ({ ...prev, organization: undefined }));
              }
            }}
            aria-invalid={errors.organization ? 'true' : undefined}
            aria-describedby={errors.organization ? orgErrorId : undefined}
            className="w-full rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8] transition-colors focus:border-[#22D3EE] focus:outline-none"
          />
          {errors.organization ? (
            <p
              id={orgErrorId}
              role="alert"
              className="mt-1.5 font-mono text-xs text-[#FCA5A5]"
            >
              {errors.organization}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={nameInputId}
            className="mb-1.5 block text-sm font-medium text-[#F1F5F9]"
          >
            Контактное лицо <span className="text-[#F59E0B]">*</span>
          </label>
          <input
            id={nameInputId}
            name="contactName"
            type="text"
            required
            autoComplete="name"
            placeholder="Алексей Соколов"
            value={contactName}
            onChange={(e) => {
              setContactName(e.target.value);
              if (errors.contactName) {
                setErrors((prev) => ({ ...prev, contactName: undefined }));
              }
            }}
            aria-invalid={errors.contactName ? 'true' : undefined}
            aria-describedby={errors.contactName ? nameErrorId : undefined}
            className="w-full rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8] transition-colors focus:border-[#22D3EE] focus:outline-none"
          />
          {errors.contactName ? (
            <p
              id={nameErrorId}
              role="alert"
              className="mt-1.5 font-mono text-xs text-[#FCA5A5]"
            >
              {errors.contactName}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={contactInputId}
            className="mb-1.5 block text-sm font-medium text-[#F1F5F9]"
          >
            Телефон или Email <span className="text-[#F59E0B]">*</span>
          </label>
          <input
            id={contactInputId}
            name="contact"
            type="text"
            required
            placeholder="+7 (999) 000-00-00 / mail@company.ru"
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              if (errors.contact) {
                setErrors((prev) => ({ ...prev, contact: undefined }));
              }
            }}
            aria-invalid={errors.contact ? 'true' : undefined}
            aria-describedby={errors.contact ? contactErrorId : undefined}
            className="w-full rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#F1F5F9] placeholder:font-sans placeholder:text-[#94A3B8] transition-colors focus:border-[#22D3EE] focus:outline-none"
          />
          {errors.contact ? (
            <p
              id={contactErrorId}
              role="alert"
              className="mt-1.5 font-mono text-xs text-[#FCA5A5]"
            >
              {errors.contact}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={buildingSelectId}
            className="mb-1.5 block text-sm font-medium text-[#F1F5F9]"
          >
            Тип объекта
          </label>
          <select
            id={buildingSelectId}
            name="buildingType"
            value={buildingType}
            onChange={(e) => setBuildingType(e.target.value as BuildingType)}
            className="w-full rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5 text-sm text-[#F1F5F9] transition-colors focus:border-[#22D3EE] focus:outline-none"
          >
            {BUILDING_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={areaSelectId}
            className="mb-1.5 block text-sm font-medium text-[#F1F5F9]"
          >
            Площадь объекта
          </label>
          <select
            id={areaSelectId}
            name="areaTier"
            value={areaTier}
            onChange={(e) => setAreaTier(e.target.value as AreaTier)}
            className="w-full rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#F1F5F9] transition-colors focus:border-[#22D3EE] focus:outline-none"
          >
            {AREA_TIERS.map((tier) => (
              <option key={tier.value} value={tier.value}>
                {tier.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="sm:col-span-2">
          <legend className="mb-2 block text-sm font-medium text-[#F1F5F9]">
            Инженерные системы
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visibleSystems.map((sys) => {
              const checked = selectedSystems.includes(sys.slug);
              return (
                <label
                  key={sys.slug}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-[4px] border px-3 py-2.5 text-sm transition-colors ${
                    checked
                      ? 'border-[#22D3EE]/70 bg-[#18202B] text-[#F1F5F9]'
                      : 'border-[#263040] bg-[#0A0D12] text-[#94A3B8] hover:border-[#3A475C] hover:text-[#F1F5F9]'
                  }`}
                >
                  <input
                    type="checkbox"
                    name="systems"
                    value={sys.slug}
                    checked={checked}
                    onChange={() => toggleSystem(sys.slug)}
                    className="h-4 w-4 shrink-0 rounded-[2px] border-[#263040] bg-[#0A0D12] accent-[#22D3EE]"
                  />
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: sys.color }}
                  />
                  <SystemIcon
                    name={sys.iconName}
                    color={sys.color}
                    className="h-4 w-4 shrink-0"
                  />
                  <span className="min-w-0 truncate font-medium">{sys.shortName}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="sm:col-span-2">
          <label
            htmlFor={commentInputId}
            className="mb-1.5 block text-sm font-medium text-[#F1F5F9]"
          >
            Комментарий / состав ТЗ
          </label>
          <textarea
            id={commentInputId}
            name="comment"
            rows={4}
            placeholder="Укажите состав оборудования, желаемый график обходов или особенности режима работы объекта..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full rounded-[4px] border border-[#263040] bg-[#0A0D12] px-3.5 py-2.5 text-sm leading-relaxed text-[#F1F5F9] placeholder:text-[#94A3B8] transition-colors focus:border-[#22D3EE] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-[#263040] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#94A3B8]">
          Поля со знаком <span className="text-[#F59E0B]">*</span> обязательны для регистрации
          заявки.
        </p>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#0A0D12] transition-colors hover:bg-[#67E8F9]"
        >
          <Send aria-hidden="true" className="h-4 w-4" />
          <span>Отправить заявку на аудит</span>
        </button>
      </div>
    </form>
  );
}
