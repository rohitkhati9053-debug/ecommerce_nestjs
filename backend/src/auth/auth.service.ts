import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from '../common/types/auth-user.type';
import { UserDocument } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async signup(dto: SignupDto): Promise<UserDocument> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.users.findByEmailWithSecrets(email);
    if (existing) throw new ConflictException('Email is already registered');
    return this.users.create({ ...dto, email, password: await bcrypt.hash(dto.password, 12) });
  }


  async login(dto: LoginDto): Promise<{ user: UserDocument; tokens: TokenPair }> {
    const user = await this.users.findByEmailWithSecrets(dto.email.trim().toLowerCase());
    if (!user || !(await bcrypt.compare(dto.password, user.password)))
      throw new UnauthorizedException('Invalid email or password');
    return { user, tokens: await this.issueAndStoreTokens(user) };
  }

  async refresh(refreshToken: string | undefined): Promise<TokenPair> {
    if (!refreshToken) throw new UnauthorizedException('Invalid session');
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid session');
    }
    const user = await this.users.findByIdWithRefreshToken(payload.sub);
    if (!user?.refreshTokenHash || !(await bcrypt.compare(refreshToken, user.refreshTokenHash)))
      throw new UnauthorizedException('Invalid session');
    return this.issueAndStoreTokens(user);
  }

  async logout(userId?: string): Promise<void> {
    if (userId) await this.users.setRefreshTokenHash(userId, null);
  }

  async logoutWithToken(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      await this.logout(payload.sub);
    } catch {
      return;
    }
  }

  async getProfile(userId: string): Promise<UserDocument> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException('Invalid session');
    return user;
  }

  private async issueAndStoreTokens(user: UserDocument): Promise<TokenPair> {
    const payload = {
      sub: user.id as string,
      userId: user.id as string,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      }),
      this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
      }),
    ]);
    await this.users.setRefreshTokenHash(user.id as string, await bcrypt.hash(refreshToken, 12));
    return { accessToken, refreshToken };
  }
}
