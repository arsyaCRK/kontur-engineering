export interface SiteConfig {
  brandName: string;
  tagline: string;
  phone: string;
  dispatchPhone24x7: string;
  dispatchEmail24x7: string;
  sla24x7Notice: string;
  email: string;
  address: string;
  workHours: string;
  slaMetrics: ReadonlyArray<{ label: string; value: string; unit?: string }>;
}

export const SITE_CONFIG: SiteConfig = {
  brandName: 'КОНТУР ИНЖИНИРИНГ',
  tagline: 'Техническое обслуживание инженерных систем коммерческих и промышленных зданий',
  phone: '+7 (495) 012-48-10',
  dispatchPhone24x7: '+7 (495) 012-48-24',
  dispatchEmail24x7: 'sla-dispatch@kontur-eng.example',
  sla24x7Notice: 'Круглосуточный приём аварийных заявок и мониторинг объектов по договору на ТО с SLA.',
  email: 'info@kontur-eng.example',
  address: '125167, г. Москва, Ленинградский пр-т, д. 37, корп. 4, инженерный блок Б',
  workHours: 'Офис: Пн–Пт 08:30–18:00 (приём ТЗ и запросов на расчёт КП)',
  slaMetrics: [
    { label: 'Время реакции по SLA', value: '< 15', unit: 'мин' },
    { label: 'Охват инженерных систем', value: '6', unit: 'контуров' },
    { label: 'Регламент ППР', value: '100', unit: '%' },
    { label: 'Срок расчёта КП по ТЗ', value: '1–2', unit: 'раб. дня' },
  ],
};
