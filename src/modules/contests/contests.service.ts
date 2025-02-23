import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Contest } from '@/schemas/contest.schema';
import { FilterQuery, HydratedDocument, Model } from 'mongoose';
import { CreateContestReqDto } from '@/modules/contests/dto/create-contest.req.dto';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { plainToInstance } from 'class-transformer';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import {
  RoleShareContestEnum,
  RoleShareProblemEnum,
  StatusContestEnum,
} from '@/constants/entity.enum.constant';
import { paginate } from '@/utils/offset-pagination';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import convertSlugToId from '@/helpers/convertSlugToId';
import { UpdateContestReqDto } from '@/modules/contests/dto/update-contest.req.dto';
import { ProblemsService } from '@/modules/problems/problems.service';
import { AddProblemContestReqDto } from '@/modules/contests/dto/add-problem-contest.req.dto';
import { TestCase } from '@/schemas/test-case.schema';
import { Submission } from '@/schemas/submission.schema';

@Injectable()
export class ContestsService {
  constructor(
    @InjectModel(Contest.name) private readonly contestModel: Model<Contest>,
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    private readonly problemsService: ProblemsService,
  ) {}

  async checkAuthorizedUser(
    contestId: string,
    userId: string,
    role: RoleShareContestEnum | 'OWNER',
  ): Promise<HydratedDocument<Contest>> {
    const contest = await this.contestModel.findById(contestId);
    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    let isAuthorized = false;

    if (role === 'OWNER') {
      isAuthorized = contest.createdBy._id.toString() === userId;
    } else if (role === RoleShareContestEnum.VIEW) {
      isAuthorized =
        contest.status === StatusContestEnum.PUBLIC ||
        contest.createdBy._id.toString() === userId ||
        contest.sharedWith.some((item) => item.user._id.toString() === userId);
    } else {
      isAuthorized =
        contest.createdBy._id.toString() === userId ||
        contest.sharedWith.some(
          (item) =>
            item.user._id.toString() === userId &&
            item.role === RoleShareContestEnum.EDIT,
        );
    }

    if (!isAuthorized) {
      throw new ForbiddenException();
    }

    return contest;
  }

  async create(
    dto: CreateContestReqDto,
    creatorId: string,
  ): Promise<ContestResDto> {
    const newProblem = await this.contestModel.create({
      ...dto,
      createdBy: creatorId,
    });

    const savedProblem = await newProblem.save();

    return plainToInstance(
      ContestResDto,
      savedProblem.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  async findMany(
    reqDto: ListContestReqDto,
    userId: string,
  ): Promise<OffsetPaginatedDto<ContestResDto>> {
    const queries: FilterQuery<Contest> = {
      $or: [
        {
          createdBy: userId,
        },
        {
          'sharedWith.user': userId,
        },
      ],
    };
    if (reqDto.q) {
      queries.$text = { $search: reqDto.q };
    }
    if (reqDto.published) {
      queries.status = {
        $ne: StatusContestEnum.DRAFT,
      };
      queries.$or.push({
        status: StatusContestEnum.PUBLIC,
      });
    }

    const [entities, metaDto] = await paginate<Contest>(
      this.contestModel,
      reqDto,
      queries,
      {
        skipCount: false,
        takeAll: false,
      },
    );

    return new OffsetPaginatedDto(
      plainToInstance(
        ContestResDto,
        entities.map((contest) => contest.toJSON({ flattenObjectIds: true })),
        { enableCircularCheck: true },
      ),
      metaDto,
    );
  }

  async findOne(slug: string, userId: string): Promise<ContestResDto> {
    const id = convertSlugToId(slug);

    const contest = await this.checkAuthorizedUser(
      id,
      userId,
      RoleShareContestEnum.VIEW,
    );

    const problems: object[] = [];

    for (let i = 0; i < contest.problems.length; i++) {
      const problem: any = contest.problems[i].problem.toJSON({
        flattenObjectIds: true,
      });
      problem.samples = await this.testCaseModel
        .find(
          {
            problem: problem._id,
            isSample: true,
          },
          {},
          { autopopulate: false },
        )
        .select('-problem -createdBy -updatedBy -createdAt -updatedAt -__v');

      const latestSubmission = await this.submissionModel
        .findOne(
          {
            contest: id,
            problem: problem._id,
            user: userId,
          },
          {},
          { autopopulate: false },
        )
        .sort({ createdAt: -1 });

      if (latestSubmission) {
        problem.latestSubmission = latestSubmission.status;
      }

      problems.push({
        problem,
        maxScore: contest.problems[i].maxScore,
      });
    }

    const isSignedUp = contest.signUps.some(
      (item) => item.user.toString() === userId,
    );

    return plainToInstance(
      ContestResDto,
      {
        ...contest.toJSON({ flattenObjectIds: true }),
        problems,
        isSignedUp,
      },
      { enableCircularCheck: true },
    );
  }

  async update(
    slug: string,
    dto: UpdateContestReqDto,
    userId: string,
  ): Promise<ContestResDto> {
    const id = convertSlugToId(slug);
    await this.checkAuthorizedUser(id, userId, RoleShareContestEnum.EDIT);

    const updatedContest = await this.contestModel.findByIdAndUpdate(
      id,
      {
        ...dto,
        updatedBy: userId,
      },
      { new: true },
    );

    return plainToInstance(
      ContestResDto,
      updatedContest.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  async delete(slug: string, userId: string): Promise<void> {
    const id = convertSlugToId(slug);
    await this.checkAuthorizedUser(id, userId, 'OWNER');

    await this.contestModel.findByIdAndDelete(id);
  }

  async signUpContest(slug: string, userId: string) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.VIEW,
    );

    const res = await this.contestModel.findOneAndUpdate(
      {
        _id: convertSlugToId(slug),
      },
      {
        $addToSet: {
          signUps: {
            user: userId,
            signUpTime: new Date(),
          },
        },
      },
      {
        new: true,
      },
    );

    return plainToInstance(
      ContestResDto,
      res.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  async addProblemToContest(
    contestSlug: string,
    dto: AddProblemContestReqDto,
    userId: string,
  ): Promise<ContestResDto> {
    const contestId = convertSlugToId(contestSlug);

    const contest = await this.checkAuthorizedUser(
      contestId,
      userId,
      RoleShareContestEnum.EDIT,
    );

    if (
      contest.problems.some(
        (item) => item.problem._id.toString() === dto.problemId,
      )
    ) {
      throw new ValidationException(ErrorCode.PROBLEM_ALREADY_ADDED);
    }

    await this.problemsService.checkAuthorizedUser(
      dto.problemId,
      userId,
      RoleShareProblemEnum.VIEW,
    );

    const res = await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
      },
      {
        $push: {
          problems: {
            problem: dto.problemId,
            maxScore: dto.maxScore,
          },
        },
      },
      {
        new: true,
      },
    );

    return plainToInstance(
      ContestResDto,
      res.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }

  async removeProblemFromContest(
    contestSlug: string,
    problemId: string,
    userId: string,
  ): Promise<ContestResDto> {
    const contestId = convertSlugToId(contestSlug);

    const contest = await this.checkAuthorizedUser(
      contestId,
      userId,
      RoleShareContestEnum.EDIT,
    );

    if (
      !contest.problems.some(
        (item) => item.problem._id.toString() === problemId,
      )
    ) {
      throw new ValidationException(ErrorCode.PROBLEM_NOT_FOUND);
    }

    const res = await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
      },
      {
        $pull: {
          problems: {
            problem: problemId,
          },
        },
      },
      {
        new: true,
      },
    );

    return plainToInstance(
      ContestResDto,
      res.toJSON({ flattenObjectIds: true }),
      { enableCircularCheck: true },
    );
  }
}
