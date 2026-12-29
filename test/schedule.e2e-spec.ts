import { INestApplication, ValidationPipe, VersioningType } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { AppModule } from "../src/app.module";
import { ServiceSchedule, ServiceStatus, UserRole } from "../src/prisma/generated/client";
import { PrismaService } from "../src/prisma/prisma.service";
import { ServiceService } from "../src/service/service.service";
import { createUser, E2eUser } from "./utils/create-user";

describe("ScheduleController (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let serviceId: number;
  let locationId: number;
  let schedule: ServiceSchedule;
  let user: E2eUser;
  let manager: E2eUser;
  let admin: E2eUser;

  const SCHEDULE_URL = "/api/v1/schedule";

  const server = () => app.getHttpServer();

  const getSchedule = () => prismaService.serviceSchedule.findUnique({ where: { id: schedule.id } });

  const updateRequest = (currentUser: E2eUser, id = schedule.id) =>
    request(server()).patch(`${SCHEDULE_URL}/${id}`).set("Cookie", currentUser.cookie);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    prismaService = moduleRef.get(PrismaService);

    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.setGlobalPrefix("api");
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
    app.use(cookieParser());

    await app.init();

    user = await createUser(app, UserRole.USER);
    manager = await createUser(app, UserRole.MANAGER);
    admin = await createUser(app, UserRole.ADMIN);

    const location = await prismaService.location.create({
      data: { city: "Warsaw", address: "Schedule e2e address", country: "Poland", timezone: "Europe/Warsaw" }
    });
    locationId = location.id;

    const service = await app.get(ServiceService).createService({
      name: "Schedule e2e service",
      description: "Schedule e2e service",
      price: 100,
      status: ServiceStatus.ACTIVE,
      locationId
    });
    serviceId = service.id;
    schedule = await prismaService.serviceSchedule.findFirst({ where: { serviceId }, orderBy: { day: "asc" } });
  });

  beforeEach(async () => {
    await prismaService.serviceSchedule.update({
      where: { id: schedule.id },
      data: { startTime: "08:00", endTime: "16:00" }
    });
  });

  describe(`${SCHEDULE_URL}/:serviceId (GET)`, () => {
    it("returns the seven days in order without a token", async () => {
      const { body } = await request(server()).get(`${SCHEDULE_URL}/${serviceId}`).expect(200);

      expect(body.map(({ day }: ServiceSchedule) => day)).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(body[0]).toMatchObject({ serviceId, startTime: "08:00", endTime: "16:00" });
      expect(body[1]).toMatchObject({ serviceId, startTime: null, endTime: null });
    });
  });

  describe(`${SCHEDULE_URL}/:id (PATCH)`, () => {
    it("rejects a request without a token", async () => {
      await request(server()).patch(`${SCHEDULE_URL}/${schedule.id}`).send({ startTime: "09:00" }).expect(401);
    });

    it("rejects a regular user", async () => {
      await updateRequest(user).send({ startTime: "09:00" }).expect(403);

      expect((await getSchedule()).startTime).toBe("08:00");
    });

    it("lets a manager and an admin change the hours", async () => {
      await updateRequest(manager).send({ startTime: "09:00" }).expect(200);
      await updateRequest(admin).send({ endTime: "17:00" }).expect(200);

      expect(await getSchedule()).toMatchObject({ startTime: "09:00", endTime: "17:00" });
    });

    it.each([
      ["a time without a leading zero", { startTime: "9:00" }],
      ["an hour out of range", { endTime: "24:00" }],
      ["a start after the stored end", { startTime: "17:00" }],
      ["only one time cleared", { endTime: null }]
    ])("rejects %s", async (_, data) => {
      await updateRequest(admin).send(data).expect(400);

      expect(await getSchedule()).toMatchObject({ startTime: "08:00", endTime: "16:00" });
    });

    it("returns 404 for a schedule that does not exist", async () => {
      await updateRequest(admin, 2147483647).send({ startTime: "09:00" }).expect(404);
    });
  });

  afterAll(async () => {
    await prismaService.user.deleteMany({ where: { id: { in: [user.id, manager.id, admin.id] } } });
    await prismaService.service.deleteMany({ where: { id: serviceId } });
    await prismaService.location.deleteMany({ where: { id: locationId } });

    await app.close();
  });
});
