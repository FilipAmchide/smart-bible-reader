import { IsObject, IsOptional } from "class-validator";
import type { DiscipleEvaluationItem } from "@sbr/shared-types";

export interface DurationInput {
  hours: number;
  minutes: number;
}

/**
 * `durations`/`texts` sont des cartes partielles indexées par item — dont le
 * jeu de clés valides dépend de DISCIPLE_EVALUATION_ITEM_TYPES (source unique
 * partagée avec le front, voir @sbr/shared-types). class-validator ne sait
 * pas exprimer "cette clé doit être un item de type duration" nativement sur
 * un objet à clés dynamiques : la validation fine (item connu, type attendu,
 * plages de valeurs) se fait donc dans le service, pas ici — voir
 * disciple-evaluations.service.ts#validateDayPayload.
 */
export class UpdateEvaluationDayDto {
  @IsOptional()
  @IsObject()
  durations?: Partial<Record<DiscipleEvaluationItem, DurationInput>>;

  @IsOptional()
  @IsObject()
  texts?: Partial<Record<DiscipleEvaluationItem, string>>;
}
