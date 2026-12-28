import { Injectable } from "@nestjs/common";

import { Prisma, ServiceStatus } from "../prisma/generated/client";
import { PrismaService } from "../prisma/prisma.service";
import { ScheduleService } from "../schedule/schedule.service";
import { ServiceError, ServiceErrorCode } from "../utils/service-error";
import { CreateServiceDto, UpdateServiceDto } from "./service.dto";

@Injectable()
export class ServiceService {
  constructor(
    private prisma: PrismaService,
    private scheduleService: ScheduleService
  ) {}

  async findAllServices(limit?: number, offset?: number, where?: Prisma.ServiceWhereInput) {
    return this.prisma.service.findMany({
      take: limit,
      skip: offset,
      where,
      orderBy: { id: "asc" }
    });
  }

  async findOneService(id: number, where?: Prisma.ServiceWhereInput) {
    const service = await this.prisma.service.findUnique({
      where: { ...where, id }
    });

    if (!service) {
      throw new ServiceError(ServiceErrorCode.NOT_FOUND, "Service not found.");
    }

    return service;
  }

  async createService(data: CreateServiceDto) {
    return this.prisma.$transaction(async (tx) => {
      const service = await tx.service.create({ data });
      const schedule = await this.scheduleService.createSchedule(service.id, tx);

      return { ...service, ServiceSchedule: schedule };
    });
  }

  async updateService(id: number, data: UpdateServiceDto) {
    await this.findOneService(id);

    return this.prisma.service.update({
      where: { id },
      data
    });
  }

  async deleteService(id: number) {
    await this.findOneService(id);

    return this.prisma.service.update({
      where: { id },
      data: { status: ServiceStatus.ARCHIVED },
      select: { id: true }
    });
  }
}
