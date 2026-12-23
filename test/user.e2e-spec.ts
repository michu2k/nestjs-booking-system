import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { UserRole } from "../src/prisma/generated/client";
import { PrismaService } from "../src/prisma/prisma.service";
import { createApp } from "./utils/create-app";
import { createUser, E2eUser } from "./utils/create-user";

describe("UserController (e2e)", () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let user: E2eUser;

  const USER_URL = "/api/v1/user";

  beforeAll(async () => {
    app = await createApp();
    prismaService = app.get(PrismaService);

    user = await createUser(app, UserRole.ADMIN);
  });

  it(`${USER_URL} (GET)`, () => {
    return request(app.getHttpServer()).get(`${USER_URL}/${user.id}`).set("Cookie", user.cookie).expect(200);
  });

  it(`${USER_URL}/:id (DELETE)`, () => {
    return request(app.getHttpServer()).delete(`${USER_URL}/${user.id}`).set("Cookie", user.cookie).expect(200);
  });

  afterAll(async () => {
    await prismaService.user.deleteMany({ where: { id: user.id } });
    await app.close();
  });
});
