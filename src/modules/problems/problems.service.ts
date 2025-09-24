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
import convertSlugToId from '@/helpers/convertSlugToId';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { TestCase } from '@/schemas/test-case.schema';
import { ProblemSubmission } from '@/schemas/problem-submission.schema';

@Injectable()
export class ProblemsService {
  private readonly logger = new Logger(ProblemsService.name);
  private _userId: string;

  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @InjectModel(Problem.name)
    private problemModel: Model<Problem>,
    @InjectModel(TestCase.name)
    private testCaseModel: Model<TestCase>,
    @InjectModel(ProblemSubmission.name)
    private problemSubmissionModel: Model<ProblemSubmission>,
  ) {}

  async findMany(
    reqDto: ListProblemReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    this._userId = userId;
    try {
      const queries: FilterQuery<Problem> = {
        $or: [
          {
            status: StatusProblemEnum.PUBLIC,
          },
        ],
      };

      if (reqDto.q) {
        queries.$or = [
          // { $text: { $search: reqDto.q } },
          { name: { $regex: reqDto.q, $options: 'i' } },
        ];
      }

      if (reqDto.tag) {
        queries.tags = convertSlugToId(reqDto.tag);
      }

      const projection = {
        name: 1,
        slug: 1,
        difficulty: 1,
        status: 1,
        createdBy: 1,
        createdAt: 1,
        updatedAt: 1,
        tags: 1,
      };

      const [entities, metaDto] = await paginate<Problem>(
        this.problemModel,
        reqDto,
        queries,
        {
          skipCount: false,
          takeAll: reqDto.takeAll ?? false,
          projection: reqDto.projection ? projection : undefined,
          sort: {
            name: 1,
          },
          populate: 'tags',
        },
      );

      // find latest status for each problem
      const problems = plainToInstance(
        ProblemResDto,
        entities.map((problem) => problem.toJSON({ flattenObjectIds: true })),
        { enableCircularCheck: true },
      );

      if (reqDto.checkStatus) {
        for (const problem of problems) {
          const latestSubmission = await this.problemSubmissionModel
            .findOne(
              {
                problem: problem._id,
                user: userId,
                isTest: false,
              },
              {},
              { autopopulate: false },
            )
            .sort({ createdAt: -1 });
          problem.latestSubmission = latestSubmission
            ? latestSubmission.status
            : undefined;
        }
      }

      return new OffsetPaginatedDto(problems, metaDto);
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

      const problem = await this.problemModel.findOne({
        _id: id,
        status: StatusProblemEnum.PUBLIC,
      });

      if (!problem) {
        throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
      }

      const samples = await this.testCaseModel
        .find(
          {
            problem: problem._id,
            isSample: true,
          },
          {},
          { autopopulate: false },
        )
        .select('-problem -createdBy -updatedBy -createdAt -updatedAt -__v');

      const latestSubmission = await this.problemSubmissionModel
        .findOne(
          {
            problem: problem._id,
            user: userId,
            isTest: false,
          },
          {},
          { autopopulate: false },
        )
        .sort({ createdAt: -1 });

      return plainToInstance(
        ProblemResDto,
        {
          ...problem.toJSON({ flattenObjectIds: true }),
          samples: samples.map((testCase) => ({
            ...testCase.toJSON({ flattenObjectIds: true }),
          })),
          latestSubmission: latestSubmission
            ? latestSubmission.status
            : undefined,
        },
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
