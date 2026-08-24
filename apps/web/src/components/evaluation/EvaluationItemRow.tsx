"use client";

import { useTranslations } from "next-intl";
import type { DiscipleEvaluationItem, DiscipleEvaluationItemType } from "@sbr/shared-types";

interface Props {
  item: DiscipleEvaluationItem;
  type: DiscipleEvaluationItemType;
  hours: string;
  minutes: string;
  text: string;
  editable: boolean;
  onDurationChange: (hours: string, minutes: string) => void;
  onTextChange: (text: string) => void;
}

/**
 * Une ligne = un des 14 points de la fiche, pour le jour sélectionné.
 * Composant purement contrôlé : la saisie ne fait que remonter l'état au
 * parent (`EvaluationSheet`), qui porte l'unique bouton "Enregistrer" en bas
 * de page — voir la note dans EvaluationSheet sur ce choix (l'utilisateur
 * doit être sûr que sa saisie est bien enregistrée, pas seulement locale).
 */
export function EvaluationItemRow({ item, type, hours, minutes, text, editable, onDurationChange, onTextChange }: Props) {
  const t = useTranslations("evaluation");

  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 last:border-0">
      <span className="text-sm text-ink">{t(`items.${item}`)}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        {type === "duration" ? (
          <>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={23}
              disabled={!editable}
              value={hours}
              onChange={(e) => onDurationChange(e.target.value, minutes)}
              placeholder="0"
              aria-label={t("form.hours")}
              className="w-11 rounded-md border border-slate-300 px-1.5 py-1 text-center text-sm text-ink disabled:bg-slate-50 disabled:text-slate-400"
            />
            <span className="text-xs text-slate-400">{t("form.hoursShort")}</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={59}
              disabled={!editable}
              value={minutes}
              onChange={(e) => onDurationChange(hours, e.target.value)}
              placeholder="0"
              aria-label={t("form.minutes")}
              className="w-11 rounded-md border border-slate-300 px-1.5 py-1 text-center text-sm text-ink disabled:bg-slate-50 disabled:text-slate-400"
            />
            <span className="text-xs text-slate-400">{t("form.minutesShort")}</span>
          </>
        ) : (
          <input
            type="text"
            maxLength={200}
            disabled={!editable}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={editable ? t("form.textPlaceholder") : ""}
            className="w-36 rounded-md border border-slate-300 px-2 py-1 text-sm text-ink disabled:bg-slate-50 disabled:text-slate-400 sm:w-48"
          />
        )}
      </div>
    </div>
  );
}
