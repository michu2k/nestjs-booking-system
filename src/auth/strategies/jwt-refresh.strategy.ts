import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Request } from "express";
import { ExtractJwt, Strategy } from "passport-jwt";

import { UserEntity } from "../../user/user.dto";
import { UserService } from "../../user/user.service";
import { AUTH_STRATEGY } from "../auth.constants";

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, AUTH_STRATEGY.JWT_REFRESH) {
  constructor(
    protected configService: ConfigService,
    private userService: UserService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([(req: Request) => this.getRefreshTokenCookie(req)]),
      secretOrKey: configService.get("JWT_REFRESH_SECRET"),
      ignoreExpiration: false
    });
  }

  private getRefreshTokenCookie(req: Request) {
    const refreshToken = this.configService.get("REFRESH_TOKEN");
    const cookie = req.cookies[refreshToken];

    if (!cookie) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    return cookie;
  }

  async validate({ sub: id, email }: { sub: number; email: string }) {
    const user = await this.userService.findOneUser({ id, email });

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    return new UserEntity(user);
  }
}
