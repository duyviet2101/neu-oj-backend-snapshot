import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '@/schemas/user.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { plainToInstance } from 'class-transformer';
import { ListUserReqDto } from '@/modules/users/dto/list-user.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  // Define user projection to return only necessary fields
  private readonly defaultUserProjection = {
    email: 1,
    name: 1,
    avatar: 1,
    createdAt: 1,
  };

  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async findOne(email: string): Promise<User | undefined> {
    return this.userModel
      .findOne({
        email,
      })
      .select(this.defaultUserProjection)
      .lean();
  }

  async findById(id: string): Promise<User | undefined> {
    if (!Types.ObjectId.isValid(id)) {
      return undefined;
    }
    return this.userModel
      .findById(id)
      .select(this.defaultUserProjection)
      .lean();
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

  async findManyWithCursor(
    cursorId?: string,
    limit = 20,
  ): Promise<{ users: UserResDto[]; nextCursor: string | null }> {
    try {
      const query: FilterQuery<User> = {};

      // If cursor provided, filter users created before the cursor
      if (cursorId && Types.ObjectId.isValid(cursorId)) {
        const cursorUser = await this.userModel.findById(cursorId);
        if (cursorUser) {
          query._id = { $lt: new Types.ObjectId(cursorId) };
        }
      }

      // Fetch one more than requested to determine if there are more results
      const users = await this.userModel
        .find(query)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .select(this.defaultUserProjection)
        .lean();

      // If we got more users than requested limit, return the cursor
      const hasMore = users.length > limit;
      const resultUsers = hasMore ? users.slice(0, limit) : users;
      const nextCursor = hasMore
        ? resultUsers[resultUsers.length - 1]._id.toString()
        : null;

      return {
        users: plainToInstance(UserResDto, resultUsers as any[], {
          enableCircularCheck: true,
        }),
        nextCursor,
      };
    } catch (error) {
      this.logger.error(
        `Error finding users with cursor: ${error.message}`,
        error.stack,
      );
      return { users: [], nextCursor: null };
    }
  }

  private isEmail(query: string): boolean {
    if (!query) return false;
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailPattern.test(query);
  }

  async checkNEUAccount(userId: string): Promise<boolean> {
    const cached = await this.cacheManager.get<boolean>(
      `neu-account-${userId}`,
    );

    if (typeof cached === 'boolean') {
      return cached;
    }

    const user = await this.userModel.findById(userId).select({ email: 1 });
    const res =
      !!user?.email?.endsWith('@st.neu.edu.vn') ||
      !!user?.email?.endsWith('@neu.edu.vn');

    await this.cacheManager.set(`neu-account-${userId}`, res, 24 * 60000); // Cache for 1 day

    return res;
  }
}
