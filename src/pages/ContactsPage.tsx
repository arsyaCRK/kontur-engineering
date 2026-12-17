import { ArrowRight, Clock, Info, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AuditRequestForm } from '../components/ui/AuditRequestForm';
import { SectionHeader } from '../components/ui/SectionHeader';
import { isSystemEnabled, type SystemSlug } from '../config/features';
import { SITE_CONFIG } from '../config/site';
import type { AuditPrefillState } from '../data/configurator';

function parseSystemsFromSearchParams(params: URLSearchParams): SystemSlug[] {
  const rawValues: string[] = [];
  const single = params.get('system');
  if (single) {
    rawValues.push(single);
  }
  const multiple = params.get('systems');
  if (multiple) {
    rawValues.push(...multiple.split(','));
  }

  const enabled: SystemSlug[] = [];
  for (const item of rawValues) {
    const trimmed = item.trim();
    if (isSystemEnabled(trimmed) && !enabled.includes(trimmed)) {
      enabled.push(trimmed);
    }
  }
  return enabled;
}

export function ContactsPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const resolvedPrefill = useMemo<AuditPrefillState | undefined>(() => {
    const statePrefill = (location.state as AuditPrefillState | null) ?? null;
    const querySystems = parseSystemsFromSearchParams(searchParams);

    const mergedSystems: SystemSlug[] = [];
    for (const slug of [...(statePrefill?.systems ?? []), ...querySystems]) {
      if (isSystemEnabled(slug) && !mergedSystems.includes(slug)) {
        mergedSystems.push(slug);
      }
    }

    if (!statePrefill && mergedSystems.length === 0) {
      return undefined;
    }

    return {
      buildingType: statePrefill?.buildingType,
      areaTier: statePrefill?.areaTier,
      summaryNote: statePrefill?.summaryNote,
      systems: mergedSystems.length > 0 ? mergedSystems : undefined,
    };
  }, [location.state, searchParams]);

  const phoneHref = `tel:${SITE_CONFIG.phone.replace(/[^\d+]/g, '')}`;

  return (
    <div className="bg-[var(--bg-canvas)] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="Связь и коммерческие предложения"
          title="Контакты и запрос расчёта КП"
          subtitle="Свяжитесь с инженерным отделом или направьте техническое задание и регламенты оборудования для подготовки коммерческого предложения."
        />

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[var(--status-ok)]"
                />
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--status-ok)]">
                  Диспетчеризация по SLA
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
                {SITE_CONFIG.sla24x7Notice}
              </p>
              <Link
                to="/sla-24-7"
                className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent-primary)] transition-colors hover:underline"
              >
                <span>Условия SLA и контакты диспетчерской</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="flex items-start gap-3 p-5">
                <Phone
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Отдел эксплуатации и договоров
                  </p>
                  <a
                    href={phoneHref}
                    className="mt-1 block font-mono text-sm font-medium tabular-nums text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    {SITE_CONFIG.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-5">
                <Mail
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                />
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Электронная почта для ТЗ и КП
                  </p>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="mt-1 block break-all font-mono text-sm text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    {SITE_CONFIG.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-5">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Инженерный офис
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
                    {SITE_CONFIG.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-5">
                <Clock
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Режим работы
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
                    {SITE_CONFIG.workHours}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4 text-xs leading-relaxed text-[var(--text-muted)]">
              <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <p>
                Приведённые контакты и реквизиты являются демонстрационными плейсхолдерами и
                вынесены в конфигурацию портала для быстрой замены на боевые данные.
              </p>
            </div>
          </aside>

          <div className="lg:col-span-7">
            <AuditRequestForm prefill={resolvedPrefill} />
          </div>
        </div>
      </div>
    </div>
  );
}
