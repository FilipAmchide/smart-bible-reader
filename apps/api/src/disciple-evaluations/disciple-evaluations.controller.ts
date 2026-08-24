import { Body, Controller, Get, Param, Patch, Res, StreamableFile, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { JwtPayload } from "../auth/types/jwt-payload.type";
import { DiscipleEvaluationsService } from "./disciple-evaluations.service";
import { UpdateEvaluationDayDto } from "./dto/update-day.dto";
import { UpdateEvaluationWeekNotesDto } from "./dto/update-week-notes.dto";
import { EvaluationPdfExportService } from "./export/evaluation-pdf-export.service";

@Controller("disciple-evaluations")
@UseGuards(JwtAuthGuard)
export class DiscipleEvaluationsController {
  constructor(
    private readonly evaluationsService: DiscipleEvaluationsService,
    private readonly pdfExportService: EvaluationPdfExportService,
  ) {}

  @Get("current")
  getCurrentWeek(@CurrentUser() user: JwtPayload) {
    return this.evaluationsService.getOrCreateCurrentWeek(user.sub);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.evaluationsService.findAllForUser(user.sub);
  }

  @Get(":weekStartDate")
  findOne(@CurrentUser() user: JwtPayload, @Param("weekStartDate") weekStartDate: string) {
    return this.evaluationsService.findOne(user.sub, weekStartDate);
  }

  @Patch(":weekStartDate")
  updateWeekNotes(
    @CurrentUser() user: JwtPayload,
    @Param("weekStartDate") weekStartDate: string,
    @Body() dto: UpdateEvaluationWeekNotesDto,
  ) {
    return this.evaluationsService.updateWeekNotes(user.sub, weekStartDate, dto);
  }

  @Patch(":weekStartDate/days/:date")
  updateDay(
    @CurrentUser() user: JwtPayload,
    @Param("weekStartDate") weekStartDate: string,
    @Param("date") date: string,
    @Body() dto: UpdateEvaluationDayDto,
  ) {
    return this.evaluationsService.updateDay(user.sub, weekStartDate, date, dto);
  }

  @Get(":weekStartDate/export/pdf")
  async exportPdf(
    @CurrentUser() user: JwtPayload,
    @Param("weekStartDate") weekStartDate: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { view, language } = await this.evaluationsService.findOneForExport(user.sub, weekStartDate);
    const buffer = await this.pdfExportService.build(view, language);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="fiche-evaluation-${weekStartDate}.pdf"`,
    });
    return new StreamableFile(buffer);
  }
}
