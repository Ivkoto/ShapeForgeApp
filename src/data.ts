import type {
  AdviceItem,
  AppState,
  InfoCardItem,
  MealSlot,
  Supplement,
  Weekday,
  WorkoutSection,
} from "./types";

export const storageKey = "shapeforge-state-v2";

export const weekdays: Weekday[] = ["ДЕН 1", "ДЕН 2", "ДЕН 3", "ДЕН 4", "ДЕН 5", "ДЕН 6", "ДЕН 7"];

export const mealSlots: MealSlot[] = ["ЗАКУСКА", "СНАК 1", "ОБЯД", "СНАК 2", "ВЕЧЕРЯ"];

export const workoutSectionTitles: WorkoutSection["title"][] = ["Загрявка", "Същинска част", "Финал", "Охлаждане"];

export function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`;
}

export const defaultState: AppState = {
  startDate: "",
  regimePauses: [],
  supplements: [] as Supplement[],
  advice: [] as AdviceItem[],
  diningOutItems: [] as InfoCardItem[],
  generalInfoItems: [] as InfoCardItem[],
  macros: [],
  macrosCards: [] as InfoCardItem[],
  dailyTargets: {
    calories: "",
    deviation: "",
    carbsPercent: "",
    carbsCalories: "",
    carbsGrams: "",
    proteinPercent: "",
    proteinCalories: "",
    proteinGrams: "",
    fatPercent: "",
    fatCalories: "",
    fatGrams: "",
    water: "",
  },
  mealPlanMonths: [],
  shoppingLists: [],
  shoppingCategories: [],
  recipes: [],
  // Training data is DB-driven (normalized Supabase tables) — no hardcoded fallback.
  trainingGoal: {
    info: "",
    bullets: [],
  },
  trainingSpecifics: "",
  forbiddenExercises: [],
  trainingImportantAdditions: [],
  trainingAdditions: [],
  exerciseUnderstanding: [
    {
      id: "understanding-aerobic",
      title: "Аеробни тренировки",
      description: "Изискват продължителност и дават отличен ефект върху сърдечно-съдовата система.",
      sources: "Пример: тичане",
    },
    {
      id: "understanding-anaerobic",
      title: "Анаеробни тренировки",
      description: "Подобряват експлозивната сила, мускулната маса и подпомагат изгарянето на мазнини.",
      sources: "Пример: вдигане на тежести",
    },
    {
      id: "understanding-stretching",
      title: "Стречинг",
      description: "Подпомага възстановяването, стойката, баланса и координацията.",
      sources: "Динамичен и статичен стречинг",
    },
  ],
  weeklyTraining: weekdays.map((day) => ({ day, focus: "" })),
  workouts: [],
  warmupExercises: [],
  absExercises: [],
  stretchingExercises: [],
  contacts: {
    trainerName: "",
    phone: "",
    email: "",
    facebookUrl: "",
    instagramUrl: "",
    websiteUrl: "",
    notes: "",
  },
  bodyMeasurements: [],
};
