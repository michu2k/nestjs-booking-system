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
import { CreateLocationDto, LocationEntity, UpdateLocationDto } from "./location.dto";
import { LocationService } from "./location.service";

@ApiTags("Location")
@Controller("location")
@UseInterceptors(ClassSerializerInterceptor)
export class LocationController {
  constructor(private locationService: LocationService) {}

  /**
   * Get a list of locations
   */
  @Get()
  async findAll(@Query() { limit, offset }: FindAllEntitiesDto) {
    const locations = await this.locationService.findAllLocations(limit, offset);
    return locations.map((location) => new LocationEntity(location));
  }

  /**
   * Get a location with the specified id
   */
  @Get(":id")
  async findOne(@Param("id", ParseIntPipe) id: number) {
    return new LocationEntity(await this.locationService.findOneLocation(id));
  }

  /**
   * Create a new location
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async create(@Body() data: CreateLocationDto) {
    return new LocationEntity(await this.locationService.createLocation(data));
  }

  /**
   * Update a location with the specified id
   */
  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async update(@Param("id", ParseIntPipe) id: number, @Body() data: UpdateLocationDto) {
    return new LocationEntity(await this.locationService.updateLocation(id, data));
  }

  /**
   * Delete a location with the specified id
   */
  @Delete(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  async delete(@Param("id", ParseIntPipe) id: number) {
    return new DeleteEntityResponse(await this.locationService.deleteLocation(id));
  }
}
