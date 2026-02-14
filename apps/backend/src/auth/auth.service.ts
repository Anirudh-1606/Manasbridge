import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from './firebase.service';
import { UsersService } from '../users/users.service';
import type { UserDocument } from '../users/schemas/user.schema';
import type { AppConfig } from '../config/configuration';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult {
  user: UserDocument;
  accessToken: string;
  refreshToken: string;
}

interface JwtPayload {
  sub: string;
  phone: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly firebaseService: FirebaseService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  async verifyOtpAndLogin(firebaseIdToken: string): Promise<LoginResult> {
    const decoded = await this.firebaseService.verifyIdToken(firebaseIdToken);
    const user = await this.usersService.findOrCreate(decoded.phone_number);
    const tokens = this.generateTokens(user);

    return {
      user,
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.configService.get('jwt.secret', { infer: true }),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Verify user still exists
    const user = await this.usersService.findById(payload.sub);

    const accessToken = this.jwtService.sign(
      { sub: user._id.toString(), phone: user.phone },
      {
        secret: this.configService.get('jwt.secret', { infer: true }),
        expiresIn: this.configService.get('jwt.expiresIn', { infer: true }),
      },
    );

    return { accessToken };
  }

  private generateTokens(user: UserDocument): AuthTokens {
    const jwtPayload: JwtPayload = {
      sub: user._id.toString(),
      phone: user.phone,
    };

    const accessToken = this.jwtService.sign(jwtPayload, {
      secret: this.configService.get('jwt.secret', { infer: true }),
      expiresIn: this.configService.get('jwt.expiresIn', { infer: true }),
    });

    const refreshToken = this.jwtService.sign(jwtPayload, {
      secret: this.configService.get('jwt.secret', { infer: true }),
      expiresIn: this.configService.get('jwt.refreshExpiresIn', { infer: true }),
    });

    return { accessToken, refreshToken };
  }
}
