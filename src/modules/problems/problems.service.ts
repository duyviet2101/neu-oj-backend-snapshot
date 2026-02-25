import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem, ProblemDocument } from '@/schemas/problem.schema';
import { FilterQuery, Model } from 'mongoose';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { ProblemPaginatedDto } from '@/modules/problems/dto/problem-paginated.dto';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { plainToInstance } from 'class-transformer';
import { paginate } from '@/utils/offset-pagination';
import { Tag, TagDocument } from '@/schemas/tag.schema';
import {
  StatusProblemEnum,
  StatusSubmissionEnum,
} from '@/constants/entity.enum.constant';
import { Order } from '@/constants/app.constant';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import convertSlugToId from '@/helpers/convertSlugToId';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { TestCase } from '@/schemas/test-case.schema';
import { ProblemSubmission } from '@/schemas/problem-submission.schema';
import { AIService } from '@/modules/ai/ai.service';
import { LANGUAGE_MAP } from '@/constants/language.constant';
import { AIProblemResponse } from './interfaces/ai-problem-response.interface';

@Injectable()
export class ProblemsService {
  private readonly logger = new Logger(ProblemsService.name);
  private _userId: string;
  private CACHE_TTL = 10000; // 10 seconds

  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @InjectModel(Problem.name)
    private problemModel: Model<Problem>,
    @InjectModel(TestCase.name)
    private testCaseModel: Model<TestCase>,
    @InjectModel(ProblemSubmission.name)
    private problemSubmissionModel: Model<ProblemSubmission>,
    @InjectModel(Tag.name) private tagModel: Model<TagDocument>,
    private aiService: AIService,
  ) {}

  async findMany(
    reqDto: ListProblemReqDto,
    userId: string,
  ): Promise<ProblemPaginatedDto> {
    const cacheKey = `problems:${JSON.stringify(reqDto)}:user:${userId}`;

    const cached = await this.cacheManager.get<ProblemPaginatedDto>(cacheKey);

    if (cached) {
      return cached;
    }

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

      // Filter by difficulty
      if (reqDto.difficulty) {
        // problem with not difficulty => easy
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
        tags: 1,
      };

      // Determine sort configuration
      let sortConfig: any = { createdAt: -1 }; // Default sort
      if (reqDto.sortBy) {
        const orderValue = reqDto.order === Order.DESC ? -1 : 1;

        switch (reqDto.sortBy) {
          case 'name':
            sortConfig = { name: orderValue };
            break;
          case 'difficulty':
            if (reqDto.order === Order.DESC) {
              sortConfig = { difficulty: -1 };
            } else {
              sortConfig = { difficulty: 1 };
            }
            break;
          case 'isSolved':
            // For isSolved, we'll need to handle this after getting the data
            sortConfig = { createdAt: orderValue }; // Temporary sort, will be handled later
            break;
        }
      }

      const [entities, metaDto] = await paginate<Problem>(
        this.problemModel,
        reqDto,
        queries,
        {
          skipCount: false,
          takeAll: reqDto.takeAll ?? false,
          projection: reqDto.projection ? projection : undefined,
          sort: sortConfig,
          populate: 'tags',
        },
      );

      const problems = plainToInstance(
        ProblemResDto,
        entities.map((problem) => problem.toJSON({ flattenObjectIds: true })),
        { enableCircularCheck: true },
      );

      // find latest status for each problem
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

      // Handle sorting by isSolved if needed
      if (reqDto.sortBy === 'isSolved') {
        // Get solved problems for this user
        const solvedProblemIds = await this.getUserSolvedProblemIds(
          userId,
          problems.map((p) => p._id.toString()),
        );

        // Add isSolved property and sort
        problems.forEach((problem) => {
          (problem as any).isSolved = solvedProblemIds.has(
            problem._id.toString(),
          );
        });

        // Sort by isSolved status
        const orderMultiplier = reqDto.order === Order.DESC ? -1 : 1;
        problems.sort((a, b) => {
          const aValue = (a as any).isSolved ? 1 : 0;
          const bValue = (b as any).isSolved ? 1 : 0;
          return (aValue - bValue) * orderMultiplier;
        });
      }

      // calculate and update AC percentage for all problems if needed
      if (reqDto.includeACPercent) {
        const problemIds = problems.map((p) => p._id.toString());
        await this.updateProblemsACStats(problemIds, problems);
      }

      // calculate solved count for the user (based on filtered problems, not paginated)
      const solvedCount = await this.calculateUserSolvedCount(userId, queries);

      const res = new ProblemPaginatedDto(problems, metaDto, solvedCount);

      this.cacheManager.set(cacheKey, res, this.CACHE_TTL);

      return res;
    } catch (error) {
      this.logger.error(
        `Error finding problems: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Cập nhật AC stats cho nhiều problems và response
   * @param problemIds Mảng các ID của problems
   * @param problems Mảng problems response để cập nhật
   */
  private async updateProblemsACStats(
    problemIds: string[],
    problems: ProblemResDto[],
  ): Promise<void> {
    try {
      if (problemIds.length === 0) {
        return;
      }

      // Sử dụng aggregation để tính toán hiệu quả
      const objectIds = problemIds.map(
        (id) => new this.problemModel.base.Types.ObjectId(id),
      );

      // Tính tổng số submissions cho tất cả problems
      const totalSubmissionsAggregation =
        await this.problemSubmissionModel.aggregate([
          {
            $match: {
              problem: { $in: objectIds },
              isTest: false,
            },
          },
          {
            $group: {
              _id: '$problem',
              totalCount: { $sum: 1 },
            },
          },
        ]);

      // Tính số submissions được Accepted cho tất cả problems
      const acceptedSubmissionsAggregation =
        await this.problemSubmissionModel.aggregate([
          {
            $match: {
              problem: { $in: objectIds },
              isTest: false,
              status: StatusSubmissionEnum.Accepted,
            },
          },
          {
            $group: {
              _id: '$problem',
              acceptedCount: { $sum: 1 },
            },
          },
        ]);

      // Tạo maps để tra cứu nhanh
      const totalSubmissionsMap = new Map<string, number>();
      totalSubmissionsAggregation.forEach((item) => {
        totalSubmissionsMap.set(item._id.toString(), item.totalCount);
      });

      const acceptedSubmissionsMap = new Map<string, number>();
      acceptedSubmissionsAggregation.forEach((item) => {
        acceptedSubmissionsMap.set(item._id.toString(), item.acceptedCount);
      });

      // Chuẩn bị bulk operations để cập nhật database
      const bulkOps = [];

      problems.forEach((problem) => {
        const problemId = problem._id.toString();
        const totalCount = totalSubmissionsMap.get(problemId) || 0;
        const acceptedCount = acceptedSubmissionsMap.get(problemId) || 0;

        const acPercent =
          totalCount === 0
            ? 0
            : Math.round((acceptedCount / totalCount) * 10000) / 100;

        // Cập nhật trong response
        problem.ACPercent = acPercent;
        problem.ACCount = acceptedCount;
        problem.totalSubmissions = totalCount;

        // Thêm vào bulk operation để cập nhật database
        bulkOps.push({
          updateOne: {
            filter: { _id: problemId },
            update: {
              $set: {
                ACPercent: acPercent,
                ACCount: acceptedCount,
                totalSubmissions: totalCount,
              },
            },
          },
        });
      });

      // Thực hiện bulk update vào database
      if (bulkOps.length > 0) {
        await this.problemModel.bulkWrite(bulkOps);
        this.logger.debug(`Updated AC stats for ${bulkOps.length} problems`);
      }
    } catch (error) {
      this.logger.error(
        `Error updating problems AC stats: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Tính số lượng problems mà user đã giải được (có ít nhất 1 submission Accepted)
   * trong các problems đã được filter
   * @param userId ID của user
   * @param problemQueries Filter queries để giới hạn problems
   * @returns Số lượng problems đã solved
   */
  private async calculateUserSolvedCount(
    userId: string,
    problemQueries: FilterQuery<Problem>,
  ): Promise<number> {
    try {
      // Trước tiên tìm tất cả problem IDs thỏa mãn filter
      const filteredProblems = await this.problemModel.find(problemQueries, {
        _id: 1,
      });
      const problemIds = filteredProblems.map((p) => p._id);

      if (problemIds.length === 0) {
        return 0;
      }

      // Sau đó đếm số problems trong danh sách filtered mà user đã solve
      const solvedProblems = await this.problemSubmissionModel.aggregate([
        {
          $match: {
            user: new this.problemModel.base.Types.ObjectId(userId),
            problem: { $in: problemIds }, // Chỉ tính trong các problems đã filter
            status: StatusSubmissionEnum.Accepted,
            isTest: false,
          },
        },
        {
          $group: {
            _id: '$problem', // Group by problem để tránh đếm trùng lặp
          },
        },
        {
          $count: 'totalSolved', // Đếm số nhóm
        },
      ]);

      return solvedProblems.length > 0 ? solvedProblems[0].totalSolved : 0;
    } catch (error) {
      this.logger.error(
        `Error calculating user solved count for user ${userId}: ${error.message}`,
        error.stack,
      );
      // Trả về 0 nếu có lỗi, không throw để không ảnh hưởng flow chính
      return 0;
    }
  }

  /**
   * Lấy Set các problem IDs mà user đã solve
   * @param userId ID của user
   * @param problemIds Mảng problem IDs cần kiểm tra
   * @returns Set các problem IDs đã solved
   */
  private async getUserSolvedProblemIds(
    userId: string,
    problemIds: string[],
  ): Promise<Set<string>> {
    try {
      const objectIds = problemIds.map(
        (id) => new this.problemModel.base.Types.ObjectId(id),
      );

      const solvedProblems = await this.problemSubmissionModel.aggregate([
        {
          $match: {
            user: new this.problemModel.base.Types.ObjectId(userId),
            problem: { $in: objectIds },
            status: StatusSubmissionEnum.Accepted,
            isTest: false,
          },
        },
        {
          $group: {
            _id: '$problem',
          },
        },
      ]);

      return new Set(solvedProblems.map((item) => item._id.toString()));
    } catch (error) {
      this.logger.error(
        `Error getting user solved problem IDs: ${error.message}`,
        error.stack,
      );
      return new Set();
    }
  }

  async findOne(slug: string, userId: string): Promise<ProblemResDto> {
    const cacheKey = `problem:${slug}:user:${userId}`;
    const cached = await this.cacheManager.get<ProblemResDto>(cacheKey);
    if (cached) {
      return cached;
    }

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

      const res = plainToInstance(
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

      this.cacheManager.set(cacheKey, res, this.CACHE_TTL);

      return res;
    } catch (error) {
      this.logger.error(`Error in findOne: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOneEmbed(slug: string): Promise<ProblemResDto> {
    try {
      const id = convertSlugToId(slug);

      const problem = await this.problemModel.findOne({
        _id: id,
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

      return plainToInstance(
        ProblemResDto,
        {
          ...problem.toJSON({ flattenObjectIds: true }),
          samples: samples.map((testCase) => ({
            ...testCase.toJSON({ flattenObjectIds: true }),
          })),
        },
        {
          enableCircularCheck: true,
        },
      );
    } catch (error) {
      this.logger.error(`Error in findOneEmbed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async generateProblem(
    input: { language: string; difficulty: string; requirements: string },
    user: { id: string },
    config: { maxIterations?: number } = {},
  ) {
    this.logger.log('Starting AI problem generation');

    const promptText = this.buildPromptText(input);

    const generatedProblem = await this.aiService.generateProblem(promptText, {
      maxIterations: config.maxIterations || 3,
    });

    this.logger.log('AI generation completed, converting to DTO');

    const createDto = await this.buildCreateProblemDtoFromAI(
      generatedProblem,
      input.requirements,
    );

    this.logger.log('Creating problem in database');

    const problem = await this.create(createDto, user);

    this.logger.log(`Problem created successfully: ${problem.slug}`);

    return {
      success: true,
      slug: problem.slug,
      _id: problem._id,
      problem: {
        name: problem.name,
        difficulty: problem.difficulty,
        tags: problem.tags,
      },
    };
  }

  /**
   * Build prompt text cho AI
   */
  private buildPromptText(input: {
    language: string;
    difficulty: string;
    requirements: string;
  }): string {
    return `
        Language: ${input.language}
        Difficulty: ${input.difficulty}

        Requirements:
        ${input.requirements}
            `.trim();
  }

  /**
   * Convert AI Problem → CreateProblemReqDto
   */
  private async buildCreateProblemDtoFromAI(
    aiProblem: AIProblemResponse,
    initialPrompt: string,
  ): Promise<CreateProblemReqDto> {
    const languages = this.mapLanguages(aiProblem.languages || []);
    const tagIds = await this.mapTags(aiProblem.tags || []);

    return {
      name: aiProblem.name,
      problemStatement: aiProblem.problemStatement,
      inputFormat: aiProblem.inputFormat,
      outputFormat: aiProblem.outputFormat,
      constraints: aiProblem.constraints || '',
      note: aiProblem.note || '',

      difficulty: this.mapDifficulty(aiProblem.difficulty),
      status: StatusProblemEnum.DRAFT,

      tags: tagIds,
      languages: languages,

      multipleFiles: {
        status: false,
      },

      aiMetadata: {
        isAIGenerated: true,
        initialPrompt: initialPrompt,
        conversationHistory: [
          {
            role: 'user',
            content: initialPrompt,
            timestamp: new Date(),
          },
          {
            role: 'assistant',
            content: JSON.stringify(aiProblem, null, 2),
            timestamp: new Date(),
          },
        ],
      },
    };
  }

  /**
   * Map languages từ string[] → LanguageConfig[]
   * SỬ DỤNG LANGUAGE_MAP từ constants
   */
  private mapLanguages(languageStrings: string[]) {
    const languages = [];

    for (const langStr of languageStrings) {
      // Normalize: lowercase và bỏ khoảng trắng
      const normalized = langStr.toLowerCase().trim();

      // Tìm trong LANGUAGE_MAP
      const langInfo = LANGUAGE_MAP[normalized];

      if (langInfo) {
        languages.push({
          id: langInfo.id,
          // Template và answer sẽ được tạo sau
          template: undefined,
          answer: undefined,
        });
        this.logger.log(
          `Mapped language: ${langStr} → ${langInfo.name} (ID: ${langInfo.id})`,
        );
      } else {
        this.logger.warn(`Language not found in LANGUAGE_MAP: ${langStr}`);
      }
    }

    // Default: nếu không có languages hợp lệ, dùng C++ và Python
    if (languages.length === 0) {
      this.logger.log(
        'No valid languages found, using defaults: C++ and Python',
      );
      languages.push({ id: LANGUAGE_MAP.cpp.id }, { id: LANGUAGE_MAP.py.id });
    }

    return languages;
  }

  /**
   * Map tags từ string[] → ObjectId[]
   * Tạo mới tag nếu chưa tồn tại
   */
  private async mapTags(tagStrings: string[]): Promise<string[]> {
    const tagIds: string[] = [];

    for (const tagName of tagStrings) {
      // Tìm tag trong DB (case-insensitive)
      let tag = await this.tagModel.findOne({
        name: { $regex: new RegExp(`^${tagName}$`, 'i') },
      });

      // Nếu chưa có, tạo mới
      if (!tag) {
        this.logger.log(`Creating new tag: ${tagName}`);
        tag = await this.tagModel.create({ name: tagName });
      }

      tagIds.push(tag._id.toString());
    }

    return tagIds;
  }

  /**
   * Map difficulty từ AI response sang enum
   */
  private mapDifficulty(difficulty: string): string {
    const normalized = difficulty?.toLowerCase();
    if (['easy', 'medium', 'hard'].includes(normalized)) {
      return normalized;
    }
    return 'medium'; // default
  }

  /**
   * Create problem
   */
  async create(
    createDto: CreateProblemReqDto,
    user: { id: string },
  ): Promise<ProblemDocument> {
    const problem = new this.problemModel({
      ...createDto,
      createdBy: user.id,
    });

    return problem.save();
  }
}
