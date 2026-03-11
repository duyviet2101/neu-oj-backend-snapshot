import {
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import {
  AdminList,
  RoleShareProblemEnum,
  StatusProblemEnum,
} from '@/constants/entity.enum.constant';
import { FilterQuery, Model } from 'mongoose';
import { Problem } from '@/schemas/problem.schema';
import { ensureObjectId } from '@/helpers/ensureObjectId';
import convertSlugToId from '@/helpers/convertSlugToId';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { InjectModel } from '@nestjs/mongoose';
import { TestCasesService } from '@/modules/test-cases/test-cases.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  PROBLEM_PERMISSION_CACHE_PREFIX,
  PROBLEM_PERMISSION_CACHE_TTL,
} from '@/constants/cache.constant';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { paginate } from '@/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { withDatabaseRetry } from '@/utils/database-retry';
import { UpdateProblemReqDto } from '@/modules/problems/dto/update-problem.req.dto';
import { CreateTestCaseReqDto } from '@/modules/test-cases/dto/create-test-case.req.dto';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';
import { ListTestCasesReqDto } from '@/modules/test-cases/dto/list-test-cases.req.dto';
import { UpdateTestCaseReqDto } from '@/modules/test-cases/dto/update-test-case.req.dto';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { LANGUAGE_MAP } from '@/constants/language.constant';
import { AdministratorContestsService } from '@/modules/administrator-contests/administrator-contests.service';
import { UsersService } from '@/modules/users/users.service';
import { AIService } from '@/modules/ai/ai.service';

@Injectable()
export class AdministratorProblemsService {
  private readonly logger = new Logger(AdministratorProblemsService.name);

  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
    private readonly testCasesService: TestCasesService,
    private aiService: AIService,
    @Inject(forwardRef(() => AdministratorContestsService))
    private readonly contestsService: AdministratorContestsService,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
  ) {}

  async checkAuthorizedUser(
    problemId: string,
    userId: string,
    role: RoleShareProblemEnum | 'OWNER',
  ) {
    const cacheKey = `${PROBLEM_PERMISSION_CACHE_PREFIX}${problemId}:${userId}:${role}`;
    const cached = await this.cacheManager.get<boolean>(cacheKey);

    if (cached === false) {
      throw new ForbiddenException();
    }

    if (cached === true) {
      return this.problemModel.findById(problemId);
    }

    try {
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
      let allowed = false;

      if (role === 'OWNER') {
        allowed = problem.isCreator;
      } else if (role === RoleShareProblemEnum.VIEW) {
        allowed =
          problem.status === StatusProblemEnum.PUBLIC ||
          problem.isCreator ||
          problem.sharedUsers.length > 0;
      } else {
        allowed =
          problem.isCreator ||
          problem.sharedUsers.some(
            (item) => item.role === RoleShareProblemEnum.EDIT,
          );
      }

      if (AdminList.includes(userId)) {
        allowed = true;
      }

      await this.cacheManager.set(
        cacheKey,
        allowed,
        PROBLEM_PERMISSION_CACHE_TTL,
      );

      if (!allowed) {
        throw new ForbiddenException();
      }

      return;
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
      throw new ForbiddenException();
    }
  }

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
      if (AdminList.includes(userId)) {
        queries.$or.push({ createdBy: { $ne: null } });
      }

      if (reqDto.q) {
        queries.$text = { $search: reqDto.q };
      }

      if (reqDto.tag) {
        const tags = reqDto.tag.split(',').map((tag) => tag.trim());
        queries.tags = { $all: tags };
      }

      if (reqDto.status) {
        queries.status = reqDto.status;
      }

      if (reqDto.published && !reqDto.status) {
        queries.status = {
          $ne: StatusProblemEnum.DRAFT,
        };
        queries.$or.push({
          status: StatusProblemEnum.PUBLIC,
        });
      }

      if (reqDto.difficulty) {
        queries.difficulty = reqDto.difficulty;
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

  async findOne(
    slug: string,
    userId: string,
    isPreview: boolean = true,
  ): Promise<ProblemResDto> {
    try {
      const id = convertSlugToId(slug);

      await this.checkAuthorizedUser(
        id,
        userId,
        isPreview ? RoleShareProblemEnum.VIEW : RoleShareProblemEnum.EDIT,
      );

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

  async create(
    dto: CreateProblemReqDto,
    creatorId: string,
  ): Promise<ProblemResDto> {
    try {
      let languages: { id: number }[];
      if (!dto?.languages || dto?.languages.length === 0) {
        languages = Object.values(LANGUAGE_MAP).map((item) => ({
          id: item.id,
        }));
      } else {
        languages = dto.languages;
      }

      const newProblem = new this.problemModel({
        ...dto,
        languages,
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

  async delete(id: string, userId: string) {
    await this.checkAuthorizedUser(id, userId, 'OWNER');

    try {
      // Check if problem is being used in any contest - dont need anymore, delete cascade in problem.schema
      // const isUsedInContest = await this.contestsService.findByProblem(id);
      // if (isUsedInContest) {
      //   throw new ValidationException(ErrorCode.PROBLEM_USED_IN_CONTEST);
      // }

      await this.problemModel.findByIdAndDelete(id);
    } catch (error) {
      this.logger.error(
        `Error deleting problem: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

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

  async deleteTestCase(problemId: string, testCaseId: string, userId: string) {
    await this.checkAuthorizedUser(
      problemId,
      userId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.deleteById(testCaseId);
  }

  async createTestCasesFromZip(
    problemId: string,
    file: Express.Multer.File,
    creatorId: string,
  ): Promise<TestCaseResDto[]> {
    await this.checkAuthorizedUser(
      problemId,
      creatorId,
      RoleShareProblemEnum.EDIT,
    );

    return this.testCasesService.createTestCasesFromZip(
      problemId,
      file,
      creatorId,
    );
  }

  async aiRefineProblem(
    slug: string,
    prompt: string,
    userId: string,
  ): Promise<ProblemResDto> {
    const id = convertSlugToId(slug);
    await this.checkAuthorizedUser(id, userId, RoleShareProblemEnum.EDIT);

    // 1. Lấy problem hiện tại
    const problem = await this.problemModel.findById(id);
    if (!problem) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    // 2. Build context từ problem hiện tại + history
    const currentProblemContext = JSON.stringify({
      name: problem.name,
      problemStatement: problem.problemStatement,
      inputFormat: problem.inputFormat,
      outputFormat: problem.outputFormat,
      constraints: problem.constraints,
      note: problem.note,
      difficulty: problem.difficulty,
    });

    const history = problem.aiMetadata?.conversationHistory ?? [];

    // 3. Gọi AI — dùng lại reviseFromFeedback có sẵn
    const refined = await this.aiService.refineProblem({
      currentProblem: currentProblemContext,
      conversationHistory: history,
      prompt,
    });

    // 4. Update problem + append history
    const updated = await this.problemModel.findOneAndUpdate(
      { _id: id },
      {
        name: refined.name,
        problemStatement: refined.problemStatement,
        inputFormat: refined.inputFormat,
        outputFormat: refined.outputFormat,
        constraints: refined.constraints,
        note: refined.note || '',
        updatedBy: userId,
        'aiMetadata.conversationHistory': [
          ...history,
          { role: 'user', content: prompt, timestamp: new Date() },
          {
            role: 'assistant',
            content: JSON.stringify(refined),
            timestamp: new Date(),
          },
        ],
      },
      { new: true },
    );

    return plainToInstance(
      ProblemResDto,
      updated.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }
}
