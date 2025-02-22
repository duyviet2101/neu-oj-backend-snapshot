import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { FilterQuery, HydratedDocument, Model } from 'mongoose';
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

@Injectable()
export class ProblemsService {
  constructor(
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
    private readonly testCasesService: TestCasesService,
  ) {}

  async checkAuthorizedUser(
    problemId: string,
    userId: string,
    role: RoleShareProblemEnum | 'OWNER',
  ): Promise<HydratedDocument<Problem>> {
    const problem = await this.problemModel.findById(problemId);
    if (!problem) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    let isAuthorized = false;

    if (role === 'OWNER') {
      isAuthorized = problem.createdBy._id.toString() === userId;
    } else if (role === RoleShareProblemEnum.VIEW) {
      isAuthorized =
        problem.status === StatusProblemEnum.PUBLIC ||
        problem.createdBy._id.toString() === userId ||
        problem.sharedWith.some((item) => item.user._id.toString() === userId);
    } else {
      isAuthorized =
        problem.createdBy._id.toString() === userId ||
        problem.sharedWith.some(
          (item) =>
            item.user._id.toString() === userId &&
            item.role === RoleShareProblemEnum.EDIT,
        );
    }

    if (!isAuthorized) {
      throw new ForbiddenException('not_authorized');
    }

    return problem;
  }

  async findMany(
    reqDto: ListProblemReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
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

    const [entities, metaDto] = await paginate<Problem>(
      this.problemModel,
      reqDto,
      queries,
      {
        skipCount: false,
        takeAll: false,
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
  }

  async findOne(slug: string, userId: string): Promise<ProblemResDto> {
    const id = convertSlugToId(slug);

    if (!id) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    const problem = await this.checkAuthorizedUser(
      id,
      userId,
      RoleShareProblemEnum.VIEW,
    );

    return plainToInstance(
      ProblemResDto,
      problem.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  async create(
    dto: CreateProblemReqDto,
    creatorId: string,
  ): Promise<ProblemResDto> {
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
  }

  async update(id: string, dto: UpdateProblemReqDto, updaterId: string) {
    await this.checkAuthorizedUser(id, updaterId, RoleShareProblemEnum.EDIT);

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
  }

  async delete(id: string, userId: string) {
    await this.checkAuthorizedUser(id, userId, 'OWNER');

    await this.problemModel.findByIdAndDelete(id);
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
}
