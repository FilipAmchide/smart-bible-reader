import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  DISCIPLE_EVALUATION_ITEM_TYPES,
  type DailyEvaluationView,
  type DiscipleEvaluationItem,
  type DiscipleEvaluationSummary,
  type DiscipleEvaluationView,
  type Language,
} from "@sbr/shared-types";
import { User, type UserDocument } from "../users/schemas/user.schema";
import type { UpdateEvaluationDayDto } from "./dto/update-day.dto";
import type { UpdateEvaluationWeekNotesDto } from "./dto/update-week-notes.dto";
import {
  DiscipleEvaluation,
  type DailyEvaluationEntrySchemaClass,
  type DiscipleEvaluationDocument,
} from "./schemas/disciple-evaluation.schema";
import { currentWeekStart, weekDates, weekEndOf } from "./week.util";

interface ValidatedDayPayload {
  durations: Partial<Record<DiscipleEvaluationItem, number>>;
  texts: Partial<Record<DiscipleEvaluationItem, string>>;
}

@Injectable()
export class DiscipleEvaluationsService {
  constructor(
    @InjectModel(DiscipleEvaluation.name) private readonly evalModel: Model<DiscipleEvaluationDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  // ---------------------------------------------------------------------
  // Consultation
  // ---------------------------------------------------------------------

  async getOrCreateCurrentWeek(userId: string): Promise<DiscipleEvaluationView> {
    const user = await this.getUser(userId);
    const weekStartDate = currentWeekStart(new Date(), user.timezone);
    const doc = (await this.evalModel.findOne({ userId, weekStartDate })) ?? (await this.createWeek(userId, weekStartDate));
    return this.toView(doc, weekStartDate);
  }

  async findOne(userId: string, weekStartDate: string): Promise<DiscipleEvaluationView> {
    const user = await this.getUser(userId);
    const doc = await this.evalModel.findOne({ userId, weekStartDate });
    if (!doc) throw new NotFoundException("Aucune fiche d'évaluation pour cette semaine.");
    return this.toView(doc, currentWeekStart(new Date(), user.timezone));
  }

  async findAllForUser(userId: string): Promise<DiscipleEvaluationSummary[]> {
    const docs = await this.evalModel.find({ userId }).sort({ weekStartDate: -1 });
    return docs.map((d) => ({ weekStartDate: d.weekStartDate, weekEndDate: d.weekEndDate, year: d.year }));
  }

  /** Vue + langue de l'utilisateur, pour l'export PDF — une consultation,
   * jamais restreinte par la fenêtre d'édition (contrairement à l'écriture). */
  async findOneForExport(
    userId: string,
    weekStartDate: string,
  ): Promise<{ view: DiscipleEvaluationView; language: Language }> {
    const [view, user] = await Promise.all([this.findOne(userId, weekStartDate), this.userModel.findById(userId)]);
    return { view, language: user?.language ?? "fr" };
  }

  // ---------------------------------------------------------------------
  // Écriture
  // ---------------------------------------------------------------------

  async updateDay(
    userId: string,
    weekStartDate: string,
    date: string,
    dto: UpdateEvaluationDayDto,
  ): Promise<DiscipleEvaluationView> {
    const doc = await this.getEditableWeek(userId, weekStartDate);
    if (!weekDates(weekStartDate).includes(date)) {
      throw new BadRequestException(`${date} n'appartient pas à la semaine du ${weekStartDate}.`);
    }
    const entry = doc.days.find((d) => d.date === date);
    if (!entry) throw new NotFoundException("Jour introuvable dans cette fiche.");

    const { durations, texts } = this.validateDayPayload(dto);
    // Réassignation (plutôt que mutation en place) : passe par le setter du
    // sous-document Mongoose, seul moyen fiable de marquer un champ `Mixed`
    // imbriqué comme modifié pour qu'il soit bien persisté au `save()`.
    entry.durations = { ...entry.durations, ...durations };
    entry.texts = { ...entry.texts, ...texts };

    await doc.save();
    return this.toView(doc, weekStartDate);
  }

  async updateWeekNotes(
    userId: string,
    weekStartDate: string,
    dto: UpdateEvaluationWeekNotesDto,
  ): Promise<DiscipleEvaluationView> {
    const doc = await this.getEditableWeek(userId, weekStartDate);
    if (dto.bookTitle !== undefined) doc.bookTitle = dto.bookTitle;
    await doc.save();
    return this.toView(doc, weekStartDate);
  }

  // ---------------------------------------------------------------------
  // Aides
  // ---------------------------------------------------------------------

  private async getUser(userId: string): Promise<UserDocument> {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException("Utilisateur introuvable.");
    return user;
  }

  private async createWeek(userId: string, weekStartDate: string): Promise<DiscipleEvaluationDocument> {
    const dates = weekDates(weekStartDate);
    try {
      return await this.evalModel.create({
        userId,
        weekStartDate,
        weekEndDate: weekEndOf(weekStartDate),
        year: Number(weekStartDate.slice(0, 4)),
        days: dates.map((date) => ({ date, durations: {}, texts: {} })),
      });
    } catch (err) {
      // Concurrence : deux requêtes simultanées pour la même semaine (index
      // unique userId+weekStartDate) — la seconde retombe sur celle déjà
      // créée par la première plutôt que d'échouer.
      const existing = await this.evalModel.findOne({ userId, weekStartDate });
      if (existing) return existing;
      throw err;
    }
  }

  /** Charge la fiche d'une semaine en vérifiant qu'elle est encore
   * modifiable — un jour passé de la semaine EN COURS reste modifiable
   * (rattrapage, voir §3 validé avec le produit), mais une semaine déjà
   * écoulée devient lecture seule dès qu'elle n'est plus la semaine
   * courante de l'utilisateur. Filtre systématique par userId : empêche un
   * utilisateur de modifier la fiche d'un autre via une date devinée. */
  private async getEditableWeek(userId: string, weekStartDate: string): Promise<DiscipleEvaluationDocument> {
    const user = await this.getUser(userId);
    if (weekStartDate !== currentWeekStart(new Date(), user.timezone)) {
      throw new ForbiddenException("Cette fiche n'est plus modifiable : la semaine est terminée.");
    }
    return (await this.evalModel.findOne({ userId, weekStartDate })) ?? (await this.createWeek(userId, weekStartDate));
  }

  /** class-validator ne peut pas exprimer "cette clé doit être un item de
   * type duration/text" sur un objet à clés dynamiques : la validation fine
   * (item connu, type attendu, plages de valeurs) se fait donc ici, à partir
   * de DISCIPLE_EVALUATION_ITEM_TYPES — source unique partagée avec le front. */
  private validateDayPayload(dto: UpdateEvaluationDayDto): ValidatedDayPayload {
    const durations: Partial<Record<DiscipleEvaluationItem, number>> = {};
    const texts: Partial<Record<DiscipleEvaluationItem, string>> = {};

    for (const [item, value] of Object.entries(dto.durations ?? {})) {
      this.assertItemType(item, "duration");
      const hours = Number(value?.hours);
      const minutes = Number(value?.minutes);
      if (!Number.isInteger(hours) || hours < 0 || hours > 23) {
        throw new BadRequestException(`Heures invalides pour "${item}".`);
      }
      if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
        throw new BadRequestException(`Minutes invalides pour "${item}".`);
      }
      durations[item as DiscipleEvaluationItem] = hours * 3600 + minutes * 60;
    }

    for (const [item, value] of Object.entries(dto.texts ?? {})) {
      this.assertItemType(item, "text");
      if (typeof value !== "string" || value.length > 200) {
        throw new BadRequestException(`Texte invalide pour "${item}".`);
      }
      texts[item as DiscipleEvaluationItem] = value.trim();
    }

    return { durations, texts };
  }

  private assertItemType(item: string, expected: "duration" | "text"): void {
    const type = DISCIPLE_EVALUATION_ITEM_TYPES[item as DiscipleEvaluationItem];
    if (type !== expected) {
      throw new BadRequestException(`"${item}" n'est pas un item de type "${expected}".`);
    }
  }

  private toView(doc: DiscipleEvaluationDocument, currentWeek: string): DiscipleEvaluationView {
    const days: DailyEvaluationView[] = doc.days.map((d: DailyEvaluationEntrySchemaClass) => ({
      date: d.date,
      durations: d.durations ?? {},
      texts: d.texts ?? {},
    }));
    return {
      weekStartDate: doc.weekStartDate,
      weekEndDate: doc.weekEndDate,
      year: doc.year,
      days,
      bookTitle: doc.bookTitle,
      editable: doc.weekStartDate === currentWeek,
    };
  }
}
