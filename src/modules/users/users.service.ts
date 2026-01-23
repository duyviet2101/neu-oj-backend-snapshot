import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '@/schemas/user.schema';
import { Model, Types } from 'mongoose';
import {
  UserResDto,
  UserWithPasswordResDto,
} from '@/modules/users/dto/user.res.dto';
import { plainToInstance } from 'class-transformer';
import { ListUserReqDto } from '@/modules/users/dto/list-user.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { CreateUserReqDto } from './dto/create-user.req.dto';
import _ from 'lodash';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { nanoid } from 'nanoid';
import { LoginTypeEnum } from '@/constants/entity.enum.constant';
import { UpdateUserReqDto } from '@/modules/users/dto/update-user.req.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  // Define user projection to return only necessary fields
  private readonly defaultUserProjection = {
    email: 1,
    name: 1,
    avatar: 1,
    createdAt: 1,
    loginType: 1,
    status: 1,
  };

  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async findOne(email: string): Promise<User | undefined> {
    const res = await this.userModel
      .findOne({
        email,
      })
      .select(this.defaultUserProjection)
      .lean();

    if (!res) {
      throw new ValidationException(ErrorCode.E002);
    }
    return res;
  }

  async findById(id: string): Promise<User | undefined> {
    if (!Types.ObjectId.isValid(id)) {
      return undefined;
    }
    const res = await this.userModel
      .findById(id)
      .select(this.defaultUserProjection)
      .lean();

    if (!res) {
      throw new ValidationException(ErrorCode.E002);
    }
    return res;
  }

  async findMany(dto: ListUserReqDto): Promise<OffsetPaginatedDto<UserResDto>> {
    try {
      const pipeline = [];
      const isEmail = this.isEmail(dto.q);

      // Text search must be first stage if using $text
      if (dto.q && isEmail) {
        pipeline.push({ $match: { email: dto.q } });
      } else if (dto.q) {
        pipeline.push({
          $match: { $text: { $search: dto.q } },
        });

        // Add textScore for sorting
        pipeline.push({
          $addFields: {
            searchScore: { $meta: 'textScore' },
          },
        });

        // Sort by text score
        pipeline.push({ $sort: { searchScore: -1 } });
      } else {
        // Default sorting if no search
        pipeline.push({ $sort: { createdAt: -1 } });
      }

      // Rest of the pipeline stays the same
      pipeline.push({
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [
            { $skip: dto.offset },
            { $limit: dto.limit },
            { $project: this.defaultUserProjection },
          ],
        },
      });

      const [result] = await this.userModel.aggregate(pipeline);
      const total = result.metadata[0]?.total || 0;
      const users = result.data;

      const metaDto = new OffsetPaginationDto(total, dto);
      return new OffsetPaginatedDto(
        plainToInstance(UserResDto, users as any[], {
          enableCircularCheck: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error(`Error finding users: ${error.message}`, error.stack);
      const metaDto = new OffsetPaginationDto(0, dto);
      return new OffsetPaginatedDto([], metaDto);
    }
  }

  private isEmail(query: string): boolean {
    if (!query) return false;
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailPattern.test(query);
  }

  async create(dto: CreateUserReqDto): Promise<UserWithPasswordResDto> {
    const { email, password, name } = dto;

    const isExistUser = await this.userModel.exists({
      email,
    });

    if (!_.isNull(isExistUser)) {
      throw new ValidationException(ErrorCode.E003);
    }

    let passwordSaved = nanoid(8);
    if (password) {
      passwordSaved = password;
    }

    const user = new this.userModel({
      email,
      password: passwordSaved,
      name,
      loginType: LoginTypeEnum.EMAIL,
    });

    await user.save();

    return plainToInstance(
      UserWithPasswordResDto,
      {
        ...user.toJSON(),
        password: passwordSaved,
      },
      {
        enableCircularCheck: true,
      },
    );
  }

  async update(id: string, dto: UpdateUserReqDto): Promise<UserResDto> {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new ValidationException(ErrorCode.E002);
    }

    if (dto.name) {
      user.name = dto.name;
    }
    if (dto.avatar) {
      user.avatar = dto.avatar;
    }
    if (dto.status) {
      user.status = dto.status;
    }
    if (dto.email) {
      user.email = dto.email;
    }
    if (dto.password) {
      user.password = dto.password;
    }

    await user.save();
    return plainToInstance(UserResDto, user, {
      enableCircularCheck: true,
    });
  }

  async delete(id: string): Promise<UserResDto> {
    const user = await this.userModel.findByIdAndDelete(id);
    if (!user) {
      throw new ValidationException(ErrorCode.E002);
    }
    return plainToInstance(UserResDto, user, {
      enableCircularCheck: true,
    });
  }

  async findManyByEmails(emails: string[]): Promise<UserResDto[]> {
    const users = await this.userModel
      .find({
        email: { $in: emails },
      })
      .select(this.defaultUserProjection);
    return plainToInstance(UserResDto, users, {
      enableCircularCheck: true,
    });
  }
}
