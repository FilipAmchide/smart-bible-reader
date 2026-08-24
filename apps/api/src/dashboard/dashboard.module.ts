import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "../auth/auth.module";
import { DiscipleEvaluation, DiscipleEvaluationSchema } from "../disciple-evaluations/schemas/disciple-evaluation.schema";
import { ReadingLog, ReadingLogSchema } from "../reading-plans/schemas/reading-log.schema";
import { ReadingPlan, ReadingPlanSchema } from "../reading-plans/schemas/reading-plan.schema";
import { User, UserSchema } from "../users/schemas/user.schema";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: ReadingPlan.name, schema: ReadingPlanSchema },
      { name: ReadingLog.name, schema: ReadingLogSchema },
      { name: User.name, schema: UserSchema },
      { name: DiscipleEvaluation.name, schema: DiscipleEvaluationSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
