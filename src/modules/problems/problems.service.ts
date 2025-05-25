import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { FilterQuery, Model } from 'mongoose';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { plainToInstance } from 'class-transformer';
import { paginate } from '@/utils/offset-pagination';
import { StatusProblemEnum } from '@/constants/entity.enum.constant';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { TestCasesService } from '@/modules/test-cases/test-cases.service';
import convertSlugToId from '@/helpers/convertSlugToId';
import { withDatabaseRetry } from '@/utils/database-retry';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class ProblemsService {
  private readonly logger = new Logger(ProblemsService.name);
  private _userId: string;

  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @InjectModel(Problem.name)
    private problemModel: Model<Problem>,
    private readonly testCasesService: TestCasesService,
  ) {}

  async findMany(
    reqDto: ListProblemReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    try {
      const queries: FilterQuery<Problem> = {
        $or: [
          {
            'sharedWith.user': userId,
          },
          {
            createdBy: userId,
          },
          {
            status: StatusProblemEnum.PUBLIC,
          },
        ],
        status: {
          $ne: StatusProblemEnum.DRAFT,
        },
      };

      if (reqDto.q) {
        queries.$text = { $search: reqDto.q };
      }

      const projection = {
        name: 1,
        slug: 1,
        difficulty: 1,
        status: 1,
        createdBy: 1,
        createdAt: 1,
        updatedAt: 1,
      };

      const [entities, metaDto] = await paginate<Problem>(
        this.problemModel,
        reqDto,
        queries,
        {
          skipCount: false,
          takeAll: false,
          projection,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(
          ProblemResDto,
          entities.map((problem) => problem.toJSON({ flattenObjectIds: true })),
          { enableCircularCheck: true },
        ),
        metaDto,
      );
    } catch (error) {
      this.logger.error(
        `Error finding problems: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findOne(slug: string, userId: string): Promise<ProblemResDto> {
    this._userId = userId;
    try {
      const id = convertSlugToId(slug);

      const problem = await withDatabaseRetry(
        () => this.problemModel.findById(id).exec(),
        3,
        this.logger,
        `finding problem ${id}`,
      );

      if (!problem) {
        throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
      }

      return plainToInstance(
        ProblemResDto,
        problem.toJSON({ flattenObjectIds: true }),
        {
          enableCircularCheck: true,
        },
      );
    } catch (error) {
      this.logger.error(`Error in findOne: ${error.message}`, error.stack);
      throw error;
    }
  }
}
