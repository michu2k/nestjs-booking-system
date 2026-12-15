import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module";
import { ScheduleModule } from "../schedule/schedule.module";
import { ServiceController } from "./service.controller";
import { ServiceService } from "./service.service";

@Module({
  imports: [PrismaModule, ScheduleModule],
  providers: [ServiceService],
  controllers: [ServiceController],
  exports: [ServiceService]
})
export class ServiceModule {}
