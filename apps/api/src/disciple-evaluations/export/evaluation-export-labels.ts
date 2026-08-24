import type { DiscipleEvaluationItem, Language } from "@sbr/shared-types";

export interface EvaluationExportLabels {
  title: string;
  period: string; // "Semaine du {start} au {end}"
  bookTitle: string;
  weekdays: string[]; // Lundi -> Dimanche, dans l'ordre de la fiche
  items: Record<DiscipleEvaluationItem, string>;
}

const ITEMS_FR: Record<DiscipleEvaluationItem, string> = {
  meditation: "Méditation",
  bible_reading: "Lecture biblique",
  christian_literature: "Littérature chrétienne",
  private_prayer: "Prière seul",
  group_prayer: "Prière en groupe",
  fasting: "Jeûne",
  retreat: "Retraite",
  evangelism: "Évangélisation",
  visits_to_brethren: "Visites aux frères",
  giving_to_god: "Dons à Dieu",
  giving_to_brethren: "Dons aux frères",
  study: "Étude",
  discipleship_meeting: "Participation à la réunion de discipolat",
  sunday_service: "Participation au culte du dimanche",
};

const ITEMS_EN: Record<DiscipleEvaluationItem, string> = {
  meditation: "Meditation",
  bible_reading: "Bible reading",
  christian_literature: "Christian literature",
  private_prayer: "Private prayer",
  group_prayer: "Group prayer",
  fasting: "Fasting",
  retreat: "Retreat",
  evangelism: "Evangelism",
  visits_to_brethren: "Visits to brethren",
  giving_to_god: "Giving to God",
  giving_to_brethren: "Giving to brethren",
  study: "Study",
  discipleship_meeting: "Discipleship meeting attendance",
  sunday_service: "Sunday service attendance",
};

const ITEMS_ES: Record<DiscipleEvaluationItem, string> = {
  meditation: "Meditación",
  bible_reading: "Lectura bíblica",
  christian_literature: "Literatura cristiana",
  private_prayer: "Oración a solas",
  group_prayer: "Oración en grupo",
  fasting: "Ayuno",
  retreat: "Retiro",
  evangelism: "Evangelización",
  visits_to_brethren: "Visitas a los hermanos",
  giving_to_god: "Ofrendas a Dios",
  giving_to_brethren: "Ofrendas a los hermanos",
  study: "Estudio",
  discipleship_meeting: "Participación en la reunión de discipulado",
  sunday_service: "Participación en el culto dominical",
};

const ITEMS_DE: Record<DiscipleEvaluationItem, string> = {
  meditation: "Meditation",
  bible_reading: "Bibellesung",
  christian_literature: "Christliche Literatur",
  private_prayer: "Persönliches Gebet",
  group_prayer: "Gemeinsames Gebet",
  fasting: "Fasten",
  retreat: "Freizeit/Rückzug",
  evangelism: "Evangelisation",
  visits_to_brethren: "Besuche bei Geschwistern",
  giving_to_god: "Gaben an Gott",
  giving_to_brethren: "Gaben an Geschwister",
  study: "Studium",
  discipleship_meeting: "Teilnahme am Jüngerschaftstreffen",
  sunday_service: "Teilnahme am Sonntagsgottesdienst",
};

const FR: EvaluationExportLabels = {
  title: "Fiche d'évaluation du disciple",
  period: "Semaine du {start} au {end}",
  bookTitle: "Titre du livre chrétien lu",
  weekdays: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
  items: ITEMS_FR,
};

const EN: EvaluationExportLabels = {
  title: "Disciple evaluation sheet",
  period: "Week of {start} to {end}",
  bookTitle: "Title of the Christian book read",
  weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  items: ITEMS_EN,
};

const ES: EvaluationExportLabels = {
  title: "Ficha de evaluación del discípulo",
  period: "Semana del {start} al {end}",
  bookTitle: "Título del libro cristiano leído",
  weekdays: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"],
  items: ITEMS_ES,
};

const DE: EvaluationExportLabels = {
  title: "Jüngerschafts-Auswertungsbogen",
  period: "Woche vom {start} bis {end}",
  bookTitle: "Titel des gelesenen christlichen Buchs",
  weekdays: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
  items: ITEMS_DE,
};

// Même contrainte que plan-export-labels.ts : pdfkit ne sait pas rendre
// l'arabe (pas de glyphes, pas de moteur bidi) — l'export PDF replie donc sur
// l'anglais pour `ar`.
const LABELS: Record<Language, EvaluationExportLabels> = { fr: FR, en: EN, es: ES, de: DE, ar: EN, bas: EN };

export function getEvaluationExportLabels(language: Language): EvaluationExportLabels {
  return LABELS[language] ?? FR;
}
