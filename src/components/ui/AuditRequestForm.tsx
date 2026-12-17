import { CheckCircle2, FileText, Paperclip, RotateCcw, Send, X } from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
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
  attachedFileNames: string[];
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
  const fileInputRef = useRef<HTMLInputElement>(null);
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
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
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

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }
    const nextNames = Array.from(fileList).map((file) => file.name);
    setAttachedFiles((prev) => {
      const merged = [...prev];
      for (const name of nextNames) {
        if (!merged.includes(name)) {
          merged.push(name);
        }
      }
      return merged;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function removeAttachedFile(fileName: string) {
    setAttachedFiles((prev) => prev.filter((item) => item !== fileName));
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
      attachedFileNames: attachedFiles,
      comment: comment.trim(),
    });
  }

  function handleReset() {
    setReceipt(null);
    setOrganization('');
    setContactName('');
    setContact('');
    setAttachedFiles([]);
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
  const filesInputId = `${formId}-tz-files`;
  const commentInputId = `${formId}-comment`;

  if (receipt) {
    const selectedDefs = visibleSystems.filter((sys) =>
      receipt.selectedSlugs.includes(sys.slug)
    );

    return (
      <div
        role="status"
        aria-live="polite"
        className="kontur-panel-fade rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 h-6 w-6 shrink-0 text-[var(--status-ok)]"
            />
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--status-ok)]">
                Обращение зарегистрировано
              </p>
              <h3 className="mt-1 text-xl font-semibold text-[var(--text-primary)]">
                Запрос на расчёт КП принят
              </h3>
            </div>
          </div>
          <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2">
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Номер обращения
            </span>
            <span className="font-mono text-base font-semibold tabular-nums text-[var(--accent-primary)]">
              {receipt.ticketId}
            </span>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Организация
            </dt>
            <dd className="mt-1 font-medium text-[var(--text-primary)]">
              {receipt.organization}
            </dd>
          </div>
          <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Контактное лицо
            </dt>
            <dd className="mt-1 font-medium text-[var(--text-primary)]">
              {receipt.contactName}{' '}
              <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                · {receipt.contact}
              </span>
            </dd>
          </div>
          <div className="rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:col-span-2">
            <dt className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Параметры объекта
            </dt>
            <dd className="mt-1 font-medium text-[var(--text-primary)]">
              {receipt.buildingTypeLabel} ·{' '}
              <span className="font-mono tabular-nums text-[var(--text-muted)]">
                {receipt.areaTierLabel}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
            Выбранные инженерные системы
          </p>
          {selectedDefs.length > 0 ? (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {selectedDefs.map((sys) => (
                <li
                  key={sys.slug}
                  className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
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
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Состав систем будет уточнён по направленному ТЗ и регламентам оборудования.
            </p>
          )}
        </div>

        {receipt.attachedFileNames.length > 0 ? (
          <div className="mt-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Прикреплённые файлы ТЗ и регламентов
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {receipt.attachedFileNames.map((fileName) => (
                <li
                  key={fileName}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
                >
                  <FileText
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                  />
                  <span>{fileName}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className="mt-5 text-xs leading-relaxed text-[var(--text-muted)]">
          Демонстрационный режим: данные формы обработаны локально в браузере без передачи на
          внешний сервер.
        </p>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>Направить ещё один запрос КП</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7"
    >
      <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-primary)]">
          Направить ТЗ и регламенты на расчёт КП
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
          Расчёт КП выполняется по предоставленному техническому заданию и регламентам
          оборудования. Выезд на объект проводится только после согласования ТЗ/КП или в
          рамках торгов.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor={orgInputId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Организация <span className="text-[var(--status-warn)]">*</span>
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
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {errors.organization ? (
            <p
              id={orgErrorId}
              role="alert"
              className="mt-1.5 font-mono text-xs text-[var(--status-danger)]"
            >
              {errors.organization}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={nameInputId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Контактное лицо <span className="text-[var(--status-warn)]">*</span>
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
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {errors.contactName ? (
            <p
              id={nameErrorId}
              role="alert"
              className="mt-1.5 font-mono text-xs text-[var(--status-danger)]"
            >
              {errors.contactName}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={contactInputId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Телефон или Email <span className="text-[var(--status-warn)]">*</span>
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
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {errors.contact ? (
            <p
              id={contactErrorId}
              role="alert"
              className="mt-1.5 font-mono text-xs text-[var(--status-danger)]"
            >
              {errors.contact}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={buildingSelectId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Тип объекта
          </label>
          <select
            id={buildingSelectId}
            name="buildingType"
            value={buildingType}
            onChange={(e) => setBuildingType(e.target.value as BuildingType)}
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] transition-colors focus:border-[var(--accent-primary)] focus:outline-none"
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
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Площадь объекта
          </label>
          <select
            id={areaSelectId}
            name="areaTier"
            value={areaTier}
            onChange={(e) => setAreaTier(e.target.value as AreaTier)}
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[var(--text-primary)] transition-colors focus:border-[var(--accent-primary)] focus:outline-none"
          >
            {AREA_TIERS.map((tier) => (
              <option key={tier.value} value={tier.value}>
                {tier.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="sm:col-span-2">
          <legend className="mb-2 block text-sm font-medium text-[var(--text-primary)]">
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
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    name="systems"
                    value={sys.slug}
                    checked={checked}
                    onChange={() => toggleSystem(sys.slug)}
                    className="h-4 w-4 shrink-0 rounded-[2px] border-[var(--border-subtle)] bg-[var(--bg-canvas)] accent-[var(--accent-primary)]"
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
            htmlFor={filesInputId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Прикрепить ТЗ и регламенты (PDF, DOCX, XLSX, ZIP)
          </label>
          <div className="rounded-[4px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5 transition-colors hover:border-[var(--accent-primary)]">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Paperclip
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                />
                <span>Выберите один или несколько файлов спецификации и регламентов</span>
              </div>
              <input
                ref={fileInputRef}
                id={filesInputId}
                name="attachments"
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
                onChange={handleFileChange}
                className="block w-full text-xs text-[var(--text-muted)] file:mr-3 file:cursor-pointer file:rounded-[4px] file:border file:border-[var(--border-subtle)] file:bg-[var(--bg-elevated)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--text-primary)] hover:file:border-[var(--accent-primary)] sm:w-auto"
              />
            </div>

            {attachedFiles.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
                {attachedFiles.map((fileName) => (
                  <li
                    key={fileName}
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
                  >
                    <FileText
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                    />
                    <span className="max-w-[220px] truncate">{fileName}</span>
                    <button
                      type="button"
                      onClick={() => removeAttachedFile(fileName)}
                      aria-label={`Удалить файл ${fileName}`}
                      className="ml-0.5 rounded-[2px] p-0.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <X aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={commentInputId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]"
          >
            Ссылка на ТЗ, регламенты и комментарий
          </label>
          <textarea
            id={commentInputId}
            name="comment"
            rows={4}
            placeholder="Укажите ссылку на облако с ТЗ/регламентами, перечень оборудования или требования к графику ТО и SLA..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--text-muted)]">
          Поля со знаком <span className="text-[var(--status-warn)]">*</span> обязательны для
          регистрации обращения.
        </p>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-fg)] transition-colors hover:bg-[var(--accent-primary-hover)]"
        >
          <Send aria-hidden="true" className="h-4 w-4" />
          <span>Отправить ТЗ на расчёт КП</span>
        </button>
      </div>
    </form>
  );
}
