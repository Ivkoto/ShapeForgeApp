import { Activity, CalendarDays, Dumbbell, ExternalLink, Flame, Info, Lightbulb, ListChecks, Plus, Target } from "lucide-react";
import { useState } from "react";
import { CollapsiblePanel } from "../components/CollapsiblePanel";
import { ExerciseEditor } from "../components/ExerciseEditor";
import { PageStack } from "../components/PageStack";
import { weekdays, workoutSectionTitles } from "../data";
import type { AppState, Exercise, RegimePause, Weekday } from "../types";
import { computeCurrentDay } from "../utils/regimeProgress";
import styles from "./TrainingPage.module.css";

interface TrainingPageProps {
  trainingGoal: AppState["trainingGoal"];
  trainingSpecifics: string;
  forbiddenExercises: string[];
  trainingImportantAdditions: string[];
  trainingAdditions: string[];
  weeklyTraining: AppState["weeklyTraining"];
  workouts: AppState["workouts"];
  warmupExercises: Exercise[];
  absExercises: Exercise[];
  stretchingExercises: Exercise[];
  startDate: string;
  regimePauses: RegimePause[];
  isEditing: boolean;
  updateTrainingGoalInfo: (info: string) => void;
  updateTrainingSpecifics: (info: string) => void;
  updateForbiddenExercises: (items: string[]) => void;
  updateTrainingImportantAdditions: (items: string[]) => void;
  updateTrainingAdditions: (items: string[]) => void;
  updateWeeklyFocus: (day: Weekday, focus: string) => void;
  updateWorkoutExercise: (activeDay: Weekday, sectionId: string, exerciseId: string, patch: Partial<Exercise>) => void;
  addWorkoutExercise: (activeDay: Weekday, sectionId: string) => void;
  removeWorkoutExercise: (activeDay: Weekday, sectionId: string, exerciseId: string) => void;
  updateWarmupExercise: (id: string, patch: Partial<Exercise>) => void;
  addWarmupExercise: () => void;
  removeWarmupExercise: (id: string) => void;
  updateAbsExercise: (id: string, patch: Partial<Exercise>) => void;
  addAbsExercise: () => void;
  removeAbsExercise: (id: string) => void;
  updateStretchingExercise: (id: string, patch: Partial<Exercise>) => void;
  addStretchingExercise: () => void;
  removeStretchingExercise: (id: string) => void;
}

function ExerciseCard({ exercise }: { exercise: Exercise }) {
  const videoLinks = exercise.videoUrl.split(/\s+/).filter(Boolean);

  return (
    <article className="info-block">
      {exercise.pictureUrl ? (
        <img className={styles.exercisePhoto} src={exercise.pictureUrl} alt={exercise.name} loading="lazy" />
      ) : null}
      <h3>{exercise.name}</h3>
      {exercise.setsReps ? <p>{exercise.setsReps}</p> : null}
      {exercise.notes ? <small>{exercise.notes}</small> : null}
      {videoLinks.length ? (
        <div className={styles.videoLinks}>
          {videoLinks.map((url, index) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              <ExternalLink size={14} />
              {videoLinks.length > 1 ? `Видео ${index + 1}` : "Видео"}
            </a>
          ))}
        </div>
      ) : null}
    </article>
  );
}

interface ExerciseGroupPanelProps {
  icon: React.ReactNode;
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  exercises: Exercise[];
  isEditing: boolean;
  onUpdate: (id: string, patch: Partial<Exercise>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

function ExerciseGroupPanel({ icon, title, isOpen, onToggle, exercises, isEditing, onUpdate, onAdd, onRemove }: ExerciseGroupPanelProps) {
  return (
    <CollapsiblePanel icon={icon} title={title} isOpen={isOpen} onToggle={onToggle}>
      <div className="item-list">
        {exercises.map((exercise) =>
          isEditing ? (
            <ExerciseEditor
              key={exercise.id}
              exercise={exercise}
              onChange={(patch) => onUpdate(exercise.id, patch)}
              onRemove={() => onRemove(exercise.id)}
            />
          ) : (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          )
        )}
      </div>
      {isEditing && (
        <button type="button" className="secondary-button" onClick={onAdd}>
          <Plus size={16} />
          Добави
        </button>
      )}
    </CollapsiblePanel>
  );
}

export function TrainingPage({
  trainingGoal,
  trainingSpecifics,
  forbiddenExercises,
  trainingImportantAdditions,
  trainingAdditions,
  weeklyTraining,
  workouts,
  warmupExercises,
  absExercises,
  stretchingExercises,
  startDate,
  regimePauses,
  isEditing,
  updateTrainingGoalInfo,
  updateTrainingSpecifics,
  updateForbiddenExercises,
  updateTrainingImportantAdditions,
  updateTrainingAdditions,
  updateWeeklyFocus,
  updateWorkoutExercise,
  addWorkoutExercise,
  removeWorkoutExercise,
  updateWarmupExercise,
  addWarmupExercise,
  removeWarmupExercise,
  updateAbsExercise,
  addAbsExercise,
  removeAbsExercise,
  updateStretchingExercise,
  addStretchingExercise,
  removeStretchingExercise,
}: TrainingPageProps) {
  const [activeDay, setActiveDay] = useState<Weekday>(() => computeCurrentDay(startDate, regimePauses));
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const activeWorkouts = workouts.filter((w) => w.day === activeDay);

  function toggle(id: string) {
    setOpenSections((s) => ({ ...s, [id]: !s[id] }));
  }

  return (
    <PageStack>
      <div className="content-grid">
        <CollapsiblePanel
          icon={<span style={{ color: "#f59e0b" }}><Target size={18} /></span>}
          title="Цел"
          isOpen={!!openSections.goal}
          onToggle={() => toggle("goal")}
        >
          {isEditing ? (
            <textarea
              className="large-textarea"
              value={trainingGoal.info}
              onChange={(e) => updateTrainingGoalInfo(e.target.value)}
              aria-label="Цел на тренировъчния план"
            />
          ) : (
            <p className={styles.staticText}>{trainingGoal.info}</p>
          )}
          <ul className="compact-list">
            {trainingGoal.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        </CollapsiblePanel>

        <CollapsiblePanel
          icon={<span style={{ color: "#3b82f6" }}><ListChecks size={18} /></span>}
          title="Специфики в тренировките"
          isOpen={!!openSections.specifics}
          onToggle={() => toggle("specifics")}
        >
          {isEditing ? (
            <>
              <label className="full-field">
                Специфики
                <textarea
                  className="large-textarea"
                  value={trainingSpecifics}
                  onChange={(e) => updateTrainingSpecifics(e.target.value)}
                />
              </label>
              <label className="full-field">
                Забранени упражнения (по едно на ред)
                <textarea
                  className="large-textarea"
                  value={forbiddenExercises.join("\n")}
                  onChange={(e) => updateForbiddenExercises(e.target.value.split("\n"))}
                />
              </label>
            </>
          ) : (
            <>
              <p className={styles.staticText}>{trainingSpecifics}</p>
              {forbiddenExercises.length ? (
                <div className="info-block">
                  <h3>Забранени упражнения</h3>
                  <ul className="compact-list">
                    {forbiddenExercises.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </CollapsiblePanel>
      </div>

      <div className="content-grid">
        <CollapsiblePanel
          icon={<span style={{ color: "#ef4444" }}><Info size={18} /></span>}
          title="Важни допълнения"
          isOpen={!!openSections.importantAdditions}
          onToggle={() => toggle("importantAdditions")}
        >
          {isEditing ? (
            <textarea
              className="large-textarea"
              value={trainingImportantAdditions.join("\n")}
              onChange={(e) => updateTrainingImportantAdditions(e.target.value.split("\n"))}
              aria-label="Важни допълнения (по едно на ред)"
            />
          ) : (
            <ul className="compact-list">
              {trainingImportantAdditions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </CollapsiblePanel>

        <CollapsiblePanel
          icon={<span style={{ color: "#f59e0b" }}><Lightbulb size={18} /></span>}
          title="Допълнителни съвети"
          isOpen={!!openSections.additionalTips}
          onToggle={() => toggle("additionalTips")}
        >
          {isEditing ? (
            <textarea
              className="large-textarea"
              value={trainingAdditions.join("\n")}
              onChange={(e) => updateTrainingAdditions(e.target.value.split("\n"))}
              aria-label="Допълнителни съвети (по едно на ред)"
            />
          ) : (
            <ul className="compact-list">
              {trainingAdditions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </CollapsiblePanel>
      </div>

      <CollapsiblePanel
        icon={<span style={{ color: "#10b981" }}><CalendarDays size={18} /></span>}
        title="Седмична програма"
        isOpen={!!openSections.weekly}
        onToggle={() => toggle("weekly")}
      >
        <div className={styles.weekProgram}>
          {weeklyTraining.map((item) => (
            <label key={item.day}>
              <span>{item.day}</span>
              {isEditing ? (
                <input
                  value={item.focus}
                  onChange={(e) => updateWeeklyFocus(item.day, e.target.value)}
                />
              ) : (
                <strong>{item.focus || "—"}</strong>
              )}
            </label>
          ))}
        </div>
      </CollapsiblePanel>

      <section className={styles.dayTabs} aria-label="Избор на тренировъчен ден">
        {weekdays.map((day) => (
          <button
            key={day}
            type="button"
            className={day === activeDay ? styles.active : ""}
            onClick={() => setActiveDay(day)}
          >
            {day.replace(" ", " ")}
          </button>
        ))}
      </section>

      {activeWorkouts.map((workout) => (
        <CollapsiblePanel
          key={workout.id}
          icon={<span style={{ color: "#dc2626" }}><Dumbbell size={18} /></span>}
          title={workout.heading}
          isOpen={!!openSections[`workout-${workout.id}`]}
          onToggle={() => toggle(`workout-${workout.id}`)}
        >
          {workout.restNote ? (
            <p className={styles.staticText}>{workout.restNote}</p>
          ) : (
            <div className={styles.workoutSections}>
              {workout.sections
                .slice()
                .sort(
                  (a, b) =>
                    workoutSectionTitles.indexOf(a.title) -
                    workoutSectionTitles.indexOf(b.title)
                )
                .map((section) => (
                  <article className={styles.workoutSection} key={section.id}>
                    <div className={styles.workoutSectionTitle}>
                      <h3>{section.title}</h3>
                      {isEditing && (
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => addWorkoutExercise(activeDay, section.id)}
                        >
                          <Plus size={16} />
                          Добави
                        </button>
                      )}
                    </div>
                    <div className={styles.exerciseList}>
                      {section.exercises.map((exercise) =>
                        isEditing ? (
                          <ExerciseEditor
                            key={exercise.id}
                            exercise={exercise}
                            onChange={(patch) =>
                              updateWorkoutExercise(activeDay, section.id, exercise.id, patch)
                            }
                            onRemove={() =>
                              removeWorkoutExercise(activeDay, section.id, exercise.id)
                            }
                          />
                        ) : (
                          <ExerciseCard key={exercise.id} exercise={exercise} />
                        )
                      )}
                    </div>
                  </article>
                ))}
            </div>
          )}
        </CollapsiblePanel>
      ))}

      <div className="content-grid">
        <ExerciseGroupPanel
          icon={<span style={{ color: "#f97316" }}><Flame size={18} /></span>}
          title="Загрявка"
          isOpen={!!openSections.warmup}
          onToggle={() => toggle("warmup")}
          exercises={warmupExercises}
          isEditing={isEditing}
          onUpdate={updateWarmupExercise}
          onAdd={addWarmupExercise}
          onRemove={removeWarmupExercise}
        />

        <ExerciseGroupPanel
          icon={<span style={{ color: "#8b5cf6" }}><Dumbbell size={18} /></span>}
          title="Коремни упражнения"
          isOpen={!!openSections.abs}
          onToggle={() => toggle("abs")}
          exercises={absExercises}
          isEditing={isEditing}
          onUpdate={updateAbsExercise}
          onAdd={addAbsExercise}
          onRemove={removeAbsExercise}
        />

        <ExerciseGroupPanel
          icon={<span style={{ color: "#06b6d4" }}><Activity size={18} /></span>}
          title="Стречинг"
          isOpen={!!openSections.stretching}
          onToggle={() => toggle("stretching")}
          exercises={stretchingExercises}
          isEditing={isEditing}
          onUpdate={updateStretchingExercise}
          onAdd={addStretchingExercise}
          onRemove={removeStretchingExercise}
        />
      </div>
    </PageStack>
  );
}
