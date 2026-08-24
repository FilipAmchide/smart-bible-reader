import { addDaysUTC, formatDateOnly, parseDateOnly } from "../reading-plans/date-only.util";

/**
 * Semaines de la fiche d'évaluation, ancrées sur le lundi (ISO) — la fiche
 * papier est imprimée Lundi → Dimanche, contrairement à `Date#getDay()` qui
 * est dimanche-first. Fonctions pures, testées sans horloge réelle (voir
 * streak.util.ts / due-notifications.util.ts pour le même principe).
 */

/** "YYYY-MM-DD" du jour courant dans le fuseau horaire de l'utilisateur —
 * même logique que due-notifications.util.ts#localTimeParts, mais on n'a
 * besoin ici que de la date. `en-CA` formate nativement en AAAA-MM-JJ. */
export function localDateOnly(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** Lundi (ISO) de la semaine contenant `dateStr`. */
export function weekStartOf(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  const weekday = date.getUTCDay(); // 0 = dimanche … 6 = samedi
  const diffToMonday = weekday === 0 ? 6 : weekday - 1;
  return formatDateOnly(addDaysUTC(date, -diffToMonday));
}

/** Dimanche de la semaine dont `weekStartDate` est le lundi. */
export function weekEndOf(weekStartDate: string): string {
  return formatDateOnly(addDaysUTC(parseDateOnly(weekStartDate), 6));
}

/** Les 7 dates (lundi → dimanche) de la semaine, dans l'ordre de la fiche papier. */
export function weekDates(weekStartDate: string): string[] {
  const start = parseDateOnly(weekStartDate);
  return Array.from({ length: 7 }, (_, i) => formatDateOnly(addDaysUTC(start, i)));
}

/** Lundi de la semaine courante de l'utilisateur, dans son fuseau horaire. */
export function currentWeekStart(now: Date, timeZone: string): string {
  return weekStartOf(localDateOnly(now, timeZone));
}
