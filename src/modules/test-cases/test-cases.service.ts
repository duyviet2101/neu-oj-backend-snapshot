import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { TestCase } from '@/schemas/test-case.schema';
import { FilterQuery, Model } from 'mongoose';
import { CreateTestCaseReqDto } from '@/modules/test-cases/dto/create-test-case.req.dto';
import { TestCaseResDto } from '@/modules/test-cases/dto/test-case.res.dto';
import { plainToInstance } from 'class-transformer';
import { UpdateTestCaseReqDto } from '@/modules/test-cases/dto/update-test-case.req.dto';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { ListTestCasesReqDto } from '@/modules/test-cases/dto/list-test-cases.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { paginate } from '@/utils/offset-pagination';
import _ from 'lodash';

@Injectable()
export class TestCasesService {
  constructor(
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
  ) {}

  async create(
    problemId: string,
    dto: CreateTestCaseReqDto,
    creatorId: string,
  ): Promise<TestCaseResDto> {
    const lastTestCase = await this.testCaseModel
      .findOne({ problem: problemId })
      .sort({ index: -1 })
      .exec();

    const newIndex = lastTestCase ? lastTestCase.index + 1 : 1;

    const testCase = new this.testCaseModel({
      ...dto,
      problem: problemId,
      createdBy: creatorId,
      index: newIndex,
    });

    await testCase.save();

    return plainToInstance(
      TestCaseResDto,
      {
        ..._.omit(testCase.toJSON({ flattenObjectIds: true }), ['problem']),
        problemId: testCase.problem._id,
      },
      { enableCircularCheck: true },
    );
  }

  async findById(id: string): Promise<TestCaseResDto> {
    const testCase = await this.testCaseModel.findById(id);

    if (!testCase) {
      throw new ValidationException(ErrorCode.TEST_CASE_NOT_FOUND);
    }

    return plainToInstance(
      TestCaseResDto,
      {
        ..._.omit(testCase.toJSON({ flattenObjectIds: true }), ['problem']),
        problemId: testCase.problem._id.toString(),
      },
      { enableCircularCheck: true },
    );
  }

  async findByProblemId(
    problemId: string,
    dto: ListTestCasesReqDto,
  ): Promise<OffsetPaginatedDto<TestCaseResDto>> {
    const queries: FilterQuery<TestCase> = {
      problem: problemId,
    };

    const [entities, metaDto] = await paginate<TestCase>(
      this.testCaseModel,
      dto,
      queries,
      {
        skipCount: false,
        takeAll: false,
      },
    );

    return new OffsetPaginatedDto(
      plainToInstance(
        TestCaseResDto,
        [
          ...entities.map((testCase) => ({
            ..._.omit(testCase.toJSON({ flattenObjectIds: true }), ['problem']),
            problemId: testCase.problem._id.toString(),
          })),
        ],
        { enableCircularCheck: true },
      ),
      metaDto,
    );
  }

  async deleteById(id: string): Promise<void> {
    const res = await this.testCaseModel.findByIdAndDelete(id);

    if (!res) {
      throw new ValidationException(ErrorCode.TEST_CASE_NOT_FOUND);
    }

    return;
  }

  async update(
    id: string,
    dto: UpdateTestCaseReqDto,
    updaterId: string,
  ): Promise<TestCaseResDto> {
    const testCase = await this.testCaseModel.findByIdAndUpdate(
      id,
      {
        ...dto,
        updatedBy: updaterId,
      },
      {
        new: true,
      },
    );

    if (!testCase) {
      throw new ValidationException(ErrorCode.TEST_CASE_NOT_FOUND);
    }

    return plainToInstance(
      TestCaseResDto,
      testCase.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }
}
