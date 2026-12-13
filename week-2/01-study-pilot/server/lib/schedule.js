import { HttpError } from "../../../shared/http.js";

export const MAX_PLAN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight UTC of the given instant's calendar date. */
export const utcDay = (date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

/** Calendar days from today to the deadline, both included, in UTC. Deadline today -> 1. */
export function inclusiveDays(deadline, now = new Date()) {
  return Math.round((utcDay(new Date(deadline)) - utcDay(now)) / DAY_MS) + 1;
}

/**
 * Deterministic plan window for a goal, enforced in JavaScript rather than by the prompt.
 * Throws 400 for a past deadline or a window longer than MAX_PLAN_DAYS.
 */
export function planWindow(goal, now = new Date()) {
  const days = inclusiveDays(goal.deadline, now);
  if (days < 1) throw new HttpError(400, "The goal's deadline has already passed. Update the deadline first.");
  if (days > MAX_PLAN_DAYS) throw new HttpError(400, `AI plans support at most ${MAX_PLAN_DAYS} days; this goal needs ${days}.`);
  const start = utcDay(now);
  const dates = Array.from({ length: days }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10));
  const availableHours = Math.round(days * goal.hoursPerDay * 100) / 100;
  return { days, availableHours, dates };
}
