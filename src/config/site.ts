export interface SiteConfig {
  brandName: string;
  tagline: string;
  phone: string;
  dispatchPhone24x7: string;
  email: string;
  address: string;
  workHours: string;
  slaMetrics: ReadonlyArray<{ label: string; value: string; unit?: string }>;
}

export const SITE_CONFIG: SiteConfig = {
  brandName: 'КОНТУР ИНЖИНИРИНГ',
  tagline: 'Комплексное техническое обслуживание и диспетчеризация инженерных систем зданий',
  phone: '+7 (495) 012-48-10',
  dispatchPhone24x7: '+7 (495) 012-48-24',
  email: 'audit@kontur-eng.example',
  address: '125167, г. Москва, Ленинградский пр-т, д. 37, корп. 4, инженерный блок Б',
  workHours: 'Офис: Пн–Пт 08:30–18:00 · Аварийная диспетчерская: 24/7',
  slaMetrics: [
    { label: 'Реакция диспетчерской', value: '< 15', unit: 'мин' },
    { label: 'Аварийный выезд бригады', value: '2–4', unit: 'часа' },
    { label: 'Доступность инженерных систем', value: '99.8', unit: '%' },
    { label: 'Выполнение регламента ППР', value: '100', unit: '%' },
  ],
};
