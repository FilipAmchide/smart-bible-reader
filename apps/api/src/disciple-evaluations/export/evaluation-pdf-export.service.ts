import { Injectable } from "@nestjs/common";
import PDFDocument from "pdfkit";
import { DISCIPLE_EVALUATION_ITEMS, type DiscipleEvaluationView, type Language } from "@sbr/shared-types";
import { getEvaluationExportLabels } from "./evaluation-export-labels";

const LABEL_COL_WIDTH = 190;
const ROW_HEIGHT = 26;
const HEADER_HEIGHT = 20;

/**
 * Reproduit la grille 14 lignes (items) × 7 colonnes (jours) de la fiche
 * papier — contrairement à l'export des plans de lecture (une liste
 * séquentielle suffit là-bas), le seul rendu fidèle ici est un vrai tableau,
 * dessiné à la main (pdfkit n'a pas de moteur de tableau intégré). Format
 * paysage : 8 colonnes (item + 7 jours) tiennent mal en portrait.
 */
@Injectable()
export class EvaluationPdfExportService {
  build(view: DiscipleEvaluationView, language: Language): Promise<Buffer> {
    const labels = getEvaluationExportLabels(language);
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 40 });

    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const dayColWidth = (contentWidth - LABEL_COL_WIDTH) / 7;

    doc.fontSize(16).text(labels.title, { align: "left" });
    doc
      .fontSize(10)
      .fillColor("#555555")
      .text(labels.period.replace("{start}", view.weekStartDate).replace("{end}", view.weekEndDate));
    doc.fillColor("#000000").moveDown(0.8);

    const tableTop = doc.y;
    const startX = doc.page.margins.left;

    // -- En-tête (jours) ----------------------------------------------------
    doc.fontSize(8).font("Helvetica-Bold");
    doc.rect(startX, tableTop, LABEL_COL_WIDTH, HEADER_HEIGHT).stroke();
    labels.weekdays.forEach((day, i) => {
      const x = startX + LABEL_COL_WIDTH + i * dayColWidth;
      doc.rect(x, tableTop, dayColWidth, HEADER_HEIGHT).stroke();
      doc.text(day, x + 2, tableTop + 6, { width: dayColWidth - 4, align: "center" });
    });

    // -- Lignes (items) -------------------------------------------------------
    doc.font("Helvetica").fontSize(7);
    let rowY = tableTop + HEADER_HEIGHT;
    for (const item of DISCIPLE_EVALUATION_ITEMS) {
      doc.rect(startX, rowY, LABEL_COL_WIDTH, ROW_HEIGHT).stroke();
      doc.font("Helvetica").text(labels.items[item], startX + 4, rowY + 7, { width: LABEL_COL_WIDTH - 8 });

      view.days.forEach((day, i) => {
        const x = startX + LABEL_COL_WIDTH + i * dayColWidth;
        doc.rect(x, rowY, dayColWidth, ROW_HEIGHT).stroke();
        const value = formatCellValue(day, item);
        if (value) {
          doc.text(fitText(doc, value, dayColWidth - 6), x + 3, rowY + 9, { width: dayColWidth - 6, align: "center" });
        }
      });

      rowY += ROW_HEIGHT;
    }

    // -- Pied de page ---------------------------------------------------------
    doc.moveDown(1.5).fontSize(9).font("Helvetica");
    doc.text(`${labels.bookTitle} : ${view.bookTitle ?? "—"}`);

    return streamToBuffer(doc);
  }
}

function formatCellValue(day: DiscipleEvaluationView["days"][number], item: (typeof DISCIPLE_EVALUATION_ITEMS)[number]): string {
  const seconds = day.durations[item];
  if (seconds !== undefined) return formatDurationShort(seconds);
  const text = day.texts[item];
  return text ?? "";
}

function formatDurationShort(seconds: number): string {
  if (seconds <= 0) return "";
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h${String(minutes).padStart(2, "0")}` : `${minutes}min`;
}

/** Tronque avec "…" si le texte libre saisi par l'utilisateur déborde de la
 * cellule — seule protection nécessaire, `doc.text` gère déjà le retour à la
 * ligne horizontal mais pas le débordement vertical hors de la cellule. */
function fitText(doc: PDFKit.PDFDocument, text: string, maxWidth: number): string {
  if (doc.widthOfString(text) <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && doc.widthOfString(`${truncated}…`) > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

function streamToBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}
