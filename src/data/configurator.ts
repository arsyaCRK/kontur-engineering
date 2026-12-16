import { isSystemEnabled, type SystemSlug } from '../config/features';
import type { BuildingType } from './cases';
import { getSystemBySlug, type PprSchedule } from './systems';

export type AreaTier = 'under-5k' | '5k-20k' | '20k-50k' | 'over-50k';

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

export const BUILDING_TYPES: ReadonlyArray<{
  value: BuildingType;
  label: string;
  description: string;
}> = [
  {
    value: 'business-center',
    label: 'Бизнес-центр',
    description: 'Офисные здания класса A/B+, повышенные требования к микроклимату и СКУД',
  },
  {
    value: 'warehouse',
    label: 'Склад / Логистика',
    description: 'Терминалы, распределительные центры, круглосуточный режим отгрузок',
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
];

export const AREA_TIERS: ReadonlyArray<{ value: AreaTier; label: string }> = [
  { value: 'under-5k', label: 'до 5 000 м²' },
  { value: '5k-20k', label: '5 000 – 20 000 м²' },
  { value: '20k-50k', label: '20 000 – 50 000 м²' },
  { value: 'over-50k', label: 'свыше 50 000 м²' },
];

const AREA_BASE_SCORE: Record<AreaTier, number> = {
  'under-5k': 1,
  '5k-20k': 2,
  '20k-50k': 4,
  'over-50k': 6,
};

const BUILDING_MULTIPLIER: Record<BuildingType, number> = {
  'business-center': 1.15,
  warehouse: 1.0,
  industrial: 1.25,
  'mixed-use': 1.2,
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

  if (complexityScore < 3.5) {
    teamSizeLabel = 'Мобильная бригада · 2 инженера';
    visitFrequency = '2 плановых визита в месяц + сезонные ППР';
    responseSla = 'Реакция диспетчера < 15 мин · Выезд до 4 часов';
  } else if (complexityScore < 6.0) {
    teamSizeLabel = 'Закреплённая бригада · 3–4 инженера';
    visitFrequency = 'Еженедельные обходы + полный цикл ППР';
    responseSla = 'Реакция диспетчера < 15 мин · Выезд до 3 часов';
  } else if (complexityScore < 9.0) {
    teamSizeLabel = 'Объектовый пост (5/2) · 4–6 специалистов + мобильный резерв';
    visitFrequency = 'Ежедневное дежурство на объекте + 24/7 диспетчерская';
    responseSla = 'Реакция на объекте < 15 мин · Усиление до 2 часов';
  } else {
    teamSizeLabel = 'Круглосуточный инженерный пост (24/7) · 8+ специалистов';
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
