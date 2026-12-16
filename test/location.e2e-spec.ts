import { ExecutionContext, INestApplication, ValidationPipe, VersioningType } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import { Request } from "express";
import request from "supertest";

import { AppModule } from "../src/app.module";
import { JwtAuthGuard } from "../src/auth/guards/jwt.guard";
import { CreateLocationDto, UpdateLocationDto } from "../src/location/location.dto";
import { mockAdmin } from "../src/user/user.mocks";

describe("LocationController (e2e)", () => {
  let app: INestApplication;
  let locationId: number;

  const LOCATION_URL = "/api/v1/location";

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context.switchToHttp().getRequest<Request>();
          req.user = mockAdmin;
          return true;
        }
      })
      .compile();

    app = moduleRef.createNestApplication();

    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.setGlobalPrefix("api");
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
    app.use(cookieParser());

    await app.init();
  });

  it(`${LOCATION_URL} (GET)`, () => {
    return request(app.getHttpServer()).get(LOCATION_URL).expect(200);
  });

  it(`${LOCATION_URL} (POST)`, async () => {
    const createLocationDto: CreateLocationDto = {
      address: "934 Koelpin Oval",
      city: "Silver Spring",
      country: "Norway",
      lat: 0,
      lng: 0,
      timezone: "Europe/Warsaw"
    };

    const { body } = await request(app.getHttpServer()).post(LOCATION_URL).send(createLocationDto).expect(201);
    expect(body.timezone).toBe(createLocationDto.timezone);
    // Save the locationId for the next tests
    locationId = body.id;
  });

  it(`${LOCATION_URL}/:id (GET)`, () => {
    return request(app.getHttpServer()).get(`${LOCATION_URL}/${locationId}`).expect(200);
  });

  it(`${LOCATION_URL}/:id (PATCH)`, () => {
    const updateLocationDto: UpdateLocationDto = {
      city: "London"
    };

    return request(app.getHttpServer()).patch(`${LOCATION_URL}/${locationId}`).send(updateLocationDto).expect(200);
  });

  it(`${LOCATION_URL}/:id (DELETE)`, () => {
    return request(app.getHttpServer()).delete(`${LOCATION_URL}/${locationId}`).expect(200);
  });

  afterAll(async () => {
    await app.close();
  });
});
