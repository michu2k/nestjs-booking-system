import { ApiProperty, PartialType, PickType } from "@nestjs/swagger";
import { IsDateString, IsInt, IsString, Matches, Max, Min } from "class-validator";

import { ServiceSchedule } from "../prisma/generated/client";

// 24-hour "HH:mm"
export const TIME_FORMAT = /^([01]\d|2[0-3]):[0-5]\d$/;

const TIME_FORMAT_MESSAGE = "$property must be a time in HH:mm format";

export class ScheduleEntity implements ServiceSchedule {
  @IsInt()
  id: number;

  @IsInt()
  @Min(0)
  @Max(6)
  day: number;

  @ApiProperty({ type: String, nullable: true, example: "09:00" })
  @IsString()
  @Matches(TIME_FORMAT, { message: TIME_FORMAT_MESSAGE })
  startTime: string | null;

  @ApiProperty({ type: String, nullable: true, example: "17:00" })
  @IsString()
  @Matches(TIME_FORMAT, { message: TIME_FORMAT_MESSAGE })
  endTime: string | null;

  @IsInt()
  serviceId: number;

  @IsDateString({ strict: true, strictSeparator: true })
  createdAt: Date;

  @IsDateString({ strict: true, strictSeparator: true })
  updatedAt: Date;

  constructor(partial: Partial<ScheduleEntity>) {
    Object.assign(this, partial);
  }
}

export class CreateScheduleDto extends PickType(ScheduleEntity, [
  "day",
  "startTime",
  "endTime",
  "serviceId"
] as const) {}

export class UpdateScheduleDto extends PartialType(PickType(ScheduleEntity, ["startTime", "endTime"] as const)) {}
