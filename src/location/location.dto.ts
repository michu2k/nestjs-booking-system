import { ApiProperty, PartialType, PickType } from "@nestjs/swagger";
import {
  IsDateString,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsTimeZone
} from "class-validator";

import { Location } from "../prisma/generated/client";

export class LocationEntity implements Location {
  @IsInt()
  id: number;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsString()
  @IsNotEmpty()
  city: string;

  @IsString()
  @IsNotEmpty()
  country: string;

  @IsNumber()
  @IsLatitude()
  lat: number;

  @IsNumber()
  @IsLongitude()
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

export class UpdateLocationDto extends PartialType(CreateLocationDto, {
  skipNullProperties: false
}) {}
