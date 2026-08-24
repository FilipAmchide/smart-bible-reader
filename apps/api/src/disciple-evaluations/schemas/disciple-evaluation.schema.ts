import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Schema as MongooseSchema, Types } from "mongoose";
import type { DiscipleEvaluationItem } from "@sbr/shared-types";

export type DiscipleEvaluationDocument = DiscipleEvaluation & Document;

@Schema({ _id: false })
export class DailyEvaluationEntrySchemaClass {
  @Prop({ required: true })
  date!: string; // "YYYY-MM-DD" — date pure, voir reading-plans/date-only.util.ts

  // Cartes libres indexées par item : les clés valides pour `durations`
  // (resp. `texts`) dépendent de DISCIPLE_EVALUATION_ITEM_TYPES — source
  // unique dans @sbr/shared-types, validée côté service, pas au niveau du
  // schéma Mongo (Mixed plutôt qu'un sous-document par item).
  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  durations!: Partial<Record<DiscipleEvaluationItem, number>>; // secondes

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  texts!: Partial<Record<DiscipleEvaluationItem, string>>;
}
export const DailyEvaluationEntrySchema = SchemaFactory.createForClass(DailyEvaluationEntrySchemaClass);

/** Une fiche = une semaine (lundi → dimanche) pour un utilisateur, à l'image
 * du document papier. Distinct de `reading_logs` : pas d'événement unitaire à
 * journaliser ici, juste un état de saisie qui peut être corrigé dans les
 * deux sens tant que la semaine est en cours (voir la fenêtre d'édition dans
 * disciple-evaluations.service.ts). */
@Schema({ timestamps: { createdAt: true, updatedAt: true }, collection: "disciple_evaluations" })
export class DiscipleEvaluation {
  // `MongooseSchema.Types.ObjectId` — voir la note dans otp-code.schema.ts.
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: "User", required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  weekStartDate!: string; // lundi

  @Prop({ required: true })
  weekEndDate!: string; // dimanche

  @Prop({ required: true })
  year!: number;

  @Prop({ type: [DailyEvaluationEntrySchema], default: [] })
  days!: DailyEvaluationEntrySchemaClass[];

  @Prop({ trim: true })
  bookTitle?: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const DiscipleEvaluationSchema = SchemaFactory.createForClass(DiscipleEvaluation);
// Une fiche par utilisateur et par semaine — l'upsert de getOrCreateCurrentWeek s'appuie dessus.
DiscipleEvaluationSchema.index({ userId: 1, weekStartDate: 1 }, { unique: true });
