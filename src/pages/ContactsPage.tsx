import { Clock, Info, Mail, MapPin, Phone } from 'lucide-react';
import { useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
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

    if (
      !statePrefill &&
      mergedSystems.length === 0
    ) {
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
  const dispatchHref = `tel:${SITE_CONFIG.dispatchPhone24x7.replace(/[^\d+]/g, '')}`;

  return (
    <div className="bg-[#0A0D12] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          eyebrow="Связь и технический аудит"
          title="Контакты и заявка на аудит"
          subtitle="Свяжитесь с инженерным отделом или направьте параметры объекта для подготовки предварительного регламента ППР."
        />

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-[6px] border border-[#263040] bg-[#11161E] p-5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full bg-[#10B981]"
                />
                <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#10B981]">
                  Аварийная диспетчерская 24/7
                </span>
              </div>
              <a
                href={dispatchHref}
                className="mt-2.5 block font-mono text-xl font-semibold tabular-nums text-[#F1F5F9] transition-colors hover:text-[#22D3EE]"
              >
                {SITE_CONFIG.dispatchPhone24x7}
              </a>
              <p className="mt-1.5 text-xs text-[#94A3B8]">
                Круглосуточный приём аварийных заявок и мониторинг объектов на договоре ТО.
              </p>
            </div>

            <div className="divide-y divide-[#263040] rounded-[6px] border border-[#263040] bg-[#11161E]">
              <div className="flex items-start gap-3 p-5">
                <Phone aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    Отдел эксплуатации и договоров
                  </p>
                  <a
                    href={phoneHref}
                    className="mt-1 block font-mono text-sm font-medium tabular-nums text-[#F1F5F9] transition-colors hover:text-[#22D3EE]"
                  >
                    {SITE_CONFIG.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-5">
                <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    Электронная почта для ТЗ
                  </p>
                  <a
                    href={`mailto:${SITE_CONFIG.email}`}
                    className="mt-1 block break-all font-mono text-sm text-[#F1F5F9] transition-colors hover:text-[#22D3EE]"
                  >
                    {SITE_CONFIG.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-5">
                <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    Инженерный офис
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#F1F5F9]">
                    {SITE_CONFIG.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-5">
                <Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#94A3B8]">
                    Режим работы
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#CBD5E1]">
                    {SITE_CONFIG.workHours}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-[4px] border border-[#263040] bg-[#11161E]/60 p-4 text-xs leading-relaxed text-[#94A3B8]">
              <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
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
