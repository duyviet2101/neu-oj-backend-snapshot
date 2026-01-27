import {
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Submission, SubmissionDocument } from '@/schemas/submission.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import { RunCodeReqDto } from '@/modules/submissions/dto/run-code.req.dto';
import { RunCodeAsyncResDto } from '@/modules/submissions/dto/run-code-async.res.dto';
import { HttpService } from '@nestjs/axios';
import { catchError, firstValueFrom } from 'rxjs';
import { plainToInstance } from 'class-transformer';
import {
  CreateSubmissionReqDto,
  Language,
} from '@/modules/submissions/dto/create-submission.req.dto';
import { SubmissionResDto } from '@/modules/submissions/dto/submission.res.dto';
import { TestCase } from '@/schemas/test-case.schema';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import {
  RoleShareContestEnum,
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
  TypeTestCaseSubmission,
} from '@/constants/entity.enum.constant';
import { RunCodeSyncResDto } from '@/modules/submissions/dto/run-code-sync.res.dto';
import { decodeBase64, encodeBase64 } from '@/helpers/base64Funcs';
import { ListSubmissionUserReqDto } from '@/modules/submissions/dto/list-submission-user.req.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { ensureObjectId } from '@/helpers/ensureObjectId';
import { AdministratorContestsService } from '@/modules/administrator-contests/administrator-contests.service';
import convertSlugToId from '@/helpers/convertSlugToId';
import { ContestsService } from '@/modules/contests/contests.service';
import { UsersService } from '@/modules/users/users.service';
import { FileNode, ProblemDocument } from '@/schemas/problem.schema';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrepareTestCaseJobData } from './submissions-queue.processor';
import { ConfigService } from '@nestjs/config';
import { AllConfigType } from '@/config/config.type';
import {
  ProblemSubmission,
  ProblemSubmissionDocument,
} from '@/schemas/problem-submission.schema';
import { Order } from '@/constants/app.constant';
import {
  getScriptCode,
  LANGUAGE_MAP,
  LanguageInfo,
} from '@/constants/language.constant';
import { createZip } from '@/utils/create-zip.util';
import { DownloadContestSubmissionReqDto } from '@/modules/submissions/dto/download-contest-submission.req.dto';
import { DownloadContestSubmissionResDto } from '@/modules/submissions/dto/download-contest-submission.res.dto';
import { FilesService } from '@/modules/files/files.service';

@Injectable()
export class SubmissionsService {
  private readonly callbackUrl: string =
    process.env.CALLBACK_URL ||
    'http://host.docker.internal:8020/submissions/callback-run-code';
  private readonly logger = new Logger(SubmissionsService.name);
  private cachedLanguages: Language[] = null;
  private cacheExpiry: Date = null;
  private readonly CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

  constructor(
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
    @InjectModel(ProblemSubmission.name)
    private readonly problemSubmissionModel: Model<ProblemSubmission>,
    private readonly httpService: HttpService,
    @Inject(forwardRef(() => AdministratorContestsService))
    private readonly administratorContestsService: AdministratorContestsService,
    private readonly contestsService: ContestsService,
    private readonly usersService: UsersService,
    @InjectQueue('submissions-queue') private readonly submissionsQueue: Queue,
    private readonly configService: ConfigService<AllConfigType>,
    private readonly filesService: FilesService,
  ) {}

  async runCode(
    dto: RunCodeReqDto,
  ): Promise<RunCodeAsyncResDto | RunCodeSyncResDto> {
    const {
      source_code,
      additional_files,
      language_id,
      base64_encoded,
      wait,
      stdin,
      expected_output,
      callback_url,
    } = dto;
    try {
      let language: LanguageInfo | undefined;
      if (source_code && !additional_files) {
        language = Object.values(LANGUAGE_MAP).find(
          (lang) => lang.id === language_id,
        );
      }

      const response = await this.makeJudgeApiCall(
        '/submissions',
        'post',
        {
          source_code,
          additional_files,
          language_id,
          stdin,
          expected_output,
          callback_url,
          compiler_options:
            !!language && !!language.compilerOptions
              ? language.compilerOptions
              : undefined,
        },
        { params: { base64_encoded, wait } },
      );

      if (wait === false) {
        return plainToInstance(RunCodeAsyncResDto, response, {
          enableCircularCheck: true,
        });
      }

      const syncResponse = plainToInstance(RunCodeSyncResDto, response, {
        enableCircularCheck: true,
      });

      return await this.processImagesInResponse(syncResponse);
    } catch (error) {
      throw new ValidationException(error.message);
    }
  }

  async getResultRunCode(token: string): Promise<RunCodeSyncResDto> {
    const response = await this.makeJudgeApiCall(
      `/submissions/${token}`,
      'get',
      null,
      { params: { base64_encoded: true } },
    );

    const syncResponse = plainToInstance(RunCodeSyncResDto, response, {
      enableCircularCheck: true,
    });

    // Extract and upload images from stderr
    const processedResponse = await this.processImagesInResponse(syncResponse);

    // Decode other fields
    return {
      ...processedResponse,
      stdout: processedResponse.stdout
        ? decodeBase64(processedResponse.stdout)
        : null,
      message: processedResponse.message
        ? decodeBase64(processedResponse.message)
        : null,
      compile_output: processedResponse.compile_output
        ? decodeBase64(processedResponse.compile_output)
        : null,
      stderr: processedResponse.stderr
        ? decodeBase64(processedResponse.stderr)
        : null,
    };
  }

  async callbackRunCode(dto: any) {
    this.logger.debug(`Callback received for token: ${dto?.token}`);
    // Process callback data if needed
  }

  private decodeRunCodeResponse(res: RunCodeSyncResDto): RunCodeSyncResDto {
    return {
      ...res,
      stdout: res.stdout ? decodeBase64(res.stdout) : null,
      message: res.message ? decodeBase64(res.message) : null,
      stderr: res.stderr ? decodeBase64(res.stderr) : null,
      compile_output: res.compile_output
        ? decodeBase64(res.compile_output)
        : null,
    };
  }

  /**
   * Extract images from stderr that are in the format:
   * ===START:filename.png===
   * <base64 data>
   * ===END:filename.png===
   */
  private extractImagesFromStderr(
    token: string,
    stderr: string,
  ): Array<{
    name: string;
    originalName: string;
    base64Data: string;
  }> {
    const images: Array<{
      name: string;
      originalName: string;
      base64Data: string;
    }> = [];

    if (!stderr) {
      return images;
    }

    // Regular expression to match the image blocks
    const imageRegex = /===START:(.+?)===([\s\S]*?)===END:\1===/g;
    let match;

    while ((match = imageRegex.exec(stderr)) !== null) {
      const originalName = match[1];
      const fileName = `${token}_${originalName}`;
      const base64Data = match[2].trim();

      images.push({
        name: fileName,
        originalName: originalName,
        base64Data,
      });
    }

    return images;
  }

  /**
   * Upload extracted images to MinIO and return URLs
   */
  private async uploadExtractedImages(
    images: Array<{ name: string; originalName: string; base64Data: string }>,
  ): Promise<Array<{ name: string; url: string }>> {
    const uploadPromises = images.map(async (image) => {
      try {
        const url = await this.filesService.uploadBase64Image(
          image.base64Data,
          image.name,
        );
        return { name: image.originalName, url };
      } catch (error) {
        this.logger.error(
          `Failed to upload image ${image.name}:`,
          error.message,
        );
        return null;
      }
    });

    const results = await Promise.allSettled(uploadPromises);
    return results
      .filter(
        (
          result,
        ): result is PromiseFulfilledResult<{ name: string; url: string }> =>
          result.status === 'fulfilled' && result.value !== null,
      )
      .map((result) => result.value);
  }

  /**
   * Process response to extract and upload images from stderr
   */
  private async processImagesInResponse(
    res: RunCodeSyncResDto,
  ): Promise<RunCodeSyncResDto> {
    // Decode stderr first
    const decodedStderr = res.stderr ? decodeBase64(res.stderr) : null;

    if (!decodedStderr) {
      return res;
    }

    // Extract images from stderr
    const extractedImages = this.extractImagesFromStderr(
      res.token,
      decodedStderr,
    );

    if (extractedImages.length === 0) {
      return res;
    }

    // Upload images and get URLs
    const uploadedImages = await this.uploadExtractedImages(extractedImages);

    // Remove image data from stderr using original filename
    let cleanedStderr = decodedStderr;
    extractedImages.forEach((img) => {
      // Escape special regex characters in the original filename
      const escapedName = img.originalName.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&',
      );
      const imageBlock = new RegExp(
        `===START:${escapedName}===[\\s\\S]*?===END:${escapedName}===`,
        'g',
      );
      cleanedStderr = cleanedStderr.replace(imageBlock, '');
    });

    return {
      ...res,
      stderr: cleanedStderr.trim() ? encodeBase64(cleanedStderr) : null,
      images: uploadedImages,
    };
  }

  async createTestSubmission(dto: CreateSubmissionReqDto, userId: string) {
    const results: RunCodeSyncResDto[] = [];
    const resultsMap: { [key: string]: RunCodeSyncResDto } = {};
    let testSamples = [];

    if (dto.isCustomInput) {
      const { result, testCase } = await this.processCustomInput(dto);
      results.push(result);
      resultsMap[testCase._id.toString()] = result;
      testSamples.push(testCase);
    } else {
      const { processedResults, samples } =
        await this.processSampleTestCases(dto);
      results.push(...processedResults);
      testSamples = samples;

      samples.forEach((sample) => {
        resultsMap[sample._id.toString()] = processedResults.find(
          (result) => result.index === sample.index,
        );
      });

      if (samples.length === 0) {
        const { result, testCase } = await this.processDefaultTestCase(dto);
        results.push(result);
        resultsMap[testCase._id.toString()] = result;
        testSamples.push(testCase);
      }
    }

    const submission = await this.createSubmissionRecord({
      dto,
      userId,
      testSamples,
      resultsMap,
      isTest: true,
      status: this.determineSubmissionStatus(results),
    });

    await submission.save();
    return results;
  }
  private async processCustomInput(dto: CreateSubmissionReqDto) {
    let res: RunCodeSyncResDto;

    if (!dto.isMultipleFiles) {
      const [code] = Object.values(dto.answer.files);

      res = await this.runCode({
        stdin: encodeBase64(dto.customInput),
        source_code: encodeBase64(code),
        language_id: dto.language.id,
        base64_encoded: true,
        wait: true,
        // callback_url: this.callbackUrl,
      });
    } else {
      const additionalFilesBase64 = await this.processMultipleFilesAnswer(dto);

      res = await this.runCode({
        stdin: encodeBase64(dto.customInput),
        source_code: undefined,
        additional_files: additionalFilesBase64,
        language_id: 89,
        base64_encoded: true,
        wait: true,
        // callback_url: this.callbackUrl,
      });
    }
    const newId = new Types.ObjectId();
    const decodedRes = this.decodeRunCodeResponse(res);

    return {
      result: decodedRes,
      testCase: {
        _id: newId,
        type: TypeTestCaseSubmission.CUSTOM_INPUT,
      },
    };
  }

  private async processSampleTestCases(dto: CreateSubmissionReqDto) {
    const samples: any[] = await this.testCaseModel
      .find({ problem: dto.problemId, isSample: true })
      .lean();
    if (samples.length === 0) {
      return { processedResults: [], samples: [] };
    }

    let runResultsPromises = null;

    if (!dto.isMultipleFiles) {
      const [code] = Object.values(dto.answer.files);

      runResultsPromises = samples.map(async (sample) => {
        const res: RunCodeSyncResDto = await this.runCode({
          stdin: encodeBase64(sample.input),
          expected_output: encodeBase64(sample.output),
          source_code: encodeBase64(code),
          language_id: dto.language.id,
          base64_encoded: true,
          wait: true,
          // callback_url: this.callbackUrl,
        });

        return {
          ...res,
          stdin: sample.input,
          expected_output: sample.output,
          index: sample.index,
        };
      });
    } else {
      const additionalFilesBase64 = await this.processMultipleFilesAnswer(dto);

      runResultsPromises = samples.map(async (sample) => {
        const res: RunCodeSyncResDto = await this.runCode({
          stdin: encodeBase64(sample.input),
          expected_output: encodeBase64(sample.output),
          source_code: undefined,
          additional_files: additionalFilesBase64,
          language_id: 89,
          base64_encoded: true,
          wait: true,
          // callback_url: this.callbackUrl,
        });

        return {
          ...res,
          stdin: sample.input,
          expected_output: sample.output,
          index: sample.index,
        };
      });
    }
    const runResults = await Promise.allSettled(runResultsPromises);
    const processedResults = runResults
      .filter((result) => result.status === 'fulfilled')
      .map((result) =>
        this.decodeRunCodeResponse(
          (result as PromiseFulfilledResult<any>).value,
        ),
      );

    return { processedResults, samples };
  }

  private async processDefaultTestCase(dto: CreateSubmissionReqDto) {
    let res: RunCodeSyncResDto;

    if (!dto.isMultipleFiles) {
      const [code] = Object.values(dto.answer.files);

      res = await this.runCode({
        source_code: encodeBase64(code),
        language_id: dto.language.id,
        base64_encoded: true,
        wait: true,
        // callback_url: this.callbackUrl,
      });
    } else {
      const additionalFilesBase64 = await this.processMultipleFilesAnswer(dto);

      res = await this.runCode({
        source_code: undefined,
        additional_files: additionalFilesBase64,
        language_id: 89,
        base64_encoded: true,
        wait: true,
        // callback_url: this.callbackUrl,
      });
    }

    const newId = new Types.ObjectId();
    const decodedRes = this.decodeRunCodeResponse(res);
    return {
      result: decodedRes,
      testCase: {
        _id: newId,
        type: TypeTestCaseSubmission.DEFAULT,
      },
    };
  }

  async createSubmission(
    dto: CreateSubmissionReqDto,
    userId: string,
  ): Promise<SubmissionResDto> {
    if (dto.inContest || dto.contestId) {
      await this.contestsService.checkValidContest(dto.contestId, userId);
    }

    const { testCases, tokens } = await this.prepareTestCasesForSubmission(dto);

    const submission = await this.createSubmissionRecord({
      dto,
      userId,
      testSamples: testCases,
      resultsMap: tokens,
      isTest: false,
      status:
        dto.language.id === 999
          ? StatusSubmissionEnum.Accepted
          : StatusSubmissionEnum.InQueue,
    });

    await submission.save();

    // Schedule background status update polling (skip for language 999)
    if (dto.language.id !== 999) {
      await this.scheduleStatusUpdate(
        submission._id.toString(),
        !!(dto.inContest || dto.contestId),
      );
    }

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    await submission.populate(['testCases.testCase', 'user']);

    return plainToInstance(SubmissionResDto, submission, {
      enableCircularCheck: true,
    });
  }

  async prepareTestCasesForSubmission(dto: CreateSubmissionReqDto) {
    const filter: FilterQuery<TestCase> = { problem: dto.problemId };
    const testCases: any[] = await this.testCaseModel.find(filter).lean();
    const tokens = {};

    if (testCases.length > 0) {
      let runPromises = null;

      if (!dto.isMultipleFiles) {
        const [code] = Object.values(dto.answer.files);

        runPromises = testCases.map(async (testCase) => {
          const res: RunCodeAsyncResDto = await this.runCode({
            stdin: encodeBase64(testCase.input),
            expected_output: encodeBase64(testCase.output),
            source_code: encodeBase64(code),
            language_id: dto.language.id,
            base64_encoded: true,
            wait: false,
            // callback_url: this.callbackUrl,
          });
          tokens[testCase._id.toString()] = res.token;
        });
      } else {
        const additionalFilesBase64 =
          await this.processMultipleFilesAnswer(dto);

        runPromises = testCases.map(async (testCase) => {
          const res: RunCodeAsyncResDto = await this.runCode({
            stdin: encodeBase64(testCase.input),
            expected_output: encodeBase64(testCase.output),
            source_code: undefined,
            additional_files: additionalFilesBase64,
            language_id: 89,
            base64_encoded: true,
            wait: false,
            // callback_url: this.callbackUrl,
          });
          tokens[testCase._id.toString()] = res.token;
        });
      }

      await Promise.allSettled(runPromises);
    } else {
      let res: RunCodeAsyncResDto;

      if (!dto.isMultipleFiles) {
        const [code] = Object.values(dto.answer.files);

        res = await this.runCode({
          source_code: encodeBase64(code),
          language_id: dto.language.id,
          base64_encoded: true,
          wait: false,
          // callback_url: this.callbackUrl,
        });
      } else {
        const additionalFilesBase64 =
          await this.processMultipleFilesAnswer(dto);

        res = await this.runCode({
          source_code: undefined,
          additional_files: additionalFilesBase64,
          language_id: 89,
          base64_encoded: true,
          wait: false,
          // callback_url: this.callbackUrl,
        });
      }

      const newId = new Types.ObjectId();
      tokens[newId.toString()] = res.token;
      testCases.push({
        _id: newId,
        type: TypeTestCaseSubmission.DEFAULT,
      });
    }

    return { testCases, tokens };
  }

  private async createSubmissionRecord({
    dto,
    userId,
    testSamples,
    resultsMap,
    isTest,
    status,
  }: {
    dto: CreateSubmissionReqDto;
    userId: string;
    testSamples: any[];
    resultsMap: { [key: string]: any };
    isTest: boolean;
    status: StatusSubmissionEnum;
  }) {
    const data = {
      ...dto,
      problem: dto.problemId,
      language: {
        id: dto.language.id,
        name: dto.language.name,
      },
      user: userId,
      testCases: testSamples.map((item) => ({
        testCase: item._id,
        status: isTest
          ? resultsMap[item._id.toString()].status.id
          : StatusTestCaseSubmissionEnum.InQueue,
        token: isTest
          ? resultsMap[item._id.toString()].token
          : resultsMap[item._id.toString()],
        type: item.type || TypeTestCaseSubmission.DEFINED,
      })),
      isTest,
      status,
    };

    if (!dto.inContest) {
      return new this.problemSubmissionModel(data);
    }

    return new this.submissionModel({
      ...data,
      contest: dto.contestId,
    });
  }

  private determineSubmissionStatus(
    results: RunCodeSyncResDto[],
  ): StatusSubmissionEnum {
    return results.every(
      (item) => item.status.id === StatusTestCaseSubmissionEnum.Accepted,
    )
      ? StatusSubmissionEnum.Accepted
      : StatusSubmissionEnum.WrongAnswer;
  }

  async getSubmissionsProblem(
    slug: string,
    userId: string,
  ): Promise<OffsetPaginatedDto<SubmissionResDto>> {
    const filter = {
      problem: convertSlugToId(slug) || undefined,
      user: ensureObjectId(userId) || undefined,
      isTest: false,
    };

    // Remove undefined fields
    Object.keys(filter).forEach(
      (key) => filter[key] === undefined && delete filter[key],
    );

    const [submissions, countResult] = await Promise.all([
      this.problemSubmissionModel
        .find(filter)
        .sort({ createdAt: -1 })
        .populate(['testCases.testCase'])
        .lean(),
      this.submissionModel.countDocuments(filter),
    ]);

    const updatePromises = submissions
      .filter(
        (submission) =>
          submission.status === StatusSubmissionEnum.InQueue ||
          submission.status === StatusSubmissionEnum.Processing,
      )
      .map((submission) =>
        this.updateSubmissionStatus(submission._id.toString(), userId, false),
      );

    await Promise.allSettled(updatePromises);

    // Re-fetch submissions if any updates were needed
    const updatedSubmissions =
      updatePromises.length > 0
        ? await this.problemSubmissionModel
            .find(filter)
            .sort({ createdAt: -1 })
            .populate(['testCases.testCase'])
            .lean()
        : submissions;

    const metaDto = new OffsetPaginationDto(countResult, {
      limit: countResult,
      offset: 0,
      page: 1,
      order: Order.DESC,
    });

    return new OffsetPaginatedDto(
      plainToInstance(SubmissionResDto, updatedSubmissions, {
        enableCircularCheck: true,
      }),
      metaDto,
    );
  }

  async getSubmissionProblem(
    submissionId: string,
    userId: string,
  ): Promise<SubmissionResDto> {
    await this.updateSubmissionStatus(submissionId, undefined, false);

    const submission = await this.problemSubmissionModel
      .findById(submissionId)
      .populate(['testCases.testCase', 'user', 'problem'])
      .lean();

    if (!submission) {
      throw new ValidationException(ErrorCode.SUBMISSION_NOT_FOUND);
    }

    if (submission.user._id.toString() === userId) {
      return plainToInstance(SubmissionResDto, submission, {
        enableCircularCheck: true,
      });
    }

    // If no contest or user is not owner of submission and not contest admin
    this.logger.warn(
      `User ${userId} is not the owner of submission ${submissionId} and no contest permissions apply.`,
    );
    throw new ForbiddenException();
  }

  async countSolvedProblems(userId: string) {
    const filter: FilterQuery<ProblemSubmissionDocument> = {
      user: ensureObjectId(userId),
      status: StatusSubmissionEnum.Accepted,
      isTest: false,
    };

    const count = await this.problemSubmissionModel.distinct('problem', filter);

    return count.length;
  }

  async getSubmission(
    submissionId: string,
    userId: string,
  ): Promise<SubmissionResDto> {
    await this.updateSubmissionStatus(submissionId);

    const submission = await this.submissionModel
      .findById(submissionId)
      .populate(['testCases.testCase', 'user', 'problem', 'contest'])
      .lean();

    if (!submission) {
      throw new ValidationException(ErrorCode.SUBMISSION_NOT_FOUND);
    }

    if (submission.user._id.toString() === userId) {
      return plainToInstance(SubmissionResDto, submission, {
        enableCircularCheck: true,
      });
    }

    if (submission.contest) {
      await this.administratorContestsService.checkAuthorizedUser(
        submission.contest._id.toString(),
        userId,
        RoleShareContestEnum.EDIT,
      );
      return plainToInstance(SubmissionResDto, submission, {
        enableCircularCheck: true,
      });
    }

    // If no contest or user is not owner of submission and not contest admin
    this.logger.warn(
      `User ${userId} is not the owner of submission ${submissionId} and no contest permissions apply.`,
    );
    throw new ForbiddenException();
  }

  async getLatestUserSubmissionInContestProblem(
    userId: string,
    problemSlug: string,
    contestSlug: string,
  ): Promise<SubmissionResDto | null> {
    const problemObjectId = ensureObjectId(convertSlugToId(problemSlug));
    const contestObjectId = ensureObjectId(convertSlugToId(contestSlug));
    const userObjectId = ensureObjectId(userId);

    if (!problemObjectId || !contestObjectId || !userObjectId) {
      throw new ValidationException(ErrorCode.V000);
    }

    const latestSubmission = await this.submissionModel
      .findOne({
        user: userObjectId,
        problem: problemObjectId,
        contest: contestObjectId,
        isTest: false,
      })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestSubmission) {
      throw new NotFoundException();
    }

    // Update status and return the full DTO
    // The updateSubmissionStatus method already handles fetching, populating, and returning SubmissionResDto
    return this.updateSubmissionStatus(latestSubmission._id.toString(), userId);
  }

  async getLastestUserSubmissionInProblem(
    userId: string,
    problemSlug: string,
  ): Promise<SubmissionResDto | null> {
    const problemObjectId = ensureObjectId(convertSlugToId(problemSlug));
    const userObjectId = ensureObjectId(userId);

    if (!problemObjectId || !userObjectId) {
      throw new ValidationException(ErrorCode.V000);
    }

    const latestSubmission = await this.problemSubmissionModel
      .findOne({
        user: userObjectId,
        problem: problemObjectId,
        isTest: false,
      })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestSubmission) {
      throw new NotFoundException();
    }

    // Update status and return the full DTO
    // The updateSubmissionStatus method already handles fetching, populating, and returning SubmissionResDto
    return this.updateSubmissionStatus(
      latestSubmission._id.toString(),
      userId,
      false,
    );
  }

  async getSubmissionsUser(
    dto: ListSubmissionUserReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<SubmissionResDto>> {
    const filter = {
      contest: ensureObjectId(dto.contestId) || undefined,
      problem: ensureObjectId(dto.problemId) || undefined,
      user: ensureObjectId(userId) || undefined,
      isTest: false,
    };

    // Remove undefined fields
    Object.keys(filter).forEach(
      (key) => filter[key] === undefined && delete filter[key],
    );

    const [submissions, countResult] = await Promise.all([
      this.submissionModel.aggregate([
        { $match: filter },
        { $sort: { createdAt: -1 } },
        { $skip: dto.offset },
        { $limit: dto.limit },
        {
          $lookup: {
            from: 'testcases',
            localField: 'testCases.testCase',
            foreignField: '_id',
            as: 'populatedTestCases',
          },
        },
      ]),
      this.submissionModel.countDocuments(filter),
    ]);

    // Update submission statuses in parallel
    const updatePromises = submissions
      .filter(
        (submission) =>
          submission.status === StatusSubmissionEnum.InQueue ||
          submission.status === StatusSubmissionEnum.Processing,
      )
      .map((submission) =>
        this.updateSubmissionStatus(submission._id.toString(), userId),
      );

    await Promise.allSettled(updatePromises);

    // Re-fetch submissions if any updates were needed
    const updatedSubmissions =
      updatePromises.length > 0
        ? await this.submissionModel
            .find(filter)
            .skip(dto.offset)
            .limit(dto.limit)
            .sort({ createdAt: 'desc' })
            .populate(['testCases.testCase'])
        : submissions;

    const metaDto = new OffsetPaginationDto(countResult, {
      limit: dto.limit,
      offset: dto.offset,
      page: dto.page,
      order: dto.order,
      q: dto.q,
    });

    return new OffsetPaginatedDto(
      plainToInstance(SubmissionResDto, updatedSubmissions, {
        enableCircularCheck: true,
      }),
      metaDto,
    );
  }

  async updateSubmissionStatus(
    submissionId: string,
    userId?: string,
    inContest = true,
  ): Promise<SubmissionResDto> {
    const queries: any = { _id: submissionId };
    if (userId) {
      queries['user'] = userId;
    }

    let submission;

    if (inContest) {
      submission = await this.submissionModel.findOne(queries);
    } else {
      submission = await this.problemSubmissionModel.findOne(queries);
    }
    if (!submission)
      throw new ValidationException(ErrorCode.SUBMISSION_NOT_FOUND);

    const testCasesNotDone = submission.testCases.filter(
      (item) =>
        item.status === StatusTestCaseSubmissionEnum.InQueue ||
        item.status === StatusTestCaseSubmissionEnum.Processing,
    );

    if (testCasesNotDone.length === 0) {
      return plainToInstance(
        SubmissionResDto,
        submission.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    }

    const updatePromises = testCasesNotDone.map(async (item) => {
      try {
        const res = await this.getResultRunCode(item.token);
        item.status = res.status.id;
        item.time = res.time;
        item.memory = res.memory;
        return true;
      } catch (error) {
        this.logger.error(
          `Failed to get result for token: ${item.token}`,
          error,
        );
        return false;
      }
    });

    await Promise.allSettled(updatePromises);
    submission.markModified('testCases');

    submission.status = this.calculateSubmissionStatus(submission.testCases);
    submission.markModified('status');

    await submission.save();

    return plainToInstance(
      SubmissionResDto,
      submission.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  /**
   * Schedule a background job to poll and update submission status from Judge0.
   * This enables real-time status updates without requiring users to view submission details.
   */
  async scheduleStatusUpdate(
    submissionId: string,
    inContest: boolean,
  ): Promise<void> {
    const queueConfig = this.configService.getOrThrow('queue', { infer: true });

    await this.submissionsQueue.add(
      'update-status',
      {
        submissionId,
        inContest,
        attempt: 1,
      },
      {
        delay: queueConfig.statusUpdateDelayMs,
        jobId: `update-status-${submissionId}-1`,
        removeOnComplete: true,
        removeOnFail: queueConfig.removeOnFailCount,
      },
    );

    this.logger.log(
      `Scheduled status update for submission ${submissionId} (inContest: ${inContest})`,
    );
  }

  async reRunSubmissionsInContest(contestSlug: string, userId: string) {
    const contestId = convertSlugToId(contestSlug);

    await this.administratorContestsService.checkAuthorizedUser(
      contestId,
      userId,
      RoleShareContestEnum.EDIT,
    );

    const submissions = await this.submissionModel.aggregate([
      {
        $match: {
          contest: ensureObjectId(contestId),
          isTest: false,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: {
            user: '$user',
            problem: '$problem',
          },
          latestSubmission: { $first: '$$ROOT' },
        },
      },
      {
        $replaceRoot: { newRoot: '$latestSubmission' },
      },
    ]);

    this.logger.log(
      `Found ${submissions.length} submissions to re-run for contest ${contestSlug}`,
    );

    // Queue all submission preparations with configurable delay between each
    const queueConfig = this.configService.getOrThrow('queue', { infer: true });
    const jobs = [];
    let delay = 0;

    for (const submission of submissions) {
      if (submission.language.id === 999) {
        this.logger.log(
          `Skipping submission ${submission._id} with language id 999`,
        );
        continue;
      }

      const jobData: PrepareTestCaseJobData = {
        submissionId: submission._id.toString(),
        problemId: submission.problem.toString(),
        contestId: submission.contest.toString(),
        isMultipleFiles: submission.isMultipleFiles,
        language: submission.language,
        answer: submission.answer,
      };

      const job = await this.submissionsQueue.add('prepare-testcase', jobData, {
        delay,
        attempts: queueConfig.maxAttempts,
        backoff: {
          type: 'exponential',
          delay: queueConfig.backoffDelayMs,
        },
        removeOnComplete: queueConfig.removeOnCompleteCount,
        removeOnFail: queueConfig.removeOnFailCount,
        jobId: `prepare-testcase-${submission._id.toString()}-${Date.now()}`,
      });

      jobs.push({
        jobId: job.id,
        submissionId: submission._id.toString(),
        delay,
      });

      delay += queueConfig.jobDelayMs; // Configurable delay increment
    }

    this.logger.log(`Queued ${jobs.length} jobs for submission re-run`);

    return {
      message: `Queued ${jobs.length} submissions for re-run`,
      jobs: jobs.map((j) => ({
        jobId: j.jobId,
        submissionId: j.submissionId,
        delayMs: j.delay,
      })),
      totalSubmissions: submissions.length,
      skippedSubmissions: submissions.length - jobs.length,
    };
  }

  private calculateSubmissionStatus(testCases: any[]): StatusSubmissionEnum {
    if (
      testCases.every(
        (item) => item.status === StatusTestCaseSubmissionEnum.Accepted,
      )
    ) {
      return StatusSubmissionEnum.Accepted;
    } else if (
      testCases.some(
        (item) => item.status === StatusTestCaseSubmissionEnum.InQueue,
      )
    ) {
      return StatusSubmissionEnum.InQueue;
    } else if (
      testCases.some(
        (item) => item.status === StatusTestCaseSubmissionEnum.Processing,
      )
    ) {
      return StatusSubmissionEnum.Processing;
    } else if (
      testCases.some(
        (item) => item.status === StatusTestCaseSubmissionEnum.WrongAnswer,
      )
    ) {
      return StatusSubmissionEnum.WrongAnswer;
    } else {
      return StatusSubmissionEnum.Error;
    }
  }

  async getLanguages(): Promise<Language[]> {
    // Implement caching
    if (this.cachedLanguages && this.cacheExpiry > new Date()) {
      return this.cachedLanguages;
    }

    const response = await this.makeJudgeApiCall('/languages', 'get');
    this.cachedLanguages = response;
    this.cacheExpiry = new Date(Date.now() + this.CACHE_TTL_MS);

    return response;
  }

  // Centralized API call handler
  async makeJudgeApiCall(
    endpoint: string,
    method: 'get' | 'post',
    data?: any,
    config?: any,
    timeout: number = 600000,
  ): Promise<any> {
    try {
      let response;

      const requestConfig = {
        ...config,
        timeout,
      };

      if (method === 'get') {
        response = await firstValueFrom(
          this.httpService.get(endpoint, requestConfig).pipe(
            catchError((error) => {
              this.logger.error(
                `API call error: ${error.message}`,
                error.stack,
              );
              throw error;
            }),
          ),
        );
      } else {
        response = await firstValueFrom(
          this.httpService.post(endpoint, data, requestConfig).pipe(
            catchError((error) => {
              this.logger.error(
                `API call error: ${error.message}`,
                error.stack,
              );
              throw error;
            }),
          ),
        );
      }
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to call Judge0 API: ${endpoint}`, error);
      throw error;
    }
  }

  async getUserSubmissionsInContest(
    targetUserId: string,
    contestSlug: string,
    requestUserId: string,
  ): Promise<{
    problems: Array<
      ProblemDocument & {
        submissions: SubmissionDocument[];
      }
    >;
    contest: {
      _id: string;
      name: string;
      slug: string;
    };
    user: {
      _id: string;
      name: string;
      email: string;
      avatar?: string;
    };
    allUsers?: Array<{
      _id: string;
      name: string;
      email: string;
      avatar?: string;
    }>;
  }> {
    const contestId = convertSlugToId(contestSlug);

    await this.administratorContestsService.checkAuthorizedUser(
      contestId,
      requestUserId,
      RoleShareContestEnum.EDIT,
    );

    const contest =
      await this.administratorContestsService.getContestWithProblems(contestId);

    // Get user information
    const targetUser = await this.usersService.findById(targetUserId);

    if (!targetUser) {
      throw new ValidationException(ErrorCode.E002);
    }

    // Extract problem IDs
    const problemIds = contest.problems.map((item) => item.problem._id);

    // Get all submissions for this user in this contest
    const submissions = await this.submissionModel.aggregate([
      {
        $match: {
          contest: contest._id,
          user: ensureObjectId(targetUserId),
          problem: { $in: problemIds },
          isTest: false,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $lookup: {
          from: 'testcases',
          localField: 'testCases.testCase',
          foreignField: '_id',
          as: 'populatedTestCases',
        },
      },
      {
        $addFields: {
          testCases: {
            $map: {
              input: '$testCases',
              as: 'tc',
              in: {
                testCase: {
                  $let: {
                    vars: {
                      matchedTC: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: '$populatedTestCases',
                              cond: { $eq: ['$$this._id', '$$tc.testCase'] },
                            },
                          },
                          0,
                        ],
                      },
                    },
                    in: {
                      _id: '$$tc.testCase',
                      index: '$$matchedTC.index',
                      input: '$$matchedTC.input',
                      output: '$$matchedTC.output',
                    },
                  },
                },
                status: '$$tc.status',
                token: '$$tc.token',
                time: '$$tc.time',
                memory: '$$tc.memory',
              },
            },
          },
        },
      },
      {
        $group: {
          _id: '$problem',
          submissions: {
            $push: {
              _id: '$_id',
              status: '$status',
              createdAt: '$createdAt',
              code: '$code',
              isMultipleFiles: '$isMultipleFiles',
              answer: '$answer',
              language: '$language',
              testCases: '$testCases',
            },
          },
        },
      },
    ]);

    // Create submissions map for faster lookup
    const submissionsByProblem = submissions.reduce(
      (acc, problemResult) => {
        acc[problemResult._id.toString()] = problemResult.submissions;
        return acc;
      },
      {} as {
        [key: string]: Array<{
          _id: string;
          status: StatusSubmissionEnum;
          createdAt: Date;
        }>;
      },
    );

    // Find submissions that need status updates
    const submissionsToUpdate = [];
    submissions.forEach((problemResult) => {
      problemResult.submissions.forEach((submission) => {
        if (
          submission.status === StatusSubmissionEnum.InQueue ||
          submission.status === StatusSubmissionEnum.Processing
        ) {
          submissionsToUpdate.push(submission._id.toString());
        }
      });
    });

    // Update submission statuses in parallel if needed
    if (submissionsToUpdate.length > 0) {
      const updatePromises = submissionsToUpdate.map((submissionId) =>
        this.updateSubmissionStatus(submissionId, targetUserId),
      );

      await Promise.allSettled(updatePromises);

      // Re-fetch submissions with updated status
      const updatedSubmissions = await this.submissionModel.aggregate([
        {
          $match: {
            contest: contest._id,
            user: ensureObjectId(targetUserId),
            problem: { $in: problemIds },
            isTest: false,
          },
        },
        {
          $sort: { createdAt: -1 },
        },
        {
          $lookup: {
            from: 'testcases',
            localField: 'testCases.testCase',
            foreignField: '_id',
            as: 'populatedTestCases',
          },
        },
        {
          $addFields: {
            testCases: {
              $map: {
                input: '$testCases',
                as: 'tc',
                in: {
                  testCase: {
                    $let: {
                      vars: {
                        matchedTC: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: '$populatedTestCases',
                                cond: { $eq: ['$$this._id', '$$tc.testCase'] },
                              },
                            },
                            0,
                          ],
                        },
                      },
                      in: {
                        _id: '$$tc.testCase',
                        index: '$$matchedTC.index',
                      },
                    },
                  },
                  status: '$$tc.status',
                  token: '$$tc.token',
                  time: '$$tc.time',
                  memory: '$$tc.memory',
                },
              },
            },
          },
        },
        {
          $group: {
            _id: '$problem',
            submissions: {
              $push: {
                _id: '$_id',
                status: '$status',
                createdAt: '$createdAt',
                code: '$code',
                isMultipleFiles: '$isMultipleFiles',
                answer: '$answer',
                language: '$language',
                testCases: '$testCases',
              },
            },
          },
        },
      ]);

      // Update submissions map with fresh data
      const updatedSubmissionsByProblem = updatedSubmissions.reduce(
        (acc, problemResult) => {
          acc[problemResult._id.toString()] = problemResult.submissions;
          return acc;
        },
        {} as {
          [key: string]: Array<{
            _id: string;
            status: StatusSubmissionEnum;
            createdAt: Date;
          }>;
        },
      );

      // Process all problems with updated submissions
      const problems = contest.problems
        .map((item) => {
          const problem = item.problem;
          const problemId = problem._id.toString();

          return {
            ...problem,
            _id: problemId,
            submissions: updatedSubmissionsByProblem[problemId] || [],
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name)); // Sort by name

      return {
        problems,
        contest: {
          _id: contest._id.toString(),
          name: contest.name,
          slug: contest.slug,
        },
        user: {
          _id: (targetUser as any)._id.toString(),
          name: targetUser.name,
          email: targetUser.email,
          avatar: targetUser.avatar,
        },
        allUsers: [
          ...contest.signUps
            .map((item) => item.user)
            .sort((a, b) => a?.email.localeCompare(b?.email)),
        ],
      };
    }

    // Process all problems and include submissions (or empty array if none) - no updates needed
    const problems = contest.problems.map((item) => {
      const problem = item.problem;
      const problemId = problem._id.toString();

      return {
        ...problem,
        _id: problemId,
        submissions: submissionsByProblem[problemId] || [],
      };
    });

    return {
      problems,
      contest: {
        _id: contest._id.toString(),
        name: contest.name,
        slug: contest.slug,
      },
      user: {
        _id: (targetUser as any)._id.toString(),
        name: targetUser.name,
        email: targetUser.email,
        avatar: targetUser.avatar,
      },
      allUsers: [
        ...contest.signUps
          .map((item) => item.user)
          .sort((a, b) => a?.email.localeCompare(b?.email)),
      ],
    };
  }

  async getQueueStatus(contestSlug: string, userId: string) {
    const contestId = convertSlugToId(contestSlug);

    await this.administratorContestsService.checkAuthorizedUser(
      contestId,
      userId,
      RoleShareContestEnum.EDIT,
    );

    const waiting = await this.submissionsQueue.getWaiting();
    const delayed = await this.submissionsQueue.getDelayed();
    const active = await this.submissionsQueue.getActive();
    const completed = await this.submissionsQueue.getCompleted();
    const failed = await this.submissionsQueue.getFailed();

    return {
      queue: {
        waiting: waiting.length,
        delayed: delayed.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        total: waiting.length + delayed.length + active.length,
      },
      jobs: {
        waiting: waiting.map((job) => ({
          id: job.id,
          data: job.data,
          delay: job.opts?.delay || 0,
        })),
        delayed: delayed.map((job) => ({
          id: job.id,
          data: job.data,
          delay: job.opts?.delay || 0,
          timestamp: job.timestamp,
        })),
        active: active.map((job) => ({
          id: job.id,
          data: job.data,
          processedOn: job.processedOn,
        })),
        failed: failed.slice(0, 10).map((job) => ({
          id: job.id,
          data: job.data,
          failedReason: job.failedReason,
          processedOn: job.processedOn,
        })),
      },
    };
  }

  async processMultipleFilesAnswer(dto: CreateSubmissionReqDto) {
    if (dto.isMultipleFiles) {
      const additionalFiles = dto.answer;
      if (
        additionalFiles &&
        additionalFiles?.files &&
        additionalFiles.structure &&
        additionalFiles.currentFile
      ) {
        const scriptFiles = getScriptCode({
          filename: additionalFiles.currentFile,
          languageId: dto.language.id,
        });

        additionalFiles.files = {
          ...additionalFiles.files,
          ...scriptFiles,
        };

        additionalFiles.structure = {
          ...additionalFiles.structure,
          children: [
            ...(additionalFiles.structure.children?.filter(
              (file) =>
                !(
                  file.type === 'file' &&
                  (file.id === 'run' || file.id === 'compile')
                ),
            ) || []),
            ...Object.keys(scriptFiles).map(
              (fileName) =>
                ({
                  id: fileName,
                  name: fileName,
                  type: 'file',
                }) as FileNode,
            ),
          ],
        };

        return await createZip({
          files: additionalFiles.files,
          fileStructure: additionalFiles.structure,
        });
      }
    }
  }

  async updateSubmissionByContest(contestId: string) {
    const submissions = await this.submissionModel.find({
      contest: ensureObjectId(contestId),
    });

    const updatePromises = submissions.map((submission) =>
      this.updateSubmissionStatus(submission._id.toString()),
    );

    await Promise.allSettled(updatePromises);

    return {
      message: `Updated ${submissions.length} submissions for contest ${contestId}`,
    };
  }

  async downloadContestSubmission(
    dto: DownloadContestSubmissionReqDto,
    userId: string,
  ): Promise<DownloadContestSubmissionResDto> {
    const contestId = convertSlugToId(dto.contestSlug);

    const contest =
      await this.administratorContestsService.getContestWithProblems(contestId);

    if (!contest) {
      throw new NotFoundException('Contest not found');
    }

    const problemIds = contest.problems.map((item) => item.problem._id);

    // Create a map from problemId to index in contest
    const problemIndexMap = new Map<string, number>();
    contest.problems.forEach((item) => {
      problemIndexMap.set(item.problem._id.toString(), item.index);
    });

    const submissions = await this.submissionModel.aggregate([
      {
        $match: {
          contest: ensureObjectId(contestId),
          user: ensureObjectId(userId),
          problem: { $in: problemIds },
          isTest: false,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $group: {
          _id: '$problem',
          latestSubmission: { $first: '$$ROOT' },
        },
      },
      {
        $replaceRoot: { newRoot: '$latestSubmission' },
      },
      {
        $lookup: {
          from: 'problems',
          localField: 'problem',
          foreignField: '_id',
          as: 'problemDetail',
        },
      },
      {
        $unwind: '$problemDetail',
      },
      {
        $project: {
          problem: 1,
          problemName: '$problemDetail.name',
          language: 1,
          code: 1,
          isMultipleFiles: 1,
          answer: 1,
          createdAt: 1,
        },
      },
    ]);

    // Add problem index from contest to each submission
    const submissionsWithIndex = submissions.map((submission) => ({
      ...submission,
      index: problemIndexMap.get(submission.problem.toString()) ?? 0,
    }));

    return plainToInstance(
      DownloadContestSubmissionResDto,
      { submissions: submissionsWithIndex, contestName: contest.name },
      {
        enableCircularCheck: true,
      },
    );
  }
}
