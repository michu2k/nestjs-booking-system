import { Test } from "@nestjs/testing";

import { DeleteEntityResponse } from "../dtos/response.dto";
import { DEFAULT_PAGE_LIMIT, FindAllEntitiesDto } from "../prisma/prisma.dto";
import { HIDDEN_SERVICE_STATUSES } from "./service.constants";
import { ServiceController } from "./service.controller";
import { ServiceEntity } from "./service.dto";
import { mockCreateService, mockService, mockUpdateService } from "./service.mocks";
import { ServiceService } from "./service.service";

describe("ServiceController", () => {
  let controller: ServiceController;
  let serviceService: ServiceService;

  const mockServiceService = {
    findAllServices: jest.fn().mockResolvedValue([mockService, mockService]),
    findOneService: jest.fn().mockResolvedValue(mockService),
    createService: jest.fn((data) => Promise.resolve({ ...mockService, ...data })),
    updateService: jest.fn((_, data) => Promise.resolve({ ...mockService, ...data })),
    deleteService: jest.fn().mockResolvedValue({ id: mockService.id })
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        {
          provide: ServiceService,
          useValue: mockServiceService
        }
      ],
      controllers: [ServiceController]
    }).compile();

    controller = moduleRef.get(ServiceController);
    serviceService = moduleRef.get(ServiceService);
  });

  describe("findAllPublic", () => {
    it("should get all services", async () => {
      const result = await controller.findAllPublic(new FindAllEntitiesDto());

      expect(serviceService.findAllServices).toHaveBeenCalledWith(DEFAULT_PAGE_LIMIT, 0, {
        status: { notIn: HIDDEN_SERVICE_STATUSES }
      });
      expect(result).toEqual([mockService, mockService]);
      expect(result[0]).toBeInstanceOf(ServiceEntity);
    });
  });

  describe("findAll", () => {
    it("should get services in any status", async () => {
      const result = await controller.findAll(new FindAllEntitiesDto());

      expect(serviceService.findAllServices).toHaveBeenCalledWith(DEFAULT_PAGE_LIMIT, 0);
      expect(result).toEqual([mockService, mockService]);
      expect(result[0]).toBeInstanceOf(ServiceEntity);
    });
  });

  describe("findOnePublic", () => {
    it("should get a service", async () => {
      const result = await controller.findOnePublic(mockService.id);

      expect(serviceService.findOneService).toHaveBeenCalledWith(mockService.id, {
        status: { notIn: HIDDEN_SERVICE_STATUSES }
      });
      expect(result).toEqual(mockService);
      expect(result).toBeInstanceOf(ServiceEntity);
    });
  });

  describe("findOne", () => {
    it("should get a service in any status", async () => {
      const result = await controller.findOne(mockService.id);

      expect(serviceService.findOneService).toHaveBeenCalledWith(mockService.id);
      expect(result).toEqual(mockService);
      expect(result).toBeInstanceOf(ServiceEntity);
    });
  });

  describe("create", () => {
    it("should create a service", async () => {
      const result = await controller.create(mockCreateService);

      expect(serviceService.createService).toHaveBeenCalledWith(mockCreateService);
      expect(result).toEqual({ ...mockService, ...mockCreateService });
      expect(result).toBeInstanceOf(ServiceEntity);
    });
  });

  describe("update", () => {
    it("should update a service", async () => {
      const result = await controller.update(mockService.id, mockUpdateService);

      expect(serviceService.updateService).toHaveBeenCalledWith(mockService.id, mockUpdateService);
      expect(result).toEqual({ ...mockService, ...mockUpdateService });
      expect(result).toBeInstanceOf(ServiceEntity);
    });
  });

  describe("delete", () => {
    it("should delete a service", async () => {
      const result = await controller.delete(mockService.id);

      expect(serviceService.deleteService).toHaveBeenCalledWith(mockService.id);
      expect(result).toEqual({ id: mockService.id });
      expect(result).toBeInstanceOf(DeleteEntityResponse);
    });
  });
});
