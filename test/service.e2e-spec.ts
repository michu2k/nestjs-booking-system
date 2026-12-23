import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { ServiceStatus, UserRole } from "../src/prisma/generated/client";
import { PrismaService } from "../src/prisma/prisma.service";
import { CreateServiceDto, UpdateServiceDto } from "../src/service/service.dto";
import { createApp } from "./utils/create-app";
import { createUser, E2eUser } from "./utils/create-user";

describe("ServiceController (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let serviceId: number;
  let admin: E2eUser;

  const SERVICE_URL = "/api/v1/service";

  beforeAll(async () => {
    app = await createApp();
    prismaService = app.get(PrismaService);

    admin = await createUser(app, UserRole.ADMIN);
  });

  it(`${SERVICE_URL} (GET)`, () => {
    return request(app.getHttpServer()).get(SERVICE_URL).expect(200);
  });

  it(`${SERVICE_URL} (POST)`, async () => {
    const locationId = (await prismaService.location.findFirst()).id;

    const createServiceDto: CreateServiceDto = {
      name: "Service name",
      description: "Service description",
      price: 19,
      status: ServiceStatus.ACTIVE,
      locationId
    };

    const { body } = await request(app.getHttpServer())
      .post(SERVICE_URL)
      .set("Cookie", admin.cookie)
      .send(createServiceDto)
      .expect(201);
    // Save the serviceId for the next tests
    serviceId = body.id;
  });

  it(`${SERVICE_URL}/:id (GET)`, () => {
    return request(app.getHttpServer()).get(`${SERVICE_URL}/${serviceId}`).expect(200);
  });

  it(`${SERVICE_URL}/:id (PATCH)`, () => {
    const updateServiceDto: UpdateServiceDto = {
      description: "Updated service description"
    };

    return request(app.getHttpServer())
      .patch(`${SERVICE_URL}/${serviceId}`)
      .set("Cookie", admin.cookie)
      .send(updateServiceDto)
      .expect(200);
  });

  it(`${SERVICE_URL}/:id (DELETE)`, () => {
    return request(app.getHttpServer()).delete(`${SERVICE_URL}/${serviceId}`).set("Cookie", admin.cookie).expect(200);
  });

  afterAll(async () => {
    await prismaService.user.deleteMany({ where: { id: admin.id } });
    await app.close();
  });
});
