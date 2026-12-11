import { Test } from "@nestjs/testing";

import { PrismaService } from "../prisma/prisma.service";
import { ServiceErrorCode } from "../utils/service-error";
import { CreateScheduleDto, ScheduleEntity, UpdateScheduleDto } from "./schedule.dto";
import { mockSchedule, mockUpdateSchedule } from "./schedule.mocks";
import { ScheduleService } from "./schedule.service";

describe("ScheduleService", () => {
  let service: ScheduleService;
  let prisma: typeof mockPrismaService;

  const mockPrismaService = {
    serviceSchedule: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      createManyAndReturn: jest.fn(),
      update: jest.fn()
    }
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [ScheduleService, { provide: PrismaService, useValue: mockPrismaService }]
    }).compile();

    service = moduleRef.get(ScheduleService);
    prisma = moduleRef.get(PrismaService) as unknown as typeof mockPrismaService;
  });

  describe("findSchedule", () => {
    it("should get a schedule ordered by day", async () => {
      prisma.serviceSchedule.findMany.mockResolvedValue([mockSchedule, mockSchedule]);
      const where = { serviceId: mockSchedule.serviceId };

      const result = await service.findSchedule(where);

      expect(prisma.serviceSchedule.findMany).toHaveBeenCalledWith({ where, orderBy: { day: "asc" } });
      expect(result).toEqual([mockSchedule, mockSchedule]);
    });
  });

  describe("createSchedule", () => {
    it("should create a closed day for each day of the week", async () => {
      prisma.serviceSchedule.createManyAndReturn.mockResolvedValue([mockSchedule, mockSchedule]);

      const result = await service.createSchedule(mockSchedule.serviceId);

      expect(prisma.serviceSchedule.createManyAndReturn).toHaveBeenCalledWith({
        data: [0, 1, 2, 3, 4, 5, 6].map(
          (day): CreateScheduleDto => ({
            day,
            startTime: null,
            endTime: null,
            serviceId: mockSchedule.serviceId
          })
        )
      });
      expect(result).toEqual([mockSchedule, mockSchedule]);
    });
  });

  describe("updateSchedule", () => {
    const closedSchedule: ScheduleEntity = { ...mockSchedule, startTime: null, endTime: null };

    it("should update a schedule", async () => {
      const mockUpdatedSchedule = { ...mockSchedule, ...mockUpdateSchedule };
      prisma.serviceSchedule.findUnique.mockResolvedValue(mockSchedule);
      prisma.serviceSchedule.update.mockResolvedValue(mockUpdatedSchedule);

      const result = await service.updateSchedule(mockSchedule.id, mockUpdateSchedule);

      expect(prisma.serviceSchedule.update).toHaveBeenCalledWith({
        where: { id: mockSchedule.id },
        data: mockUpdateSchedule
      });
      expect(result).toEqual(mockUpdatedSchedule);
    });

    it("should throw NOT_FOUND when the schedule does not exist", async () => {
      prisma.serviceSchedule.findUnique.mockResolvedValue(null);

      await expect(service.updateSchedule(mockSchedule.id, mockUpdateSchedule)).rejects.toMatchObject({
        code: ServiceErrorCode.NOT_FOUND
      });
      expect(prisma.serviceSchedule.update).not.toHaveBeenCalled();
    });

    it("should open a closed day when both times are given", async () => {
      prisma.serviceSchedule.findUnique.mockResolvedValue(closedSchedule);

      const data = { startTime: "09:00", endTime: "17:00" };

      await service.updateSchedule(mockSchedule.id, data);

      expect(prisma.serviceSchedule.update).toHaveBeenCalledWith({ where: { id: mockSchedule.id }, data });
    });

    it("should close an open day when both times are set to null", async () => {
      prisma.serviceSchedule.findUnique.mockResolvedValue(mockSchedule);
      const data: UpdateScheduleDto = { startTime: null, endTime: null };

      await service.updateSchedule(mockSchedule.id, data);

      expect(prisma.serviceSchedule.update).toHaveBeenCalledWith({ where: { id: mockSchedule.id }, data });
    });

    it.each([
      ["start equals end", mockSchedule, { startTime: "16:00" }],
      ["start is after the stored end", mockSchedule, { startTime: "17:00" }],
      ["end is before the stored start", mockSchedule, { endTime: "07:30" }],
      ["start is after end", mockSchedule, { startTime: "18:00", endTime: "09:00" }],
      ["only the start is set on a closed day", closedSchedule, { startTime: "09:00" }],
      ["only the end is cleared", mockSchedule, { endTime: null }]
    ])("should throw error when %s", async (_, stored, data) => {
      prisma.serviceSchedule.findUnique.mockResolvedValue(stored);

      await expect(service.updateSchedule(mockSchedule.id, data)).rejects.toMatchObject({
        code: ServiceErrorCode.BAD_REQUEST
      });
      expect(prisma.serviceSchedule.update).not.toHaveBeenCalled();
    });
  });
});
