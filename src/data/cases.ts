import { isSystemEnabled, type SystemSlug } from '../config/features';

export type BuildingType = 'business-center' | 'warehouse' | 'industrial' | 'mixed-use';

export interface CaseStudy {
  id: string;
  title: string;
  objectType: BuildingType;
  objectTypeLabel: string;
  areaLabel: string;
  systems: readonly SystemSlug[];
  challenge: string;
  result: string;
  metrics: ReadonlyArray<{ label: string; value: string }>;
}

const ALL_CASES: readonly CaseStudy[] = [
  {
    id: 'case-bc-severny',
    title: 'Бизнес-центр класса А «Северный Квартал»',
    objectType: 'business-center',
    objectTypeLabel: 'Бизнес-центр класса А',
    areaLabel: '34 500 м²',
    systems: ['power', 'mechanics', 'automation', 'skud', 'cctv', 'fire-safety'],
    challenge:
      'Разрозненные подрядчики по ОВиК, электрике и слаботочным системам приводили к затяжным согласованиям при сбоях, перегреву чиллеров в летние пики и отсутствию единой диспетчеризации.',
    result:
      'Перевели объект на единый договор комплексного ТО с закреплением объектовой бригады и интеграцией ГРЩ, ИТП, чиллеров и СКУД в единую панель BMS.',
    metrics: [
      { label: 'Снижение аварийных заявок', value: '-64%' },
      { label: 'Среднее время реакции', value: '12 мин' },
      { label: 'Срок безотказной работы', value: '99.9%' },
    ],
  },
  {
    id: 'case-log-vostok',
    title: 'Логистический комплекс «Восток-Терминал»',
    objectType: 'warehouse',
    objectTypeLabel: 'Склад / Логистика',
    areaLabel: '52 000 м²',
    systems: ['power', 'mechanics', 'skud', 'cctv'],
    challenge:
      'Высокая интенсивность погрузочно-разгрузочных операций вызывала частые сбои пропускного режима, просадки на распределительных щитах зарядных зон и простои воротных тепловых завес.',
    result:
      'Выстроили график ночных ППР без остановки отгрузок, внедрили тепловизионный контроль ГРЩ и резервирование архива видеонаблюдения на 45 суток.',
    metrics: [
      { label: 'Простои из-за инженерии', value: '0 ч/год' },
      { label: 'Глубина архива CCTV', value: '45 сут.' },
      { label: 'Выполнение ППР в срок', value: '100%' },
    ],
  },
  {
    id: 'case-ind-pribor',
    title: 'Производственно-административный корпус «Спектр-Тех»',
    objectType: 'industrial',
    objectTypeLabel: 'Производственный корпус',
    areaLabel: '18 400 м²',
    systems: ['power', 'mechanics', 'automation'],
    challenge:
      'Технологические линии требовали стабильного электроснабжения без просадок и строгого поддержания температуры/влажности в чистых цехах при переменной сезонной нагрузке.',
    result:
      'Провели аудит АВР и балансировку ИТП, перенастроили ПИД-регуляторы ПВУ в BMS и ввели ежеквартальный контроль вибродиагностики насосных и чиллерных групп.',
    metrics: [
      { label: 'Отклонение микроклимата', value: '±0.8 °C' },
      { label: 'Экономия тепловой энергии', value: '14%' },
      { label: 'Готовность АВР', value: '100%' },
    ],
  },
  {
    id: 'case-mfk-gorizont',
    title: 'Многофункциональный комплекс «Горизонт Плаза»',
    objectType: 'mixed-use',
    objectTypeLabel: 'МФК / Торговый центр',
    areaLabel: '41 000 м²',
    systems: ['mechanics', 'automation', 'skud', 'cctv', 'fire-safety'],
    challenge:
      'Высокая проходимость арендаторов и посетителей создавала пиковую нагрузку на приточно-вытяжную вентиляцию, дренажные узлы и систему контроля доступа служебных зон.',
    result:
      'Внедрили регламент сменного дежурства, сезонную очистку теплообменников и ККБ, а также автоматический мониторинг 110+ IP-камер и точек СКУД с оповещением в 24/7 диспетчерскую.',
    metrics: [
      { label: 'Время устранения инцидента', value: '1.8 ч' },
      { label: 'Доступность CCTV / СКУД', value: '99.85%' },
      { label: 'Обслуживаемых узлов', value: '480+' },
    ],
  },
];

export function getVisibleCases(filterSlug?: SystemSlug | null): CaseStudy[] {
  if (filterSlug && !isSystemEnabled(filterSlug)) {
    return [];
  }

  const sanitized = ALL_CASES.map((item) => ({
    ...item,
    systems: item.systems.filter((slug) => isSystemEnabled(slug)),
  }));

  if (!filterSlug) {
    return sanitized;
  }

  return sanitized.filter((item) => item.systems.includes(filterSlug));
}
