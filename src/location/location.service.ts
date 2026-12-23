import { Injectable } from "@nestjs/common";

import { Prisma } from "../prisma/generated/client";
import { PrismaService } from "../prisma/prisma.service";
import { ServiceError, ServiceErrorCode } from "../utils/service-error";
import { CreateLocationDto, UpdateLocationDto } from "./location.dto";

@Injectable()
export class LocationService {
  constructor(private prisma: PrismaService) {}

  async findAllLocations(limit?: number, offset?: number, where?: Prisma.LocationWhereInput) {
    return this.prisma.location.findMany({
      take: limit,
      skip: offset,
      where,
      orderBy: { id: "asc" }
    });
  }

  async findOneLocation(id: number, where?: Prisma.LocationWhereInput) {
    const location = await this.prisma.location.findUnique({
      where: { ...where, id }
    });

    if (!location) {
      throw new ServiceError(ServiceErrorCode.NOT_FOUND, "Location not found.");
    }

    return location;
  }

  async createLocation(data: CreateLocationDto) {
    return this.prisma.location.create({ data });
  }

  async updateLocation(id: number, data: UpdateLocationDto) {
    await this.findOneLocation(id);

    return this.prisma.location.update({
      where: { id },
      data
    });
  }

  async deleteLocation(id: number) {
    await this.findOneLocation(id);

    return this.prisma.location.delete({
      where: { id },
      select: { id: true }
    });
  }
}
