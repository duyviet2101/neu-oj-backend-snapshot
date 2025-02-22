import { Injectable, UnauthorizedException } from '@nestjs/common';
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
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly configService: ConfigService<AllConfigType>,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginReqDto): Promise<LoginResDto> {
    const { email, password } = dto;
    const user = await this.userModel
      .findOne({
        email,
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

    const token = await this.createToken({
      id: user._id.toString(),
    });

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

  async register(dto: RegisterReqDto): Promise<RegisterResDto> {
    const { email, password, name } = dto;

    const isExistUser = await this.userModel.exists({
      email,
    });

    if (!_.isNull(isExistUser)) {
      throw new ValidationException(ErrorCode.E003);
    }

    const user = new this.userModel({
      email,
      password,
      name,
    });

    await user.save();

    const token = await this.createToken({
      id: user._id.toString(),
    });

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

  async refreshToken(dto: RefreshReqDto): Promise<LoginResDto> {
    const { id } = this.verifyRefreshToken(dto.refreshToken);

    const user = await this.userModel.findById(id).select('_id');

    if (_.isNull(user)) {
      throw new UnauthorizedException();
    }

    const token = await this.createToken({
      id: user._id.toString(),
    });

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
