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
  StatusSubmissionEnum,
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
import _ from 'lodash';
import { AddModSharedReqDto } from '@/modules/contests/dto/add-mod-shared.req.dto';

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
    contestId = convertSlugToId(contestId);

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
            isTest: false,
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

    const isSignedUp =
      contest.signUps.some((item) => item?.user?._id?.toString() === userId) ||
      userId === contest.createdBy._id.toString() ||
      contest.sharedWith.some((item) => item.user._id.toString() === userId);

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
        updatedBy: userId,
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
        updatedBy: userId,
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

  async addModerators(
    contestSlug: string,
    dto: AddModSharedReqDto,
    updaterId: string,
  ) {
    const contest = await this.checkAuthorizedUser(
      convertSlugToId(contestSlug),
      updaterId,
      RoleShareContestEnum.EDIT,
    );

    if (dto.userId === contest.createdBy._id.toString()) {
      return plainToInstance(
        ContestResDto,
        contest.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    }

    const existingUser = contest.sharedWith.find(
      (item) => item.user._id.toString() === dto.userId,
    );

    if (existingUser) {
      existingUser.role = dto.role;
      const res = await this.contestModel.findOneAndUpdate(
        { _id: convertSlugToId(contestSlug) },
        {
          $set: {
            'sharedWith.$[elem].role': dto.role,
          },
          updatedBy: updaterId,
        },
        {
          arrayFilters: [{ 'elem.user': dto.userId }],
          new: true,
        },
      );

      return plainToInstance(
        ContestResDto,
        res.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } else {
      const res = await this.contestModel.findOneAndUpdate(
        {
          _id: convertSlugToId(contestSlug),
        },
        {
          $push: {
            sharedWith: {
              user: dto.userId,
              role: dto.role,
            },
          },
          updatedBy: updaterId,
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

  async removeModerator(contestSlug: string, userId: string, modId: string) {
    const contestId = convertSlugToId(contestSlug);

    await this.checkAuthorizedUser(contestId, userId, 'OWNER');

    const res = await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
      },
      {
        $pull: {
          sharedWith: {
            user: modId,
          },
        },
        updatedBy: userId,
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

  async getLeaderboard(slug: string, userId: string) {
    const contest = await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    const problems = contest.problems.reduce(
      (acc, item) => {
        const problem = item.problem;
        const key = problem._id.toString();
        acc[key] = {
          _id: key,
          name: problem.name,
          slug: problem.slug,
        };
        return acc;
      },
      {} as { [key: string]: { _id: string; name: string; slug: string } },
    );

    const signUps = contest.signUps.map((item) => item.user);

    const leaderboard: any[] = signUps
      .map((user) => ({
        _id: user._id.toString(),
        email: user.email,
        name: user.name,
        avatar: user.avatar,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const item of leaderboard) {
      const submissions = await this.submissionModel.find({
        contest: contest._id,
        user: item._id,
        isTest: false,
      });

      const problemGroup: { [key: string]: any[] } = submissions.reduce(
        (acc, submission) => {
          const problemId = submission.problem.toString();
          if (!acc[problemId]) {
            acc[problemId] = [];
          }
          acc[problemId].push(submission);
          return acc;
        },
        {} as { [key: string]: any[] },
      );

      for (const [problemId, submissions] of Object.entries(problemGroup)) {
        if (!problems[problemId]) {
          continue;
        }
        item[problemId] = {
          _id: problemId,
          name: problems[problemId].name,
          slug: problems[problemId].slug,
          submissions: submissions
            .map((submission) =>
              _.pick(submission, ['_id', 'status', 'createdAt']),
            )
            .sort(
              (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
            ) as any[],
          failedCount: submissions.filter(
            (submission) => submission.status !== StatusSubmissionEnum.Accepted,
          ).length,
          isPassed: submissions.some(
            (submission) => submission.status === StatusSubmissionEnum.Accepted,
          ),
          time: submissions.find(
            (submission) => submission.status === StatusSubmissionEnum.Accepted,
          )?.createdAt,
        };
      }

      for (const problem of Object.values(problems)) {
        if (!item[problem._id]) {
          item[problem._id] = {
            _id: problem._id,
            name: problem.name,
            slug: problem.slug,
            submissions: [],
            failedCount: 0,
            isPassed: false,
          };
        }
      }

      item.solved = Object.values(item).filter(
        (problem: any) => problem?._id && problem?.isPassed,
      ).length;
    }

    return {
      data: leaderboard,
    };
  }
}
