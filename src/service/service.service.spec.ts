import { Test } from "@nestjs/testing";

import { ServiceStatus } from "../prisma/generated/client";
import { PrismaService } from "../prisma/prisma.service";
import { mockSchedule } from "../schedule/schedule.mocks";
import { ScheduleService } from "../schedule/schedule.service";
import { mockCreateService, mockService, mockUpdateService } from "./service.mocks";
import { ServiceService } from "./service.service";

describe("ServiceService", () => {
  let service: ServiceService;
  let prisma: typeof mockPrismaService;
  let scheduleService: typeof mockScheduleService;

  const mockPrismaService = {
    service: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    },
    $transaction: jest.fn()
  };

  const mockScheduleService = {
    createSchedule: jest.fn()
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ServiceService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ScheduleService, useValue: mockScheduleService }
      ]
    }).compile();

    service = moduleRef.get(ServiceService);
    prisma = moduleRef.get(PrismaService) as unknown as typeof mockPrismaService;
    scheduleService = moduleRef.get(ScheduleService) as unknown as typeof mockScheduleService;
  });

  describe("findAllServices", () => {
    it("should get all services", async () => {
      prisma.service.findMany.mockResolvedValue([mockService, mockService]);

      const result = await service.findAllServices();

      expect(prisma.service.findMany).toHaveBeenCalledWith({
        take: undefined,
        skip: undefined,
        where: undefined,
        orderBy: { id: "asc" }
      });
      expect(result).toEqual([mockService, mockService]);
    });

    it("should get services with the specified limit", async () => {
      const limit = 2;
      await service.findAllServices(limit);

      expect(prisma.service.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: limit }));
    });

    it("should get services with the specified offset", async () => {
      const offset = 1;
      await service.findAllServices(undefined, offset);

      expect(prisma.service.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: undefined, skip: offset }));
    });
  });

  describe("findOneService", () => {
    it("should get a service", async () => {
      prisma.service.findUnique.mockResolvedValue(mockService);

      const result = await service.findOneService(mockService.id);

      expect(prisma.service.findUnique).toHaveBeenCalledWith({ where: { id: mockService.id } });
      expect(result).toEqual(mockService);
    });
  });

  describe("createService", () => {
    it("should create a service with a schedule in one transaction", async () => {
      const tx = { service: { create: jest.fn().mockResolvedValue(mockService) } };
      const schedule = [mockSchedule, mockSchedule];

      prisma.$transaction.mockImplementation((cb) => cb(tx));
      scheduleService.createSchedule.mockResolvedValue(schedule);

      const result = await service.createService(mockCreateService);

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(tx.service.create).toHaveBeenCalledWith({ data: mockCreateService });
      expect(scheduleService.createSchedule).toHaveBeenCalledWith(mockService.id, tx);
      expect(result).toEqual({ ...mockService, ServiceSchedule: schedule });
    });

    it("should not create a schedule when creating the service fails", async () => {
      const tx = { service: { create: jest.fn().mockRejectedValue(new Error("Database error")) } };

      prisma.$transaction.mockImplementation((cb) => cb(tx));

      await expect(service.createService(mockCreateService)).rejects.toThrow("Database error");
      expect(scheduleService.createSchedule).not.toHaveBeenCalled();
    });
  });

  describe("updateService", () => {
    it("should update a service", async () => {
      const mockUpdatedService = { ...mockService, ...mockUpdateService };

      prisma.service.findUnique.mockResolvedValue(mockService);
      prisma.service.update.mockResolvedValue(mockUpdatedService);

      const result = await service.updateService(mockService.id, mockUpdateService);

      expect(prisma.service.update).toHaveBeenCalledWith({ where: { id: mockService.id }, data: mockUpdateService });
      expect(result).toEqual(mockUpdatedService);
    });
  });

  describe("deleteService", () => {
    it("should archive a service instead of deleting it", async () => {
      prisma.service.findUnique.mockResolvedValue(mockService);
      prisma.service.update.mockResolvedValue({ id: mockService.id });

      const result = await service.deleteService(mockService.id);

      expect(prisma.service.update).toHaveBeenCalledWith({
        where: { id: mockService.id },
        data: { status: ServiceStatus.ARCHIVED },
        select: { id: true }
      });
      expect(prisma.service.delete).not.toHaveBeenCalled();
      expect(result).toEqual({ id: mockService.id });
    });
  });
});
