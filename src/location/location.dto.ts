import { ApiProperty, PartialType, PickType } from "@nestjs/swagger";
import { IsDateString, IsInt, IsNumber, IsString, IsTimeZone } from "class-validator";

import { Location } from "../prisma/generated/client";

export class LocationEntity implements Location {
  @IsInt()
  id: number;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  country: string;

  @IsNumber()
  lat: number;

  @IsNumber()
  lng: number;

  @ApiProperty({ example: "Europe/Warsaw" })
  @IsTimeZone()
  timezone: string;

  @IsDateString({ strict: true, strictSeparator: true })
  createdAt: Date;

  @IsDateString({ strict: true, strictSeparator: true })
  updatedAt: Date;

  constructor(partial: Partial<LocationEntity>) {
    Object.assign(this, partial);
  }
}

export class CreateLocationDto extends PickType(LocationEntity, [
  "address",
  "city",
  "country",
  "lat",
  "lng",
  "timezone"
] as const) {}

export class UpdateLocationDto extends PartialType(CreateLocationDto) {}
