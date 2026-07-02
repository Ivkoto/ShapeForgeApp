import { weekdays } from "../data";
import type { RegimePause, Weekday } from "../types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A regime month is a fixed 30 days, not a calendar month. */
export const DAYS_PER_MONTH = 30;

function atLocalMidnight(value: string | Date): Date {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function dayDiff(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

/**
 * Days spent paused within [start, today]. Both pause bounds are inclusive;
 * an empty endDate means the pause is still open (runs until today).
 */
function pausedDaysBetween(start: Date, today: Date, pauses: RegimePause[]): number {
  let total = 0;
  for (const pause of pauses) {
    if (!pause.startDate) continue;
    const pauseStart = atLocalMidnight(pause.startDate);
    const pauseEnd = pause.endDate ? atLocalMidnight(pause.endDate) : today;
    const from = pauseStart > start ? pauseStart : start;
    const to = pauseEnd < today ? pauseEnd : today;
    if (to >= from) {
      total += dayDiff(from, to) + 1;
    }
  }
  return total;
}

/**
 * Days of actual regime progress since startDate, excluding paused days.
 * Returns 0 before the start date or when startDate is empty.
 */
export function effectiveRegimeDays(
  startDate: string,
  pauses: RegimePause[],
  now: Date = new Date(),
): number {
  if (!startDate) return 0;
  const start = atLocalMidnight(startDate);
  const today = atLocalMidnight(now);
  if (today < start) return 0;
  const elapsed = dayDiff(start, today);
  return Math.max(elapsed - pausedDaysBetween(start, today, pauses), 0);
}

/** Current regime weekday (ДЕН 1–7), frozen while a pause is active. */
export function computeCurrentDay(startDate: string, pauses: RegimePause[]): Weekday {
  if (!startDate) return "ДЕН 1";
  return weekdays[effectiveRegimeDays(startDate, pauses) % 7];
}

/** Zero-based index of the current 30-day regime month. */
export function currentMonthIndex(startDate: string, pauses: RegimePause[]): number {
  return Math.floor(effectiveRegimeDays(startDate, pauses) / DAYS_PER_MONTH);
}

/** True when `now` falls inside the pause (bounds inclusive, empty end = ongoing). */
export function isPauseActive(pause: RegimePause, now: Date = new Date()): boolean {
  if (!pause.startDate) return false;
  const today = atLocalMidnight(now);
  if (today < atLocalMidnight(pause.startDate)) return false;
  return !pause.endDate || today <= atLocalMidnight(pause.endDate);
}
