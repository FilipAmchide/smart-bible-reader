import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { bibleBooks } from "@sbr/bible-data";
import type {
  DashboardActivityPoint,
  DashboardSummary,
  DiscipleEvaluationWeekSummary,
  ReadingPlanSummary,
} from "@sbr/shared-types";
import { currentWeekStart } from "../disciple-evaluations/week.util";
import { DiscipleEvaluation, type DiscipleEvaluationDocument } from "../disciple-evaluations/schemas/disciple-evaluation.schema";
import { addDaysUTC, formatDateOnly, todayUTC } from "../reading-plans/date-only.util";
import { buildLogsByPlan, toReadingPlanSummary } from "../reading-plans/reading-plan-summary.util";
import { effectiveEntryStatus } from "../reading-plans/schedule-status.util";
import { ReadingLog, type ReadingLogDocument } from "../reading-plans/schemas/reading-log.schema";
import { ReadingPlan, type ReadingPlanDocument } from "../reading-plans/schemas/reading-plan.schema";
import { User, type UserDocument } from "../users/schemas/user.schema";
import { computeStreak } from "./streak.util";

const TESTAMENT_BY_BOOK = new Map(bibleBooks.map((b) => [b.code, b.testament]));
const ACTIVITY_WINDOW_DAYS = 30;

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(ReadingPlan.name) private readonly planModel: Model<ReadingPlanDocument>,
    @InjectModel(ReadingLog.name) private readonly logModel: Model<ReadingLogDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(DiscipleEvaluation.name) private readonly evalModel: Model<DiscipleEvaluationDocument>,
  ) {}

  async getSummary(userId: string): Promise<DashboardSummary> {
    const [plans, logs, user] = await Promise.all([
      this.planModel.find({ userId }).sort({ createdAt: -1 }),
      this.logModel.find({ userId }),
      this.userModel.findById(userId),
    ]);

    const today = todayUTC();
    const todayStr = formatDateOnly(today);

    const readDates = logs.map((l) => formatDateOnly(l.readAt));
    const streak = computeStreak(readDates, todayStr);

    let oldTestament = 0;
    let newTestament = 0;
    for (const log of logs) {
      if (TESTAMENT_BY_BOOK.get(log.bookCode) === "AT") oldTestament += 1;
      else newTestament += 1;
    }

    let daysComplete = 0;
    let daysMissed = 0;
    let daysPartial = 0;
    let totalReadingTimeSeconds = 0;
    for (const plan of plans) {
      for (const entry of plan.schedule) {
        totalReadingTimeSeconds += entry.readingDurationSeconds ?? 0;
        if (entry.chapters.length === 0) continue; // jour de repos : ne compte ni pour ni contre
        const status = effectiveEntryStatus(entry, today);
        if (status === "complete") daysComplete += 1;
        else if (status === "missed") daysMissed += 1;
        else if (status === "partial") daysPartial += 1;
      }
    }

    const activity = this.buildActivity(logs, today);
    const evaluationWeek = await this.buildEvaluationWeekSummary(userId, user?.timezone ?? "UTC");

    const logsByPlan = buildLogsByPlan(logs);
    const toSummary = (plan: ReadingPlanDocument): ReadingPlanSummary =>
      toReadingPlanSummary(plan, logsByPlan.get(plan.id) ?? 0);

    return {
      streak,
      totalChaptersRead: logs.length,
      totalReadingTimeSeconds,
      daysComplete,
      daysMissed,
      daysPartial,
      testamentSplit: { oldTestament, newTestament },
      activity,
      activePlans: plans.filter((p) => p.status === "active").map(toSummary),
      pastPlans: plans.filter((p) => p.status !== "active").map(toSummary),
      evaluationWeek,
    };
  }

  /** Lit directement le schéma `disciple_evaluations` (comme `planModel`/`logModel`
   * ci-dessus pour les plans) plutôt que de passer par DiscipleEvaluationsService —
   * même style que le reste de ce service : un agrégat en lecture seule, pas
   * d'écriture, donc pas besoin de la logique de fenêtre d'édition du service. */
  private async buildEvaluationWeekSummary(userId: string, timezone: string): Promise<DiscipleEvaluationWeekSummary> {
    const weekStartDate = currentWeekStart(new Date(), timezone);
    const doc = await this.evalModel.findOne({ userId, weekStartDate });
    if (!doc) return { prayerTimeSeconds: 0, meditationTimeSeconds: 0, evangelismDays: 0 };

    let prayerTimeSeconds = 0;
    let meditationTimeSeconds = 0;
    let evangelismDays = 0;
    for (const day of doc.days) {
      prayerTimeSeconds += (day.durations.private_prayer ?? 0) + (day.durations.group_prayer ?? 0);
      meditationTimeSeconds += day.durations.meditation ?? 0;
      if ((day.texts.evangelism ?? "").trim().length > 0) evangelismDays += 1;
    }
    return { prayerTimeSeconds, meditationTimeSeconds, evangelismDays };
  }

  private buildActivity(logs: ReadingLogDocument[], today: ReturnType<typeof todayUTC>): DashboardActivityPoint[] {
    const countByDay = new Map<string, number>();
    for (const log of logs) {
      const key = formatDateOnly(log.readAt);
      countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
    }

    const points: DashboardActivityPoint[] = [];
    for (let i = ACTIVITY_WINDOW_DAYS - 1; i >= 0; i--) {
      const date = formatDateOnly(addDaysUTC(today, -i));
      points.push({ date, chaptersRead: countByDay.get(date) ?? 0 });
    }
    return points;
  }
}
