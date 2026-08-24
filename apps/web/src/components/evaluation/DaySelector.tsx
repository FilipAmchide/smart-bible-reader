"use client";

import { useTranslations } from "next-intl";

interface Props {
  dates: string[]; // 7 dates, lundi -> dimanche
  selected: string;
  onSelect: (date: string) => void;
  today: string;
}

const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** Sélecteur de jour horizontal (pastilles), mobile-first — la fiche affiche
 * un jour à la fois plutôt que la grille 14×7 complète en saisie (voir la
 * note dans le message d'architecture : illisible sur mobile en une fois).
 * Les jours futurs restent visibles mais grisés — voir `EvaluationSheet`. */
export function DaySelector({ dates, selected, onSelect, today }: Props) {
  const t = useTranslations("evaluation.weekdaysShort");

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
      {dates.map((date, i) => {
        const isSelected = date === selected;
        const isFuture = date > today;
        return (
          <button
            key={date}
            type="button"
            onClick={() => onSelect(date)}
            className={`flex shrink-0 flex-col items-center rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              isSelected
                ? "bg-accent text-white"
                : isFuture
                  ? "bg-slate-50 text-slate-300"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            <span>{t(WEEKDAY_KEYS[i])}</span>
            <span className="text-[10px] opacity-80">{date.slice(8, 10)}</span>
          </button>
        );
      })}
    </div>
  );
}
