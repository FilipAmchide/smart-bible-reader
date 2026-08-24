import { IsOptional, IsString, MaxLength } from "class-validator";

/** Le champ libre du pied de la fiche — au niveau de la semaine, pas du jour.
 * Le second champ ("nombre de chapitres lus") a été retiré : redondant avec
 * le point 2 "Lecture biblique" de la grille, déjà un texte libre par jour. */
export class UpdateEvaluationWeekNotesDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  bookTitle?: string;
}
