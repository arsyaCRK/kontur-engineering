import { isSystemEnabled, type SystemSlug } from '../config/features';
import type { BuildingType } from './cases';
import { getSystemBySlug, type PprSchedule } from './systems';

export type AreaTier = 'under-1k' | '1k-5k' | '5k-20k' | '20k-50k' | 'over-50k';

export interface ConfiguratorInput {
  buildingType: BuildingType;
  areaTier: AreaTier;
  systems: readonly SystemSlug[];
}

export interface ConfiguratorResult {
  valid: boolean;
  teamSizeLabel: string;
  visitFrequency: string;
  responseSla: string;
  pprChecklist: ReadonlyArray<{
    period: keyof PprSchedule;
    title: string;
    items: readonly string[];
  }>;
  summaryNote: string;
}

export interface AuditPrefillState {
  systems?: SystemSlug[];
  buildingType?: BuildingType;
  areaTier?: AreaTier;
  summaryNote?: string;
}

export type RequestPrefillState = AuditPrefillState;

export const BUILDING_TYPES: ReadonlyArray<{
  value: BuildingType;
  label: string;
  description: string;
}> = [
  {
    value: 'business-center',
    label: 'Бизнес-центр',
    description: 'Офисные здания класса A/B+, повышенные требования к микроклимату, СКУД и СКС',
  },
  {
    value: 'warehouse',
    label: 'Склад / Логистика',
    description: 'Терминалы, распределительные центры, непрерывный режим отгрузок',
  },
  {
    value: 'industrial',
    label: 'Производственный корпус',
    description: 'Цеха и АБК с критичной нагрузкой по электроснабжению и ОВиК',
  },
  {
    value: 'mixed-use',
    label: 'МФК / ТЦ',
    description: 'Высокая проходимость, комбинированные контуры вентиляции и безопасности',
  },
  {
    value: 'data-center',
    label: 'ЦОД',
    description: 'Центры обработки данных и серверные: прецизионное охлаждение, СКС и резервирование питания',
  },
  {
    value: 'other',
    label: 'Другое',
    description: 'Административные, лабораторные, медицинские и нестандартные объекты',
  },
];

export const AREA_TIERS: ReadonlyArray<{ value: AreaTier; label: string }> = [
  { value: 'under-1k', label: 'до 1 000 м²' },
  { value: '1k-5k', label: '1 000 – 5 000 м²' },
  { value: '5k-20k', label: '5 000 – 20 000 м²' },
  { value: '20k-50k', label: '20 000 – 50 000 м²' },
  { value: 'over-50k', label: 'свыше 50 000 м²' },
];

const AREA_BASE_SCORE: Record<AreaTier, number> = {
  'under-1k': 0.6,
  '1k-5k': 1.2,
  '5k-20k': 2.2,
  '20k-50k': 4.0,
  'over-50k': 6.0,
};

const BUILDING_MULTIPLIER: Record<BuildingType, number> = {
  'business-center': 1.15,
  warehouse: 1.0,
  industrial: 1.25,
  'mixed-use': 1.2,
  'data-center': 1.45,
  other: 1.05,
};

const PERIOD_TITLES: ReadonlyArray<{ period: keyof PprSchedule; title: string }> = [
  { period: 'monthly', title: 'Ежемесячный регламент ППР' },
  { period: 'quarterly', title: 'Ежеквартальный регламент ППР' },
  { period: 'seasonal', title: 'Сезонные работы (Весна / Осень)' },
];

export function calculateMaintenancePlan(input: ConfiguratorInput): ConfiguratorResult {
  const uniqueEnabledSystems: SystemSlug[] = [];
  for (const slug of input.systems) {
    if (isSystemEnabled(slug) && !uniqueEnabledSystems.includes(slug)) {
      uniqueEnabledSystems.push(slug);
    }
  }

  if (uniqueEnabledSystems.length === 0) {
    return {
      valid: false,
      teamSizeLabel: '—',
      visitFrequency: '—',
      responseSla: '—',
      pprChecklist: [],
      summaryNote: 'Выберите хотя бы одну инженерную систему для формирования регламента ППР.',
    };
  }

  const systemDefs = uniqueEnabledSystems
    .map((slug) => getSystemBySlug(slug))
    .filter((def): def is NonNullable<typeof def> => Boolean(def));

  const complexityScore =
    (AREA_BASE_SCORE[input.areaTier] + systemDefs.length * 0.75) *
    BUILDING_MULTIPLIER[input.buildingType];

  let teamSizeLabel: string;
  let visitFrequency: string;
  let responseSla: string;

  if (input.buildingType === 'data-center' && complexityScore >= 5.0) {
    teamSizeLabel = 'Выделенная инженерная смена ЦОД · 6–8 специалистов';
    visitFrequency = 'Постоянный контроль прецизионного охлаждения, питания и СКС + регламент ППР';
    responseSla = 'Реакция на инцидент < 10 мин · Усиление профильной бригадой до 2 часов';
  } else if (complexityScore < 3.2) {
    teamSizeLabel = 'Мобильная бригада · 2 инженера';
    visitFrequency = '2 плановых визита в месяц + сезонные ППР';
    responseSla = 'Реакция диспетчера < 15 мин · Выезд до 4 часов';
  } else if (complexityScore < 5.8) {
    teamSizeLabel = 'Закреплённая бригада · 3–4 инженера';
    visitFrequency = 'Еженедельные обходы + полный цикл ППР';
    responseSla = 'Реакция диспетчера < 15 мин · Выезд до 3 часов';
  } else if (complexityScore < 8.8) {
    teamSizeLabel = 'Объектовый пост (5/2) · 4–6 специалистов + мобильный резерв';
    visitFrequency = 'Ежедневное дежурство на объекте + аварийная диспетчеризация по SLA';
    responseSla = 'Реакция на объекте < 15 мин · Усиление до 2 часов';
  } else {
    teamSizeLabel = 'Круглосуточный инженерный пост (по SLA) · 8+ специалистов';
    visitFrequency = 'Постоянное сменное присутствие + выделенный главный инженер';
    responseSla = 'Немедленная реакция на объекте · Резервная бригада до 2 часов';
  }

  const pprChecklist = PERIOD_TITLES.map(({ period, title }) => {
    const items = systemDefs.flatMap((def) =>
      def.ppr[period].slice(0, 2).map((task) => `${def.shortName}: ${task}`)
    );
    return { period, title, items };
  });

  const buildingLabel =
    BUILDING_TYPES.find((b) => b.value === input.buildingType)?.label ?? input.buildingType;
  const areaLabel =
    AREA_TIERS.find((a) => a.value === input.areaTier)?.label ?? input.areaTier;
  const systemNames = systemDefs.map((s) => s.shortName).join(', ');

  const summaryNote = `Объект: ${buildingLabel} (${areaLabel}). Системы: ${systemNames}. Рекомендуемый формат: ${teamSizeLabel}. График: ${visitFrequency}.`;

  return {
    valid: true,
    teamSizeLabel,
    visitFrequency,
    responseSla,
    pprChecklist,
    summaryNote,
  };
}
