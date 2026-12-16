import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
  UseInterceptors
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/guards/jwt.guard";
import { Roles } from "../decorators/roles.decorator";
import { RolesGuard } from "../guards/roles.guard";
import { UserRole } from "../prisma/generated/client";
import { ScheduleEntity, UpdateScheduleDto } from "./schedule.dto";
import { ScheduleService } from "./schedule.service";

@ApiTags("Schedule")
@Controller("schedule")
@UseInterceptors(ClassSerializerInterceptor)
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  /**
   * Get a schedule for a service with the specified id
   */
  @Get(":serviceId")
  async findAll(@Param("serviceId", ParseIntPipe) serviceId: number) {
    const schedule = await this.scheduleService.findSchedule({ serviceId });
    return schedule.map((day) => new ScheduleEntity(day));
  }

  /**
   * Update a schedule with the specified id
   */
  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async update(@Param("id", ParseIntPipe) id: number, @Body() data: UpdateScheduleDto) {
    return new ScheduleEntity(await this.scheduleService.updateSchedule(id, data));
  }
}
