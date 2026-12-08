import { Injectable } from "@nestjs/common";

import { Prisma } from "../prisma/generated/client";
import { PrismaService } from "../prisma/prisma.service";
import { ServiceError, ServiceErrorCode } from "../utils/service-error";
import { CreateScheduleDto, UpdateScheduleDto } from "./schedule.dto";

@Injectable()
export class ScheduleService {
  constructor(private prisma: PrismaService) {}

  private buildScheduleData(serviceId: number) {
    return new Array(7).fill(null).map(
      (_, index): CreateScheduleDto => ({
        day: index,
        startTime: null,
        endTime: null,
        serviceId
      })
    );
  }

  async findSchedule(where: Prisma.ServiceScheduleWhereInput) {
    return this.prisma.serviceSchedule.findMany({
      where,
      orderBy: { day: "asc" }
    });
  }

  async createSchedule(serviceId: number, tx?: Prisma.TransactionClient) {
    return (tx ?? this.prisma).serviceSchedule.createManyAndReturn({
      data: this.buildScheduleData(serviceId)
    });
  }

  async updateSchedule(id: number, data: UpdateScheduleDto) {
    const schedule = await this.prisma.serviceSchedule.findUnique({ where: { id } });

    if (!schedule) {
      throw new ServiceError(ServiceErrorCode.NOT_FOUND, "Schedule not found.");
    }

    const { startTime = schedule.startTime, endTime = schedule.endTime } = data;

    this.validateTimeRange(startTime, endTime);

    return this.prisma.serviceSchedule.update({
      where: { id },
      data
    });
  }

  private validateTimeRange(startTime: string | null, endTime: string | null) {
    if (startTime === null && endTime === null) {
      return;
    }

    if (startTime === null || endTime === null) {
      throw new ServiceError(
        ServiceErrorCode.BAD_REQUEST,
        "Start and end time must both be set, or both be null for a closed day."
      );
    }

    if (startTime >= endTime) {
      throw new ServiceError(ServiceErrorCode.BAD_REQUEST, "Start time must be before end time.");
    }
  }
}
