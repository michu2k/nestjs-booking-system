import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from "class-validator";

import { Service, ServiceStatus } from "../prisma/generated/client";

export class ServiceEntity implements Service {
  @IsInt()
  id: number;

  @IsString()
  name: string;

  @IsString()
  description: string;

  @Min(1)
  @IsInt()
  price: number;

  @IsDateString({ strict: true, strictSeparator: true })
  createdAt: Date;

  @IsDateString({ strict: true, strictSeparator: true })
  updatedAt: Date;

  @IsEnum(ServiceStatus)
  @ApiProperty({ enum: ServiceStatus })
  status: ServiceStatus;

  @ApiProperty({ type: Number, nullable: true })
  @IsInt()
  @IsOptional()
  locationId: number | null;

  constructor(partial: Partial<ServiceEntity>) {
    Object.assign(this, partial);
  }
}

export class CreateServiceDto extends PickType(ServiceEntity, [
  "name",
  "description",
  "price",
  "locationId"
] as const) {
  @ApiPropertyOptional({ enum: ServiceStatus, default: ServiceStatus.DRAFT })
  @IsEnum(ServiceStatus)
  @IsOptional()
  status?: ServiceStatus;
}

export class UpdateServiceDto extends PartialType(
  PickType(ServiceEntity, ["name", "description", "price", "status", "locationId"] as const)
) {}
