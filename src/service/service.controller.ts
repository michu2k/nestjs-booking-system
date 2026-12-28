import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/guards/jwt.guard";
import { Roles } from "../decorators/roles.decorator";
import { DeleteEntityResponse } from "../dtos/response.dto";
import { RolesGuard } from "../guards/roles.guard";
import { UserRole } from "../prisma/generated/client";
import { FindAllEntitiesDto } from "../prisma/prisma.dto";
import { HIDDEN_SERVICE_STATUSES } from "./service.constants";
import { CreateServiceDto, ServiceEntity, UpdateServiceDto } from "./service.dto";
import { ServiceService } from "./service.service";

@ApiTags("Service")
@Controller("service")
@UseInterceptors(ClassSerializerInterceptor)
export class ServiceController {
  constructor(private serviceService: ServiceService) {}

  /**
   * Get a list of services
   */
  @Get()
  async findAllPublic(@Query() { limit, offset }: FindAllEntitiesDto) {
    const services = await this.serviceService.findAllServices(limit, offset, {
      status: { notIn: HIDDEN_SERVICE_STATUSES }
    });
    return services.map((service) => new ServiceEntity(service));
  }

  /**
   * Get a list of services in any status
   */
  @Get("all")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(@Query() { limit, offset }: FindAllEntitiesDto) {
    const services = await this.serviceService.findAllServices(limit, offset);
    return services.map((service) => new ServiceEntity(service));
  }

  /**
   * Get a service with the specified id
   */
  @Get(":id")
  async findOnePublic(@Param("id", ParseIntPipe) id: number) {
    const service = await this.serviceService.findOneService(id, {
      status: { notIn: HIDDEN_SERVICE_STATUSES }
    });

    return new ServiceEntity(service);
  }

  /**
   * Get a service in any status with the specified id
   */
  @Get("all/:id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findOne(@Param("id", ParseIntPipe) id: number) {
    return new ServiceEntity(await this.serviceService.findOneService(id));
  }

  /**
   * Create a new service
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(@Body() data: CreateServiceDto) {
    return new ServiceEntity(await this.serviceService.createService(data));
  }

  /**
   * Update a service with the specified id
   */
  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(@Param("id", ParseIntPipe) id: number, @Body() data: UpdateServiceDto) {
    return new ServiceEntity(await this.serviceService.updateService(id, data));
  }

  /**
   * Delete a service with the specified id
   */
  @Delete(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async delete(@Param("id", ParseIntPipe) id: number) {
    return new DeleteEntityResponse(await this.serviceService.deleteService(id));
  }
}
