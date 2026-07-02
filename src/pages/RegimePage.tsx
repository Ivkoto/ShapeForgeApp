import { useEffect, useRef, useState } from "react";
import { PageStack } from "../components/PageStack";
import { mealSlots, weekdays } from "../data";
import type { MealPlanMonth, MealSlot, RegimePause, Weekday } from "../types";
import { computeCurrentDay } from "../utils/regimeProgress";
import styles from "./RegimePage.module.css";

interface RegimePageProps {
  mealPlanMonths: MealPlanMonth[];
  activeMonthId: string;
  onMonthChange: (monthId: string) => void;
  updateMeal: (monthId: string, day: Weekday, meal: MealSlot, value: string) => void;
  isEditing: boolean;
  startDate: string;
  regimePauses: RegimePause[];
}

export function RegimePage({
  mealPlanMonths,
  activeMonthId,
  updateMeal,
  isEditing,
  startDate,
  regimePauses,
}: RegimePageProps) {
  const [activeDay, setActiveDay] = useState<Weekday>(() => computeCurrentDay(startDate, regimePauses));
  const hasManuallySelectedDay = useRef(false);

  // Auto-update activeDay when startDate/pauses load or change (but not after manual click)
  useEffect(() => {
    if (hasManuallySelectedDay.current) return;
    setActiveDay(computeCurrentDay(startDate, regimePauses));
  }, [startDate, regimePauses]);

  function handleDayClick(day: Weekday) {
    hasManuallySelectedDay.current = true;
    setActiveDay(day);
  }

  const activeMonth = mealPlanMonths.find((m) => m.id === activeMonthId) ?? mealPlanMonths[0];
  const activeMealRow =
    activeMonth?.rows.find((row) => row.day === activeDay) ?? activeMonth?.rows[0];

  return (
    <PageStack>
      <section className={styles.dayTabs} aria-label="Избор на ден">
        {weekdays.map((day) => (
          <button
            key={day}
            type="button"
            className={day === activeDay ? styles.active : ""}
            onClick={() => handleDayClick(day)}
          >
            {day.replace(" ", "\u00a0")}
          </button>
        ))}
      </section>

      {activeMonth && activeMealRow ? (
        <section className={`panel ${styles.mealPanel}`}>
          <div className={styles.mealTable}>
            <div className={styles.mealTableHead}>
              {mealSlots.map((slot) => (
                <span key={slot}>{slot}</span>
              ))}
            </div>
            <div className={styles.mealTableRow}>
              {mealSlots.map((slot) => (
                <label className={styles.mealCell} key={slot}>
                  <span>{slot}</span>
                  {isEditing ? (
                    <textarea
                      value={activeMealRow.meals[slot]}
                      onChange={(e) =>
                        updateMeal(activeMonth.id, activeMealRow.day, slot, e.target.value)
                      }
                      placeholder="Ще добавим данни"
                    />
                  ) : (
                    <p
                      className={
                        activeMealRow.meals[slot].trim()
                          ? styles.mealText
                          : `${styles.mealText} ${styles.mealTextEmpty}`
                      }
                    >
                      {activeMealRow.meals[slot].trim() || "Ще добавим данни"}
                    </p>
                  )}
                </label>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </PageStack>
  );
}
