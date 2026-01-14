import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '@/schemas/user.schema';
import { Model } from 'mongoose';
import { LoginReqDto } from '@/modules/auth/dto/login.req.dto';
import { LoginResDto } from '@/modules/auth/dto/login.res.dto';
import { RegisterReqDto } from '@/modules/auth/dto/register.req.dto';
import { RegisterResDto } from '@/modules/auth/dto/register.res.dto';
import * as _ from 'lodash';
import { ErrorCode } from '@/constants/error-code.constant';
import { ValidationException } from '@/exceptions/validation.exception';
import { verifyPassword } from '@/utils/password.util';
import { plainToInstance } from 'class-transformer';
import { Branded } from '@/common/types/types';
import { ConfigService } from '@nestjs/config';
import { AllConfigType } from '@/config/config.type';
import ms from 'ms';
import { JwtService } from '@nestjs/jwt';
import { RefreshReqDto } from '@/modules/auth/dto/refresh.req.dto';
import { JwtRefreshPayloadType } from '@/modules/auth/types/jwt-refresh-payload.type';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import axios from 'axios';
import { LoginMSReqDto } from '@/modules/auth/dto/login-ms.req.dto';
import {
  AccountStatusEnum,
  LoginTypeEnum,
} from '@/constants/entity.enum.constant';

type Token = Branded<
  {
    accessToken: string;
    refreshToken: string;
    tokenExpires: number;
  },
  'token'
>;

@Injectable()
export class AuthService {
  private readonly TOKEN_CACHE_PREFIX = 'token:';
  private readonly TOKEN_CACHE_TTL = 60000 * 5; // 5 minutes in seconds

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly configService: ConfigService<AllConfigType>,
    private readonly jwtService: JwtService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async login(dto: LoginReqDto): Promise<LoginResDto> {
    const { email, password } = dto;
    const user = await this.userModel
      .findOne({
        email,
        status: AccountStatusEnum.ACTIVE,
      })
      .select('+password');

    if (!user) {
      throw new ValidationException(ErrorCode.E002);
    }

    const isPasswordValid =
      user && (await verifyPassword(password, user.password));

    if (!isPasswordValid) {
      throw new UnauthorizedException();
    }

    const userId = user._id.toString();
    const token = await this.getOrCreateToken(userId);

    return plainToInstance(
      LoginResDto,
      {
        user: {
          ...user.toJSON({ flattenObjectIds: true }),
        },
        ...token,
      },
      { excludeExtraneousValues: true },
    );
  }

  async register(
    dto: RegisterReqDto,
    loginType = LoginTypeEnum.EMAIL,
  ): Promise<RegisterResDto> {
    const { email, password, name } = dto;

    const isExistUser = await this.userModel.exists({
      email,
    });

    if (!_.isNull(isExistUser)) {
      throw new ValidationException(ErrorCode.E003);
    }

    // Using a session would be better for transactions
    const user = new this.userModel({
      email,
      password,
      name,
      loginType: loginType,
    });

    await user.save();

    const userId = user._id.toString();
    const token = await this.getOrCreateToken(userId);

    return plainToInstance(
      RegisterResDto,
      {
        user: {
          ...user.toJSON({ flattenObjectIds: true }),
        },
        ...token,
      },
      { excludeExtraneousValues: true },
    );
  }

  async loginMicrosoft({
    token: msToken,
  }: LoginMSReqDto): Promise<LoginResDto> {
    try {
      const response = await axios.get(`https://graph.microsoft.com/v1.0/me`, {
        headers: {
          Authorization: `Bearer ${msToken}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      const { displayName: name, mail: email } = response.data;

      const user = await this.userModel.findOne({
        email,
      });
      if (!user) {
        return await this.register(
          {
            email,
            name,
            password: 'microsoft-oauth',
          },
          LoginTypeEnum.MICROSOFT,
        );
      } else if (user.status === AccountStatusEnum.INACTIVE) {
        throw new ForbiddenException('account_inactive');
      }
      const userId = user._id.toString();
      const token = await this.getOrCreateToken(userId);

      return plainToInstance(
        LoginResDto,
        {
          user: {
            ...user.toJSON({ flattenObjectIds: true }),
          },
          ...token,
        },
        { excludeExtraneousValues: true },
      );

      return new LoginResDto();
    } catch (error: any) {
      console.error('Error during MS365 login:', error);
      throw new UnauthorizedException('Microsoft login failed');
    }
  }

  async refreshToken(dto: RefreshReqDto): Promise<LoginResDto> {
    const { id } = this.verifyRefreshToken(dto.refreshToken);

    const user = await this.userModel.findById(id).select('_id');

    if (_.isNull(user)) {
      throw new UnauthorizedException();
    }

    // Invalidate old token in cache
    await this.invalidateToken(id);

    // Generate new token
    const token = await this.getOrCreateToken(id);

    return plainToInstance(
      LoginResDto,
      {
        user: {
          ...user.toJSON({ flattenObjectIds: true }),
        },
        ...token,
      },
      { excludeExtraneousValues: true },
    );
  }

  verifyAccessToken(token: string): JwtPayloadType {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.getOrThrow('auth.secret', { infer: true }),
      });
    } catch {
      throw new UnauthorizedException();
    }
  }

  private verifyRefreshToken(token: string): JwtRefreshPayloadType {
    try {
      return this.jwtService.verify(token, {
        secret: this.configService.getOrThrow('auth.refreshSecret', {
          infer: true,
        }),
      });
    } catch {
      throw new UnauthorizedException();
    }
  }

  /**
   * Get token from cache or create a new one
   */
  private async getOrCreateToken(userId: string): Promise<Token> {
    const cacheKey = `${this.TOKEN_CACHE_PREFIX}${userId}`;

    // Try to get from cache first
    const cachedToken = await this.cacheManager.get<Token>(cacheKey);
    if (cachedToken) {
      return cachedToken;
    }

    // Create new token if not in cache
    const token = await this.createToken({ id: userId });

    // Store in cache
    await this.cacheManager.set(cacheKey, token, this.TOKEN_CACHE_TTL);

    return token;
  }

  /**
   * Invalidate user token in cache
   */
  async invalidateToken(userId: string): Promise<void> {
    const cacheKey = `${this.TOKEN_CACHE_PREFIX}${userId}`;
    await this.cacheManager.del(cacheKey);
  }

  /**
   * Create new JWT tokens
   */
  private async createToken(data: { id: string }): Promise<Token> {
    const tokenExpiresIn = this.configService.getOrThrow('auth.expires', {
      infer: true,
    });

    const tokenExpires = Date.now() + ms(tokenExpiresIn);

    const [accessToken, refreshToken] = await Promise.all([
      await this.jwtService.signAsync(
        {
          id: data.id,
        },
        {
          secret: this.configService.getOrThrow('auth.secret', { infer: true }),
          expiresIn: tokenExpiresIn,
        },
      ),
      await this.jwtService.signAsync(
        {
          id: data.id,
        },
        {
          secret: this.configService.getOrThrow('auth.refreshSecret', {
            infer: true,
          }),
          expiresIn: this.configService.getOrThrow('auth.refreshExpires', {
            infer: true,
          }),
        },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenExpires,
    } as Token;
  }
}
