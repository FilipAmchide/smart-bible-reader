"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { DiscipleEvaluationSummary } from "@sbr/shared-types";
import { Link, useRouter } from "@/i18n/navigation";
import { usePageTitle } from "@/hooks/usePageTitle";
import { api, tokenStore } from "@/lib/api-client";

export default function EvaluationHistoryPage() {
  const t = useTranslations();
  const router = useRouter();
  usePageTitle(t("evaluation.historyTitle"));
  const [weeks, setWeeks] = useState<DiscipleEvaluationSummary[] | null>(null);

  useEffect(() => {
    if (!tokenStore.getAccess()) {
      router.replace("/login");
      return;
    }
    api
      .listEvaluations()
      .then(setWeeks)
      .catch(() => setWeeks([]));
  }, [router]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">{t("evaluation.historyTitle")}</h1>
        <Link href="/evaluation" className="text-sm font-medium text-accent">
          {t("evaluation.backToCurrent")}
        </Link>
      </div>

      {weeks === null && <p className="text-center text-slate-500">{t("common.loading")}</p>}
      {weeks?.length === 0 && <p className="text-center text-slate-500">{t("evaluation.historyEmpty")}</p>}

      <ul className="space-y-2">
        {weeks?.map((week) => (
          <li key={week.weekStartDate}>
            <Link
              href={`/evaluation/${week.weekStartDate}`}
              className="block rounded-xl border border-slate-200 p-4 text-sm font-medium text-ink hover:border-accent/40"
            >
              {t("evaluation.weekOf", { start: week.weekStartDate, end: week.weekEndDate })}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
