"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { DiscipleEvaluationView } from "@sbr/shared-types";
import { Link, useRouter } from "@/i18n/navigation";
import { usePageTitle } from "@/hooks/usePageTitle";
import { api, ApiError, tokenStore } from "@/lib/api-client";
import { EvaluationSheet } from "@/components/evaluation/EvaluationSheet";

export default function EvaluationWeekPage() {
  const t = useTranslations();
  const router = useRouter();
  const params = useParams<{ weekStartDate: string }>();
  const weekStartDate = params.weekStartDate;

  const [view, setView] = useState<DiscipleEvaluationView | null>(null);
  usePageTitle(
    view ? t("evaluation.weekOf", { start: view.weekStartDate, end: view.weekEndDate }) : t("evaluation.title"),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tokenStore.getAccess()) {
      router.replace("/login");
      return;
    }
    api
      .getEvaluation(weekStartDate)
      .then(setView)
      .catch((err) => setError(err instanceof ApiError ? t(`errors.${err.message}`) : t("errors.genericError")));
  }, [weekStartDate, router, t]);

  return (
    <div className="space-y-6">
      <Link href="/evaluation/history" className="text-sm font-medium text-accent">
        {t("evaluation.historyLink")}
      </Link>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!view && !error && <p className="text-center text-slate-500">{t("common.loading")}</p>}

      {view && <EvaluationSheet view={view} onChange={setView} />}
    </div>
  );
}
