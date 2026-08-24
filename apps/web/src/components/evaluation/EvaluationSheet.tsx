"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  DISCIPLE_EVALUATION_ITEMS,
  DISCIPLE_EVALUATION_ITEM_TYPES,
  type DiscipleEvaluationItem,
  type DiscipleEvaluationView,
} from "@sbr/shared-types";
import { api, ApiError } from "@/lib/api-client";
import { DaySelector } from "./DaySelector";
import { EvaluationItemRow } from "./EvaluationItemRow";

interface DurationInput {
  hours: string;
  minutes: string;
}

function inputsForDay(view: DiscipleEvaluationView, date: string) {
  const entry = view.days.find((d) => d.date === date);
  const durations: Partial<Record<DiscipleEvaluationItem, DurationInput>> = {};
  const texts: Partial<Record<DiscipleEvaluationItem, string>> = {};
  for (const item of DISCIPLE_EVALUATION_ITEMS) {
    if (DISCIPLE_EVALUATION_ITEM_TYPES[item] === "duration") {
      const seconds = entry?.durations[item] ?? 0;
      durations[item] =
        seconds > 0
          ? { hours: String(Math.floor(seconds / 3600)), minutes: String(Math.floor((seconds % 3600) / 60)) }
          : { hours: "", minutes: "" };
    } else {
      texts[item] = entry?.texts[item] ?? "";
    }
  }
  return { durations, texts };
}

/**
 * Rendu partagé par `/evaluation` (semaine courante) et `/evaluation/[weekStartDate]`
 * (consultation d'une semaine passée) — la seule différence entre les deux est
 * `view.editable`, renvoyé par l'API (voir DiscipleEvaluationsService#toView),
 * jamais recalculé côté client pour éviter une divergence de fuseau horaire.
 *
 * Saisie non enregistrée tant que l'utilisateur n'a pas cliqué sur
 * "Enregistrer" en bas de page (voir le retour produit : un enregistrement
 * automatique au blur ne laissait pas l'utilisateur sûr d'avoir bien
 * sauvegardé) — un seul bouton envoie en un appel le jour sélectionné et les
 * deux champs de pied de page. Un changement de jour avec des modifications
 * en attente déclenche cet enregistrement automatiquement, pour ne jamais
 * perdre de saisie en changeant simplement de jour.
 */
export function EvaluationSheet({
  view,
  onChange,
}: {
  view: DiscipleEvaluationView;
  onChange: (view: DiscipleEvaluationView) => void;
}) {
  const t = useTranslations();
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(() =>
    view.days.some((d) => d.date === today) ? today : view.weekStartDate,
  );
  const [durationInputs, setDurationInputs] = useState<Partial<Record<DiscipleEvaluationItem, DurationInput>>>({});
  const [textInputs, setTextInputs] = useState<Partial<Record<DiscipleEvaluationItem, string>>>({});
  const [bookTitle, setBookTitle] = useState(view.bookTitle ?? "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Recharge les champs du jour sélectionné à chaque changement de jour, et
  // après un enregistrement réussi (qui rafraîchit `view` via onChange).
  useEffect(() => {
    const { durations, texts } = inputsForDay(view, selectedDate);
    setDurationInputs(durations);
    setTextInputs(texts);
    setBookTitle(view.bookTitle ?? "");
    setDirty(false);
    setSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, view]);

  const canEditDay = view.editable && selectedDate <= today;

  function reportError(err: unknown) {
    setError(err instanceof ApiError ? t(`errors.${err.message}`) : t("errors.genericError"));
  }

  /** Envoie en un appel le jour sélectionné puis le pied de page — les deux
   * mutent le même document côté serveur, l'ordre ne perd donc rien. */
  async function persist(): Promise<boolean> {
    if (!canEditDay) return true;
    setSaving(true);
    setError(null);
    try {
      const durations: Partial<Record<DiscipleEvaluationItem, { hours: number; minutes: number }>> = {};
      const texts: Partial<Record<DiscipleEvaluationItem, string>> = {};
      for (const item of DISCIPLE_EVALUATION_ITEMS) {
        if (DISCIPLE_EVALUATION_ITEM_TYPES[item] === "duration") {
          const input = durationInputs[item] ?? { hours: "", minutes: "" };
          durations[item] = { hours: parseInt(input.hours, 10) || 0, minutes: parseInt(input.minutes, 10) || 0 };
        } else {
          texts[item] = textInputs[item] ?? "";
        }
      }
      let updated = await api.updateEvaluationDay(view.weekStartDate, selectedDate, { durations, texts });
      updated = await api.updateEvaluationWeekNotes(view.weekStartDate, { bookTitle });
      onChange(updated);
      return true;
    } catch (err) {
      reportError(err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveClick() {
    const ok = await persist();
    setSaved(ok);
    if (ok) setDirty(false);
  }

  async function handleSelectDate(date: string) {
    if (dirty) await persist();
    setSelectedDate(date);
  }

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await api.exportEvaluationPdf(view.weekStartDate, `fiche-evaluation-${view.weekStartDate}.pdf`);
    } catch (err) {
      reportError(err);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          {t("evaluation.period", { start: view.weekStartDate, end: view.weekEndDate })}
        </p>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
        >
          {exporting ? t("evaluation.export.downloading") : t("evaluation.export.pdf")}
        </button>
      </div>

      {!view.editable && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">{t("evaluation.readOnlyNotice")}</p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <DaySelector
        dates={view.days.map((d) => d.date)}
        selected={selectedDate}
        onSelect={handleSelectDate}
        today={today}
      />

      <div className="rounded-xl border border-slate-200 px-4">
        {DISCIPLE_EVALUATION_ITEMS.map((item) => (
          <EvaluationItemRow
            key={item}
            item={item}
            type={DISCIPLE_EVALUATION_ITEM_TYPES[item]}
            hours={durationInputs[item]?.hours ?? ""}
            minutes={durationInputs[item]?.minutes ?? ""}
            text={textInputs[item] ?? ""}
            editable={canEditDay}
            onDurationChange={(hours, minutes) => {
              setDurationInputs((prev) => ({ ...prev, [item]: { hours, minutes } }));
              setDirty(true);
              setSaved(false);
            }}
            onTextChange={(text) => {
              setTextInputs((prev) => ({ ...prev, [item]: text }));
              setDirty(true);
              setSaved(false);
            }}
          />
        ))}
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 p-4">
        <label className="block text-xs font-medium text-slate-500" htmlFor="evaluation-book-title">
          {t("evaluation.form.bookTitle")}
        </label>
        <input
          id="evaluation-book-title"
          type="text"
          maxLength={200}
          disabled={!view.editable}
          value={bookTitle}
          onChange={(e) => {
            setBookTitle(e.target.value);
            setDirty(true);
            setSaved(false);
          }}
          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm text-ink disabled:bg-slate-50 disabled:text-slate-400"
        />
      </div>

      {view.editable && (
        <button
          type="button"
          onClick={handleSaveClick}
          disabled={saving || (!dirty && !saved)}
          className="w-full rounded-lg bg-accent px-4 py-2.5 font-medium text-white disabled:opacity-50"
        >
          {saving ? t("evaluation.form.saving") : saved ? t("evaluation.form.saved") : t("evaluation.form.save")}
        </button>
      )}
    </div>
  );
}
