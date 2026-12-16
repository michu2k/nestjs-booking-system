import { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "crypto";

import { User, UserRole } from "../../src/prisma/generated/client";
import { PrismaService } from "../../src/prisma/prisma.service";

export type E2eUser = User & { cookie: string };

export async function createUser(app: INestApplication, role: UserRole): Promise<E2eUser> {
  const configService = app.get(ConfigService);
  const jwtService = new JwtService({ secret: configService.get("JWT_SECRET") });

  const user = await app.get(PrismaService).user.create({
    data: { name: `E2e ${role}`, role, email: `e2e-${randomUUID()}@example.com` }
  });
  const token = await jwtService.signAsync({ sub: user.id, email: user.email });

  return { ...user, cookie: `${configService.get("ACCESS_TOKEN")}=${token}` };
}
