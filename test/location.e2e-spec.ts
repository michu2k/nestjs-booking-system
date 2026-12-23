import { INestApplication, ValidationPipe, VersioningType } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { AppModule } from "../src/app.module";
import { CreateLocationDto, UpdateLocationDto } from "../src/location/location.dto";
import { UserRole } from "../src/prisma/generated/client";
import { PrismaService } from "../src/prisma/prisma.service";
import { createUser, E2eUser } from "./utils/create-user";

describe("LocationController (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let locationId: number;
  let user: E2eUser;
  let manager: E2eUser;
  let admin: E2eUser;

  const LOCATION_URL = "/api/v1/location";

  const createLocationData: CreateLocationDto = {
    address: "934 Koelpin Oval",
    city: "Silver Spring",
    country: "Norway",
    lat: 52.2297,
    lng: 21.0122,
    timezone: "Europe/Warsaw"
  };

  const server = () => app.getHttpServer();

  const getLocation = (id = locationId) => prismaService.location.findUnique({ where: { id } });

  const createRequest = (currentUser: E2eUser) =>
    request(server()).post(LOCATION_URL).set("Cookie", currentUser.cookie);

  const findAllRequest = () => request(server()).get(LOCATION_URL);

  const findOneRequest = () => request(server()).get(`${LOCATION_URL}/${locationId}`);

  const updateRequest = (currentUser: E2eUser, id = locationId) =>
    request(server()).patch(`${LOCATION_URL}/${id}`).set("Cookie", currentUser.cookie);

  const deleteRequest = (currentUser: E2eUser, id = locationId) =>
    request(server()).delete(`${LOCATION_URL}/${id}`).set("Cookie", currentUser.cookie);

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
  });

  describe(`${LOCATION_URL} (POST)`, () => {
    it("rejects a regular user", async () => {
      await createRequest(user).send(createLocationData).expect(403);
    });

    it("lets a manager create a location", async () => {
      const { body } = await createRequest(manager).send(createLocationData).expect(201);
      const location = await getLocation(body.id);

      expect(location).toMatchObject(createLocationData);

      // Save the locationId for the next tests
      locationId = body.id;
    });

    it("rejects an invalid body", async () => {
      const invalidLocationData: CreateLocationDto = { ...createLocationData, lat: 91 };

      await createRequest(manager).send(invalidLocationData).expect(400);
    });
  });

  describe(`${LOCATION_URL} (GET)`, () => {
    it("returns the locations", async () => {
      const { body } = await findAllRequest().expect(200);
      const locationIds = body.map(({ id }: { id: number }) => id);

      expect(locationIds).toContain(locationId);
    });
  });

  describe(`${LOCATION_URL}/:id (GET)`, () => {
    it("returns the specific location", async () => {
      const { body } = await findOneRequest().expect(200);

      expect(body.id).toBe(locationId);
    });
  });

  describe(`${LOCATION_URL}/:id (PATCH)`, () => {
    it("lets a manager update the location", async () => {
      const updateLocationData: UpdateLocationDto = { city: "London" };
      await updateRequest(manager).send(updateLocationData).expect(200);
      const location = await getLocation();

      expect(location.city).toBe("London");
      expect(location.address).toBe(createLocationData.address);
    });

    it("rejects an update from a regular user", async () => {
      await updateRequest(user).send({ city: "Paris" }).expect(403);
      const location = await getLocation();

      expect(location.city).toBe("London");
    });

    it("rejects a null city", async () => {
      await updateRequest(admin).send({ city: null }).expect(400);
      const location = await getLocation();

      expect(location.city).toBe("London");
    });

    it("rejects a latitude out of range", async () => {
      await updateRequest(admin).send({ lat: -99 }).expect(400);
      const location = await getLocation();

      expect(location.lat).toBe(createLocationData.lat);
    });
  });

  describe(`${LOCATION_URL}/:id (DELETE)`, () => {
    it("rejects a regular user from deleting the location", async () => {
      await deleteRequest(user).expect(403);
    });

    it("lets an admin delete the location", async () => {
      const { body } = await deleteRequest(admin).expect(200);
      const location = await getLocation();

      expect(body.id).toBe(locationId);
      expect(location).toBeNull();
    });
  });

  afterAll(async () => {
    await prismaService.user.deleteMany({ where: { id: { in: [user.id, manager.id, admin.id] } } });
    await prismaService.location.deleteMany({ where: { id: locationId } });

    await app.close();
  });
});
