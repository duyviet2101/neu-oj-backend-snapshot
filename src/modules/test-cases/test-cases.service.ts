import { BadRequestException, Injectable, Logger } from '@nestjs/common';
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
import { parseFileName } from '@/utils/parse-file-name.util';
import { unzipTextFiles } from '@/utils/unzip.util';

@Injectable()
export class TestCasesService {
  private readonly logger = new Logger(TestCasesService.name);

  constructor(
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
  ) {}

  /**
   * Create a single test case
   */
  async create(
    problemId: string,
    dto: CreateTestCaseReqDto,
    creatorId: string,
  ): Promise<TestCaseResDto> {
    try {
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
    } catch (error) {
      this.logger.error(
        `Error creating test case: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Create multiple test cases in batch
   */
  async createBatch(
    problemId: string,
    dtos: CreateTestCaseReqDto[],
    creatorId: string,
  ): Promise<TestCaseResDto[]> {
    if (!dtos.length) {
      return [];
    }

    try {
      // Get the highest index for the existing test cases
      const lastTestCase = await this.testCaseModel
        .findOne({ problem: problemId })
        .sort({ index: -1 })
        .exec();

      let nextIndex = lastTestCase ? lastTestCase.index + 1 : 1;

      // Prepare test cases for batch insert
      const testCases = dtos.map((dto) => {
        const testCase = new this.testCaseModel({
          ...dto,
          problem: problemId,
          createdBy: creatorId,
          index: nextIndex++,
        });
        return testCase;
      });

      // Insert all test cases in one operation
      const savedTestCases = await this.testCaseModel.insertMany(testCases);

      // Map results to DTOs
      return savedTestCases.map((testCase) =>
        plainToInstance(
          TestCaseResDto,
          {
            ..._.omit(testCase.toJSON({ flattenObjectIds: true }), ['problem']),
            problemId,
          },
          { enableCircularCheck: true },
        ),
      );
    } catch (error) {
      this.logger.error(
        `Error batch creating test cases: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Find test case by ID
   */
  async findById(id: string): Promise<TestCaseResDto> {
    try {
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
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(
        `Error finding test case: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Find test cases by problem ID with pagination
   */
  async findByProblemId(
    problemId: string,
    dto: ListTestCasesReqDto,
  ): Promise<OffsetPaginatedDto<TestCaseResDto>> {
    try {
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
              ..._.omit(testCase.toJSON({ flattenObjectIds: true }), [
                'problem',
              ]),
              problemId: testCase.problem._id.toString(),
            })),
          ],
          { enableCircularCheck: true },
        ),
        metaDto,
      );
    } catch (error) {
      this.logger.error(
        `Error finding test cases: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Find all test cases for a problem without pagination
   */
  async findAllByProblemId(problemId: string): Promise<TestCaseResDto[]> {
    try {
      const testCases = await this.testCaseModel
        .find({ problem: problemId })
        .lean()
        .sort({ index: 1 });

      return plainToInstance(
        TestCaseResDto,
        testCases.map((testCase) => ({
          ..._.omit(testCase, ['problem']),
          problemId: testCase.problem.toString(),
        })),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(
        `Error finding all test cases: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  /**
   * Delete a test case by ID
   */
  async deleteById(id: string): Promise<void> {
    try {
      const res = await this.testCaseModel.findByIdAndDelete(id);

      if (!res) {
        throw new ValidationException(ErrorCode.TEST_CASE_NOT_FOUND);
      }
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(
        `Error deleting test case: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Delete multiple test cases by ID
   */
  async deleteBatch(ids: string[]): Promise<number> {
    if (!ids.length) {
      return 0;
    }

    try {
      const result = await this.testCaseModel.deleteMany({
        _id: { $in: ids },
      });

      return result.deletedCount;
    } catch (error) {
      this.logger.error(
        `Error batch deleting test cases: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Update a test case
   */
  async update(
    id: string,
    dto: UpdateTestCaseReqDto,
    updaterId: string,
  ): Promise<TestCaseResDto> {
    try {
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
        {
          ..._.omit(testCase.toJSON({ flattenObjectIds: true }), ['problem']),
          problemId: testCase.problem._id.toString(),
        },
        { enableCircularCheck: true },
      );
    } catch (error) {
      if (error instanceof ValidationException) {
        throw error;
      }
      this.logger.error(
        `Error updating test case: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Update multiple test cases in batch
   */
  async updateBatch(
    updates: { id: string; dto: UpdateTestCaseReqDto }[],
    updaterId: string,
  ): Promise<number> {
    if (!updates.length) {
      return 0;
    }

    try {
      const bulkOperations = updates.map((update) => ({
        updateOne: {
          filter: { _id: update.id },
          update: {
            ...update.dto,
            updatedBy: updaterId,
          },
        },
      }));

      const result = await this.testCaseModel.bulkWrite(bulkOperations);
      return result.modifiedCount;
    } catch (error) {
      this.logger.error(
        `Error batch updating test cases: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Reorder test cases
   */
  async reorderTestCases(
    problemId: string,
    orderMap: { id: string; index: number }[],
    updaterId: string,
  ): Promise<boolean> {
    if (!orderMap.length) {
      return false;
    }

    try {
      const bulkOperations = orderMap.map((item) => ({
        updateOne: {
          filter: { _id: item.id, problem: problemId },
          update: {
            $set: {
              index: item.index,
              updatedBy: updaterId,
              updatedAt: new Date(),
            },
          },
        },
      }));

      const result = await this.testCaseModel.bulkWrite(bulkOperations);
      return result.modifiedCount > 0;
    } catch (error) {
      this.logger.error(
        `Error reordering test cases: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }

  /**
   * Create test cases from zip file
   */
  async createTestCasesFromZip(
    problemId: string,
    file: Express.Multer.File,
    creatorId: string,
  ): Promise<TestCaseResDto[]> {
    try {
      const lastTestCase = await this.testCaseModel
        .findOne({ problem: problemId })
        .sort({ index: -1 })
        .exec();

      let currentIndex = lastTestCase ? lastTestCase.index + 1 : 1;

      const files = unzipTextFiles(file.buffer);
      const testCaseMap: Record<number, { input?: string; output?: string }> =
        {};

      for (const f of files) {
        const parts = f.name.split(/[\\/]/);
        const baseName = parts.pop();
        if (!baseName) continue;
        const parsed = parseFileName(baseName);
        if (!parsed) continue;

        const { index, type } = parsed;

        if (!testCaseMap[index]) {
          testCaseMap[index] = {};
        }

        if (type === 'inp') {
          if (testCaseMap[index].input !== undefined) {
            throw new BadRequestException(
              `Duplicate input file for test case ${index}`,
            );
          }
          testCaseMap[index].input = f.content;
        }

        if (type === 'out') {
          if (testCaseMap[index].output !== undefined) {
            throw new BadRequestException(
              `Duplicate output file for test case ${index}`,
            );
          }
          testCaseMap[index].output = f.content;
        }
      }

      if (Object.keys(testCaseMap).length === 0) {
        throw new BadRequestException(
          'The zip file does not contain a valid .inp/.out file.',
        );
      }

      const sortedIndexes = Object.keys(testCaseMap)
        .map(Number)
        .sort((a, b) => a - b);

      const createdTestCases = [];

      for (const idx of sortedIndexes) {
        const tc = testCaseMap[idx];

        if (!tc.input || !tc.output) {
          throw new BadRequestException(
            `Test case ${idx} is missing input or output.`,
          );
        }

        const created = await this.testCaseModel.create({
          input: tc.input,
          output: tc.output,
          explanation: '',
          isSample: false,
          tag: '',
          problem: problemId,
          createdBy: creatorId,
          index: currentIndex++,
        });

        createdTestCases.push(created);
      }

      const plainTestCases = createdTestCases.map((tc) =>
        _.omit(
          typeof (tc as any).toObject === 'function'
            ? (tc as any).toObject()
            : tc,
          ['__v'],
        ),
      );

      return plainToInstance(TestCaseResDto, plainTestCases, {
        enableCircularCheck: true,
      });
    } catch (error) {
      this.logger.error(
        `Error creating test cases from zip: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
