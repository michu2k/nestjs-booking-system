import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { createApp } from "./utils/create-app";

describe("AuthController (e2e)", () => {
  let app: INestApplication;

  const AUTH_URL = "/api/auth";

  beforeAll(async () => {
    app = await createApp();
  });

  it(`${AUTH_URL}/google (GET)`, () => {
    return request(app.getHttpServer()).get(`${AUTH_URL}/google`).expect(302);
  });

  it(`${AUTH_URL}/google/callback (GET)`, () => {
    return request(app.getHttpServer()).get(`${AUTH_URL}/google/callback`).expect(302);
  });

  it(`${AUTH_URL}/logout (POST)`, () => {
    return request(app.getHttpServer()).post(`${AUTH_URL}/logout`).expect(401);
  });

  afterAll(async () => {
    await app.close();
  });
});
