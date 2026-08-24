import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "../auth/auth.module";
import { User, UserSchema } from "../users/schemas/user.schema";
import { DiscipleEvaluationsController } from "./disciple-evaluations.controller";
import { DiscipleEvaluationsService } from "./disciple-evaluations.service";
import { EvaluationPdfExportService } from "./export/evaluation-pdf-export.service";
import { DiscipleEvaluation, DiscipleEvaluationSchema } from "./schemas/disciple-evaluation.schema";

@Module({
  imports: [
    AuthModule, // JWT guard
    MongooseModule.forFeature([
      { name: DiscipleEvaluation.name, schema: DiscipleEvaluationSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [DiscipleEvaluationsController],
  providers: [DiscipleEvaluationsService, EvaluationPdfExportService],
})
export class DiscipleEvaluationsModule {}
