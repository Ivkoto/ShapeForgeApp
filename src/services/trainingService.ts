import { supabase } from "../clients/supabase";
import { weekdays } from "../data";
import type { Exercise, TrainingGoal, Weekday, WeeklyTrainingItem, WorkoutDay, WorkoutSection } from "../types";

function throwSupabaseError(context: string, error: { message: string; code?: string; details?: string | null; hint?: string | null }): never {
  console.error(context, error);
  const details = [error.code, error.details, error.hint].filter(Boolean).join(" | ");
  throw new Error(details ? `${context}: ${error.message} (${details})` : `${context}: ${error.message}`);
}

// ── Types for DB rows ────────────────────────────────────────────────────────

export type TrainingNoteSectionKey = "goal_bullet" | "forbidden" | "important_addition" | "additional_tip";

export type ExerciseGroupKey = "warmup" | "abs" | "stretching";

interface DbTrainingInfo {
  user_id: string;
  goal_info: string | null;
  specifics: string | null;
}

interface DbTrainingNote {
  id: string;
  section_key: TrainingNoteSectionKey;
  body: string;
  sort_order: number;
}

interface DbWeeklyTraining {
  id: string;
  day_number: number;
  focus: string | null;
}

interface DbWorkoutDay {
  id: string;
  day_number: number;
  variant: number;
  heading: string;
  rest_note: string | null;
}

type DbSectionTitle = "warmup" | "main" | "final" | "cooldown";

interface DbWorkoutSection {
  id: string;
  workout_day_id: string;
  title: DbSectionTitle;
  sort_order: number;
}

interface DbTrainingExercise {
  id: string;
  group_key: "workout" | ExerciseGroupKey;
  section_id: string | null;
  name: string;
  sets_reps: string | null;
  picture_url: string | null;
  video_url: string | null;
  notes: string | null;
  sort_order: number;
}

// ── Conversion helpers ───────────────────────────────────────────────────────

const sectionTitleToLocal: Record<DbSectionTitle, WorkoutSection["title"]> = {
  warmup: "Загрявка",
  main: "Същинска част",
  final: "Финал",
  cooldown: "Охлаждане",
};

function dayNumberToWeekday(dayNumber: number): Weekday {
  return weekdays[dayNumber - 1] ?? weekdays[0];
}

export function weekdayToDayNumber(day: Weekday): number {
  return weekdays.indexOf(day) + 1;
}

function dbExerciseToLocal(row: DbTrainingExercise): Exercise {
  return {
    id: row.id,
    name: row.name,
    setsReps: row.sets_reps ?? "",
    pictureUrl: row.picture_url ?? "",
    videoUrl: row.video_url ?? "",
    notes: row.notes ?? "",
  };
}

// ── Fetch: all training data ─────────────────────────────────────────────────

export interface TrainingData {
  trainingGoal: TrainingGoal | null;
  trainingSpecifics: string | null;
  forbiddenExercises: string[];
  trainingImportantAdditions: string[];
  trainingAdditions: string[];
  weeklyTraining: WeeklyTrainingItem[] | null;
  workouts: WorkoutDay[];
  warmupExercises: Exercise[];
  absExercises: Exercise[];
  stretchingExercises: Exercise[];
}

export async function fetchTrainingData(userId: string): Promise<TrainingData | null> {
  if (!supabase) {
    return null;
  }

  const [infoRes, notesRes, weeklyRes, daysRes, sectionsRes, exercisesRes] = await Promise.all([
    supabase
      .from("training_info")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle<DbTrainingInfo>(),
    supabase
      .from("training_notes")
      .select("id, section_key, body, sort_order")
      .eq("user_id", userId)
      .order("sort_order", { ascending: true })
      .returns<DbTrainingNote[]>(),
    supabase
      .from("weekly_training")
      .select("id, day_number, focus")
      .eq("user_id", userId)
      .order("day_number", { ascending: true })
      .returns<DbWeeklyTraining[]>(),
    supabase
      .from("workout_days")
      .select("id, day_number, variant, heading, rest_note")
      .eq("user_id", userId)
      .order("day_number", { ascending: true })
      .order("variant", { ascending: true })
      .returns<DbWorkoutDay[]>(),
    supabase
      .from("workout_sections")
      .select("id, workout_day_id, title, sort_order")
      .eq("user_id", userId)
      .order("sort_order", { ascending: true })
      .returns<DbWorkoutSection[]>(),
    supabase
      .from("training_exercises")
      .select("id, group_key, section_id, name, sets_reps, picture_url, video_url, notes, sort_order")
      .eq("user_id", userId)
      .order("sort_order", { ascending: true })
      .returns<DbTrainingExercise[]>(),
  ]);

  if (infoRes.error) {
    throwSupabaseError("Could not load training info", infoRes.error);
  }
  if (notesRes.error) {
    throwSupabaseError("Could not load training notes", notesRes.error);
  }
  if (weeklyRes.error) {
    throwSupabaseError("Could not load weekly training", weeklyRes.error);
  }
  if (daysRes.error) {
    throwSupabaseError("Could not load workout days", daysRes.error);
  }
  if (sectionsRes.error) {
    throwSupabaseError("Could not load workout sections", sectionsRes.error);
  }
  if (exercisesRes.error) {
    throwSupabaseError("Could not load training exercises", exercisesRes.error);
  }

  const notes = notesRes.data ?? [];
  const bodiesFor = (key: TrainingNoteSectionKey) =>
    notes.filter((note) => note.section_key === key).map((note) => note.body);

  const exercises = exercisesRes.data ?? [];
  const exercisesForSection = (sectionId: string) =>
    exercises.filter((e) => e.group_key === "workout" && e.section_id === sectionId).map(dbExerciseToLocal);
  const exercisesForGroup = (group: ExerciseGroupKey) =>
    exercises.filter((e) => e.group_key === group).map(dbExerciseToLocal);

  const sections = sectionsRes.data ?? [];
  const workouts: WorkoutDay[] = (daysRes.data ?? []).map((day) => ({
    id: day.id,
    day: dayNumberToWeekday(day.day_number),
    heading: day.heading,
    restNote: day.rest_note ?? "",
    sections: sections
      .filter((section) => section.workout_day_id === day.id)
      .map((section) => ({
        id: section.id,
        title: sectionTitleToLocal[section.title],
        exercises: exercisesForSection(section.id),
      })),
  }));

  const info = infoRes.data;

  return {
    trainingGoal: info
      ? { info: info.goal_info ?? "", bullets: bodiesFor("goal_bullet") }
      : null,
    trainingSpecifics: info ? info.specifics ?? "" : null,
    forbiddenExercises: bodiesFor("forbidden"),
    trainingImportantAdditions: bodiesFor("important_addition"),
    trainingAdditions: bodiesFor("additional_tip"),
    weeklyTraining: (weeklyRes.data ?? []).length
      ? (weeklyRes.data ?? []).map((row) => ({
          day: dayNumberToWeekday(row.day_number),
          focus: row.focus ?? "",
        }))
      : null,
    workouts,
    warmupExercises: exercisesForGroup("warmup"),
    absExercises: exercisesForGroup("abs"),
    stretchingExercises: exercisesForGroup("stretching"),
  };
}

// ── Save: training info (goal text + specifics) ──────────────────────────────

export async function saveTrainingInfo(
  userId: string,
  patch: { goalInfo?: string; specifics?: string },
): Promise<void> {
  if (!supabase) return;

  const row: Record<string, string | null> = { user_id: userId };
  if (patch.goalInfo !== undefined) {
    row.goal_info = patch.goalInfo || null;
  }
  if (patch.specifics !== undefined) {
    row.specifics = patch.specifics || null;
  }

  await supabase.from("training_info").upsert(row, { onConflict: "user_id" });
}

// ── Save: note lists (replace all rows of a section) ─────────────────────────

export async function replaceTrainingNotes(
  userId: string,
  sectionKey: TrainingNoteSectionKey,
  bodies: string[],
): Promise<void> {
  if (!supabase) return;

  bodies = bodies.map((body) => body.trim()).filter(Boolean);

  const { error: deleteError } = await supabase
    .from("training_notes")
    .delete()
    .eq("user_id", userId)
    .eq("section_key", sectionKey);

  if (deleteError) {
    throwSupabaseError("Could not update training notes", deleteError);
  }

  if (!bodies.length) return;

  const { error: insertError } = await supabase.from("training_notes").insert(
    bodies.map((body, index) => ({
      user_id: userId,
      section_key: sectionKey,
      body,
      sort_order: index + 1,
    })),
  );

  if (insertError) {
    throwSupabaseError("Could not update training notes", insertError);
  }
}

// ── Save: weekly focus ───────────────────────────────────────────────────────

export async function saveWeeklyFocus(
  userId: string,
  day: Weekday,
  focus: string,
): Promise<void> {
  if (!supabase) return;

  await supabase.from("weekly_training").upsert(
    {
      user_id: userId,
      day_number: weekdayToDayNumber(day),
      focus: focus || null,
    },
    { onConflict: "user_id,day_number" },
  );
}

// ── Save: exercises ──────────────────────────────────────────────────────────

export async function saveWorkoutExercise(
  userId: string,
  sectionId: string,
  exercise: Exercise,
  sortOrder: number,
): Promise<void> {
  if (!supabase) return;

  await supabase.from("training_exercises").upsert({
    id: exercise.id,
    user_id: userId,
    group_key: "workout",
    section_id: sectionId,
    name: exercise.name,
    sets_reps: exercise.setsReps || null,
    picture_url: exercise.pictureUrl || null,
    video_url: exercise.videoUrl || null,
    notes: exercise.notes || null,
    sort_order: sortOrder,
  });
}

export async function saveGroupExercise(
  userId: string,
  group: ExerciseGroupKey,
  exercise: Exercise,
  sortOrder: number,
): Promise<void> {
  if (!supabase) return;

  await supabase.from("training_exercises").upsert({
    id: exercise.id,
    user_id: userId,
    group_key: group,
    section_id: null,
    name: exercise.name,
    sets_reps: exercise.setsReps || null,
    picture_url: exercise.pictureUrl || null,
    video_url: exercise.videoUrl || null,
    notes: exercise.notes || null,
    sort_order: sortOrder,
  });
}

export async function deleteTrainingExerciseFromDb(exerciseId: string): Promise<void> {
  if (!supabase) return;

  await supabase.from("training_exercises").delete().eq("id", exerciseId);
}
