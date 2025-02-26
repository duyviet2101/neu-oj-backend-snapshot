import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Submission } from '@/schemas/submission.schema';
import { FilterQuery, Model, Types } from 'mongoose';
import { RunCodeReqDto } from '@/modules/submissions/dto/run-code.req.dto';
import { RunCodeAsyncResDto } from '@/modules/submissions/dto/run-code-async.res.dto';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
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
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
  TypeTestCaseSubmission,
} from '@/constants/entity.enum.constant';
import { RunCodeSyncResDto } from '@/modules/submissions/dto/run-code-sync.res.dto';
import { decodeBase64, encodeBase64 } from '@/helpers/base64Funcs';
import { ListSubmissionUserReqDto } from '@/modules/submissions/dto/list-submission-user.req.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';

@Injectable()
export class SubmissionsService {
  private readonly callbackUrl: string =
    process.env.CALLBACK_URL ||
    'http://host.docker.internal:8020/submissions/callback-run-code';

  constructor(
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
    private readonly httpService: HttpService,
  ) {}

  async runCode(
    dto: RunCodeReqDto,
  ): Promise<RunCodeAsyncResDto | RunCodeSyncResDto> {
    try {
      const {
        source_code,
        language_id,
        base64_encoded,
        wait,
        stdin,
        expected_output,
        callback_url,
      } = dto;
      const res = await firstValueFrom(
        this.httpService.post(
          '/submissions',
          {
            source_code,
            language_id,
            stdin,
            expected_output,
            callback_url,
          },
          { params: { base64_encoded, wait } },
        ),
      );
      if (wait === false) {
        return plainToInstance(RunCodeAsyncResDto, res.data, {
          enableCircularCheck: true,
        });
      }
      return plainToInstance(RunCodeSyncResDto, res.data, {
        enableCircularCheck: true,
      });
    } catch (error) {
      // Xử lý lỗi phù hợp tại đây
      throw error;
    }
  }

  async getResultRunCode(token: string): Promise<RunCodeSyncResDto> {
    try {
      const res = await firstValueFrom(
        this.httpService.get(`/submissions/${token}`, {
          params: { base64_encoded: true },
        }),
      );
      return plainToInstance(RunCodeSyncResDto, res.data, {
        enableCircularCheck: true,
      });
    } catch (error) {
      throw error;
    }
  }

  async callbackRunCode(dto: any) {
    console.log('callback:::', dto);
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

  async createTestSubmission(dto: CreateSubmissionReqDto, userId: string) {
    try {
      const results: RunCodeSyncResDto[] = [];
      const resultsMap: { [key: string]: RunCodeSyncResDto } = {};
      let testSamples = [];

      if (dto.isCustomInput && dto.customInput) {
        const res: RunCodeSyncResDto = await this.runCode({
          stdin: encodeBase64(dto.customInput),
          source_code: encodeBase64(dto.code),
          language_id: dto.language.id,
          base64_encoded: true,
          wait: true,
          callback_url: this.callbackUrl,
        });
        const newId = new Types.ObjectId();
        const decodedRes = this.decodeRunCodeResponse(res);
        results.push(decodedRes);
        resultsMap[newId.toString()] = res;
        testSamples.push({
          _id: newId,
          type: TypeTestCaseSubmission.CUSTOM_INPUT,
        });
      } else {
        const samples: any[] = await this.testCaseModel
          .find({ problem: dto.problemId, isSample: true })
          .lean();

        if (samples.length > 0) {
          testSamples = samples;
          const runResults = await Promise.all(
            samples.map(async (sample) => {
              const res: RunCodeSyncResDto = await this.runCode({
                stdin: encodeBase64(sample.input),
                expected_output: encodeBase64(sample.output),
                source_code: encodeBase64(dto.code),
                language_id: dto.language.id,
                base64_encoded: true,
                wait: true,
                callback_url: this.callbackUrl,
              });
              resultsMap[sample._id.toString()] = res;
              return {
                ...res,
                stdin: sample.input,
                expected_output: sample.output,
                index: sample.index,
              };
            }),
          );
          runResults.forEach((item) => {
            results.push(this.decodeRunCodeResponse(item));
          });
        } else {
          const res: RunCodeSyncResDto = await this.runCode({
            source_code: encodeBase64(dto.code),
            language_id: dto.language.id,
            base64_encoded: true,
            wait: true,
            callback_url: this.callbackUrl,
          });
          const newId = new Types.ObjectId();
          const decodedRes = this.decodeRunCodeResponse(res);
          results.push(decodedRes);
          resultsMap[newId.toString()] = res;
          testSamples.push({
            _id: newId,
            type: TypeTestCaseSubmission.DEFAULT,
          });
        }
      }

      const submission = new this.submissionModel({
        ...dto,
        problem: dto.problemId,
        contest: dto.contestId,
        language: {
          id: dto.language.id,
          name: dto.language.name,
        },
        user: userId,
        testCases: testSamples.map((item) => ({
          testCase: item._id,
          status: resultsMap[item._id.toString()].status.id,
          token: resultsMap[item._id.toString()].token,
          type: item.type || TypeTestCaseSubmission.DEFINED,
        })),
        isTest: true,
        status: results.every(
          (item) => item.status.id === StatusTestCaseSubmissionEnum.Accepted,
        )
          ? StatusSubmissionEnum.Accepted
          : StatusSubmissionEnum.WrongAnswer,
      });

      await submission.save();
      return results;
    } catch (error) {
      throw error;
    }
  }

  async createSubmission(
    dto: CreateSubmissionReqDto,
    userId: string,
  ): Promise<SubmissionResDto> {
    try {
      const filter: FilterQuery<TestCase> = { problem: dto.problemId };
      const testCases: any[] = await this.testCaseModel.find(filter).lean();
      const tokens = {};

      if (testCases.length > 0) {
        const promises = testCases.map(async (testCase) => {
          const res: RunCodeAsyncResDto = await this.runCode({
            stdin: encodeBase64(testCase.input),
            expected_output: encodeBase64(testCase.output),
            source_code: encodeBase64(dto.code),
            language_id: dto.language.id,
            base64_encoded: true,
            wait: false,
            callback_url: this.callbackUrl,
          });
          tokens[testCase._id.toString()] = res.token;
        });
        await Promise.all(promises);
      } else {
        const res: RunCodeAsyncResDto = await this.runCode({
          source_code: encodeBase64(dto.code),
          language_id: dto.language.id,
          base64_encoded: true,
          wait: false,
          callback_url: this.callbackUrl,
        });
        const newId = new Types.ObjectId();
        tokens[newId.toString()] = res.token;
        testCases.push({
          _id: newId,
          type: TypeTestCaseSubmission.DEFAULT,
        });
      }

      const submission = new this.submissionModel({
        ...dto,
        problem: dto.problemId,
        contest: dto.contestId,
        language: {
          id: dto.language.id,
          name: dto.language.name,
        },
        user: userId,
        testCases: testCases.map((item) => ({
          testCase: item._id,
          status: StatusTestCaseSubmissionEnum.InQueue,
          token: tokens[item._id.toString()],
          type: item.type || TypeTestCaseSubmission.DEFINED,
        })),
      });
      await submission.save();
      await submission.populate(['testCases.testCase', 'user']);
      return plainToInstance(SubmissionResDto, submission, {
        enableCircularCheck: true,
      });
    } catch (error) {
      throw error;
    }
  }

  async getSubmission(
    submissionId: string,
    userId: string,
  ): Promise<SubmissionResDto> {
    try {
      await this.updateSubmissionStatus(submissionId);
      const res = await this.submissionModel
        .findOne({
          _id: submissionId,
          // user: userId, #TODO: kiểm tra phân quyền
        })
        .populate(['testCases.testCase']);
      if (!res) throw new ValidationException(ErrorCode.SUBMISSION_NOT_FOUND);
      return plainToInstance(SubmissionResDto, res, {
        enableCircularCheck: true,
      });
    } catch (error) {
      throw error;
    }
  }

  async getSubmissionsUser(
    dto: ListSubmissionUserReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<SubmissionResDto>> {
    try {
      const submissions: any[] = await this.submissionModel
        .find({
          contest: dto.contestId,
          problem: dto.problemId,
          user: userId,
          isTest: false,
        })
        .skip(dto.offset)
        .limit(dto.limit)
        .sort({ createdAt: 'desc' })
        .populate(['testCases.testCase']);

      const count = await this.submissionModel.countDocuments({
        contest: dto.contestId,
        problem: dto.problemId,
        user: userId,
      });

      const metaDto = new OffsetPaginationDto(count, {
        limit: dto.limit,
        offset: dto.offset,
        page: dto.page,
        order: dto.order,
        q: dto.q,
      });

      await Promise.all(
        submissions.map(async (submission) => {
          submission = submission.toJSON({ flattenObjectIds: true });
          if (
            submission.status === StatusSubmissionEnum.InQueue ||
            submission.status === StatusSubmissionEnum.Processing
          ) {
            await this.updateSubmissionStatus(
              submission._id.toString(),
              userId,
            );
          }
        }),
      );

      return new OffsetPaginatedDto(
        plainToInstance(SubmissionResDto, submissions, {
          enableCircularCheck: true,
        }),
        metaDto,
      );
    } catch (error) {
      throw error;
    }
  }

  async updateSubmissionStatus(
    submissionId: string,
    userId?: string,
  ): Promise<SubmissionResDto> {
    try {
      const queries: any = { _id: submissionId };
      if (userId) {
        queries['user'] = userId;
      }
      const submission = await this.submissionModel.findOne(queries);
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

      await Promise.all(
        testCasesNotDone.map(async (item) => {
          const res = await this.getResultRunCode(item.token);
          item.status = res.status.id;
          item.time = res.time;
          item.memory = res.memory;
        }),
      );

      submission.markModified('testCases');

      if (
        submission.testCases.every(
          (item) => item.status === StatusTestCaseSubmissionEnum.Accepted,
        )
      ) {
        submission.status = StatusSubmissionEnum.Accepted;
      } else if (
        submission.testCases.some(
          (item) => item.status === StatusTestCaseSubmissionEnum.InQueue,
        )
      ) {
        submission.status = StatusSubmissionEnum.InQueue;
      } else if (
        submission.testCases.some(
          (item) => item.status === StatusTestCaseSubmissionEnum.Processing,
        )
      ) {
        submission.status = StatusSubmissionEnum.Processing;
      } else if (
        submission.testCases.some(
          (item) => item.status === StatusTestCaseSubmissionEnum.WrongAnswer,
        )
      ) {
        submission.status = StatusSubmissionEnum.WrongAnswer;
      } else {
        submission.status = StatusSubmissionEnum.Error;
      }
      submission.markModified('status');
      await submission.save();
      return plainToInstance(
        SubmissionResDto,
        submission.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      throw error;
    }
  }

  async getLanguages(): Promise<Language[]> {
    try {
      const res = await firstValueFrom(this.httpService.get('/languages'));
      return res.data;
    } catch (error) {
      throw error;
    }
  }
}
