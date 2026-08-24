"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { DiscipleEvaluationView } from "@sbr/shared-types";
import { Link, useRouter } from "@/i18n/navigation";
import { usePageTitle } from "@/hooks/usePageTitle";
import { api, ApiError, tokenStore } from "@/lib/api-client";
import { EvaluationSheet } from "@/components/evaluation/EvaluationSheet";

export default function EvaluationPage() {
  const t = useTranslations();
  const router = useRouter();
  usePageTitle(t("evaluation.title"));
  const [view, setView] = useState<DiscipleEvaluationView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tokenStore.getAccess()) {
      router.replace("/login");
      return;
    }
    api
      .getCurrentEvaluation()
      .then(setView)
      .catch((err) => setError(err instanceof ApiError ? t(`errors.${err.message}`) : t("errors.genericError")));
  }, [router, t]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">{t("evaluation.title")}</h1>
        <Link href="/evaluation/history" className="text-sm font-medium text-accent">
          {t("evaluation.historyLink")}
        </Link>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!view && !error && <p className="text-center text-slate-500">{t("common.loading")}</p>}

      {view && <EvaluationSheet view={view} onChange={setView} />}
    </div>
  );
}
