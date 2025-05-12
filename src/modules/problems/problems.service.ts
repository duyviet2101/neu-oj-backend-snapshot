import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { FilterQuery, HydratedDocument, Model, Types } from 'mongoose';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { plainToInstance } from 'class-transformer';
import { paginate } from '@/utils/offset-pagination';
import {
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';
import { UpdateProblemReqDto } from '@/modules/problems/dto/update-problem.req.dto';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { CreateTestCaseReqDto } from '@/modules/test-cases/dto/create-test-case.req.dto';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';
import { TestCasesService } from '@/modules/test-cases/test-cases.service';
import { ListTestCasesReqDto } from '@/modules/test-cases/dto/list-test-cases.req.dto';
import convertSlugToId from '@/helpers/convertSlugToId';
import { UpdateTestCaseReqDto } from '@/modules/test-cases/dto/update-test-case.req.dto';
import { ensureObjectId } from '@/helpers/ensureObjectId';
import { withDatabaseRetry } from '@/utils/database-retry';
const PERMISSION_CACHE_TTL = 60 * 1000; // 1 minute cache

@Injectable()
export class ProblemsService {
  private readonly logger = new Logger(ProblemsService.name);
  private readonly permissionCache: Map<
    string,
    {
      timestamp: number;
      result: boolean;
    }
  > = new Map();

  constructor(
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
    private readonly testCasesService: TestCasesService,
  ) {}

  /**
   * Check if user is authorized to access a problem
   * Optimized to use MongoDB aggregation for permission checks
   */
  async checkAuthorizedUser(
    problemId: string,
    userId: string,
    role: RoleShareProblemEnum | 'OWNER',
  ): Promise<HydratedDocument<Problem>> {
    // Try to get from cache first
    const cacheKey = `${problemId}:${userId}:${role}`;
    const cached = this.permissionCache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < PERMISSION_CACHE_TTL) {
      if (!cached.result) {
        throw new ForbiddenException('not_authorized');
      }
    }

    try {
      // Use aggregation for efficient permission checking
      const aggregation = await this.problemModel.aggregate([
        {
          $match: {
            _id: ensureObjectId(convertSlugToId(problemId)),
          },
        },
        {
          $project: {
            _id: 1,
            status: 1,
            createdBy: 1,
            name: 1,
            slug: 1,
            description: 1,
            difficulty: 1,
            timeLimit: 1,
            memoryLimit: 1,
            isCreator: { $eq: ['$createdBy', ensureObjectId(userId)] },
            sharedUsers: {
              $filter: {
                input: { $ifNull: ['$sharedWith', []] },
                as: 'shared',
                cond: { $eq: ['$$shared.user', ensureObjectId(userId)] },
              },
            },
          },
        },
      ]);

      if (!aggregation.length) {
        throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
      }

      const problem = aggregation[0];
      let isAuthorized = false;

      if (role === 'OWNER') {
        isAuthorized = problem.isCreator;
      } else if (role === RoleShareProblemEnum.VIEW) {
        isAuthorized =
          problem.status === StatusProblemEnum.PUBLIC ||
          problem.isCreator ||
          problem.sharedUsers.length > 0;
      } else {
        isAuthorized =
          problem.isCreator ||
          problem.sharedUsers.some(
            (item) => item.role === RoleShareProblemEnum.EDIT,
          );
      }

      // Cache the result
      this.permissionCache.set(cacheKey, {
        timestamp: now,
        result: isAuthorized,
      });

      if (!isAuthorized) {
        throw new ForbiddenException('not_authorized');
      }

      // If we need the full problem document, fetch it after confirming permissions
      return await this.problemModel.findById(problemId);
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof ValidationException
      ) {
        throw error;
      }
      this.logger.error(
        `Error checking problem permissions: ${error.message}`,
        error.stack,
      );
      throw new ForbiddenException('not_authorized');
    }
  }

  /**
   * Find problems with pagination
   * Uses optimized querying with projection
   */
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
        ],
      };

      if (reqDto.q) {
        queries.$text = { $search: reqDto.q };
      }

      if (reqDto.published) {
        queries.status = {
          $ne: StatusProblemEnum.DRAFT,
        };
        queries.$or.push({
          status: StatusProblemEnum.PUBLIC,
        });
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

  /**
   * Find a specific problem by slug or ID
   */
  async findOne(slug: string, userId: string): Promise<ProblemResDto> {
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

      await this.checkAuthorizedUser(
        problem._id.toString(),
        userId,
        RoleShareProblemEnum.VIEW,
      );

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

  /**
   * Create a new problem
   */
  async create(
    dto: CreateProblemReqDto,
    creatorId: string,
  ): Promise<ProblemResDto> {
    try {
      const newProblem = new this.problemModel({
        ...dto,
        createdBy: creatorId,
      });

      const savedProblem = await newProblem.save();

      return plainToInstance(
        ProblemResDto,
        savedProblem.toJSON({
          flattenObjectIds: true,
        }),
        {
          enableCircularCheck: true,
        },
      );
    } catch (error) {
      this.logger.error(
        `Error creating problem: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Update a problem
   */
  async update(id: string, dto: UpdateProblemReqDto, updaterId: string) {
    await this.checkAuthorizedUser(id, updaterId, RoleShareProblemEnum.EDIT);

    try {
      const res = await this.problemModel.findOneAndUpdate(
        { _id: id },
        {
          ...dto,
          updatedBy: updaterId,
        },
        {
          new: true,
        },
      );

      return plainToInstance(
        ProblemResDto,
        res.toJSON({
          flattenObjectIds: true,
        }),
        {
          enableCircularCheck: true,
        },
      );
    } catch (error) {
      this.logger.error(
        `Error updating problem: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Delete a problem
   */
  async delete(id: string, userId: string) {
    await this.checkAuthorizedUser(id, userId, 'OWNER');

    try {
      await this.problemModel.findByIdAndDelete(id);
    } catch (error) {
      this.logger.error(
        `Error deleting problem: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Create a test case for a problem
   */
  async createTestCase(
    problemId: string,
    dto: CreateTestCaseReqDto,
    creatorId: string,
  ): Promise<TestCaseResDto> {
    await this.checkAuthorizedUser(
      problemId,
      creatorId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.create(problemId, dto, creatorId);
  }

  /**
   * Create multiple test cases for a problem in batch
   */
  async createTestCaseBatch(
    problemId: string,
    dtos: CreateTestCaseReqDto[],
    creatorId: string,
  ): Promise<TestCaseResDto[]> {
    await this.checkAuthorizedUser(
      problemId,
      creatorId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.createBatch(problemId, dtos, creatorId);
  }

  /**
   * Find test cases for a problem
   */
  async findTestCases(
    problemId: string,
    dto: ListTestCasesReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<TestCaseResDto>> {
    await this.checkAuthorizedUser(
      problemId,
      userId,
      RoleShareProblemEnum.EDIT,
    );

    return await this.testCasesService.findByProblemId(problemId, dto);
  }

  /**
   * Update a test case
   */
  async updateTestCase(
    problemId: string,
    testCaseId: string,
    dto: UpdateTestCaseReqDto,
    userId: string,
  ): Promise<TestCaseResDto> {
    await this.checkAuthorizedUser(
      problemId,
      userId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.update(testCaseId, dto, userId);
  }

  /**
   * Delete a test case
   */
  async deleteTestCase(problemId: string, testCaseId: string, userId: string) {
    await this.checkAuthorizedUser(
      problemId,
      userId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.deleteById(testCaseId);
  }

  /**
   * Delete test cases in batch
   */
  async deleteTestCaseBatch(
    problemId: string,
    testCaseIds: string[],
    userId: string,
  ): Promise<number> {
    await this.checkAuthorizedUser(
      problemId,
      userId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.deleteBatch(testCaseIds);
  }

  /**
   * Clear permission cache for a problem
   */
  clearPermissionCache(problemId: string): void {
    for (const key of this.permissionCache.keys()) {
      if (key.startsWith(`${problemId}:`)) {
        this.permissionCache.delete(key);
      }
    }
  }
}
