import { Test } from "@nestjs/testing";

import { PrismaService } from "../prisma/prisma.service";
import { mockCreateLocation, mockLocation, mockUpdateLocation } from "./location.mocks";
import { LocationService } from "./location.service";

describe("LocationService", () => {
  let service: LocationService;
  let prisma: typeof mockPrismaService;

  const mockPrismaService = {
    location: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    }
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [LocationService, { provide: PrismaService, useValue: mockPrismaService }]
    }).compile();

    service = moduleRef.get(LocationService);
    prisma = moduleRef.get(PrismaService) as unknown as typeof mockPrismaService;
  });

  describe("findAllLocations", () => {
    it("should get all locations", async () => {
      prisma.location.findMany.mockResolvedValue([mockLocation, mockLocation]);
      const result = await service.findAllLocations();

      expect(prisma.location.findMany).toHaveBeenCalledWith({
        take: undefined,
        skip: undefined,
        where: undefined,
        orderBy: { id: "asc" }
      });
      expect(result).toEqual([mockLocation, mockLocation]);
    });

    it("should get locations with the specified limit", async () => {
      const limit = 2;
      await service.findAllLocations(limit);

      expect(prisma.location.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: limit }));
    });

    it("should get locations with the specified offset", async () => {
      const offset = 2;
      await service.findAllLocations(undefined, offset);

      expect(prisma.location.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: undefined, skip: offset }));
    });
  });

  describe("findOneLocation", () => {
    it("should get a location", async () => {
      prisma.location.findUnique.mockResolvedValue(mockLocation);

      const result = await service.findOneLocation(mockLocation.id);

      expect(prisma.location.findUnique).toHaveBeenCalledWith({ where: { id: mockLocation.id } });
      expect(result).toEqual(mockLocation);
    });
  });

  describe("createLocation", () => {
    it("should create a location", async () => {
      const mockCreatedLocation = { ...mockLocation, ...mockCreateLocation };
      prisma.location.create.mockResolvedValue(mockCreatedLocation);

      const result = await service.createLocation(mockCreateLocation);

      expect(prisma.location.create).toHaveBeenCalledWith({ data: mockCreateLocation });
      expect(result).toEqual(mockCreatedLocation);
    });
  });

  describe("updateLocation", () => {
    it("should update a location", async () => {
      const mockUpdatedLocation = { ...mockLocation, ...mockUpdateLocation };
      prisma.location.findUnique.mockResolvedValue(mockLocation);
      prisma.location.update.mockResolvedValue(mockUpdatedLocation);

      const result = await service.updateLocation(mockLocation.id, mockUpdateLocation);

      expect(prisma.location.update).toHaveBeenCalledWith({ where: { id: mockLocation.id }, data: mockUpdateLocation });
      expect(result).toEqual(mockUpdatedLocation);
    });
  });

  describe("deleteLocation", () => {
    it("should delete a location", async () => {
      prisma.location.findUnique.mockResolvedValue(mockLocation);
      prisma.location.delete.mockResolvedValue({ id: mockLocation.id });

      const result = await service.deleteLocation(mockLocation.id);

      expect(prisma.location.delete).toHaveBeenCalledWith({ where: { id: mockLocation.id }, select: { id: true } });
      expect(result).toEqual({ id: mockLocation.id });
    });
  });
});
