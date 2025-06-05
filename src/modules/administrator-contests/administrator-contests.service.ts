import { ForbiddenException, Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Contest } from '@/schemas/contest.schema';
import { FilterQuery, Model } from 'mongoose';
import { TestCase } from '@/schemas/test-case.schema';
import { Submission } from '@/schemas/submission.schema';
import {
  RoleShareContestEnum,
  RoleShareProblemEnum,
  StatusContestEnum,
  StatusSubmissionEnum,
} from '@/constants/entity.enum.constant';
import convertSlugToId from '@/helpers/convertSlugToId';
import { ValidationException } from '@/exceptions/validation.exception';
import { ErrorCode } from '@/constants/error-code.constant';
import { CreateContestReqDto } from '@/modules/contests/dto/create-contest.req.dto';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { withDatabaseRetry } from '@/utils/database-retry';
import { plainToInstance } from 'class-transformer';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { paginate } from '@/utils/offset-pagination';
import { UpdateContestReqDto } from '@/modules/contests/dto/update-contest.req.dto';
import { AddProblemContestReqDto } from '@/modules/contests/dto/add-problem-contest.req.dto';
import { AddModSharedReqDto } from '@/modules/contests/dto/add-mod-shared.req.dto';
import { omit } from 'lodash';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  CONTEST_PERMISSION_CACHE_PREFIX,
  CONTEST_PERMISSION_CACHE_TTL,
} from '@/constants/cache.constant';
import { AdministratorProblemsService } from '@/modules/administrator-problems/administrator-problems.service';

@Injectable()
export class AdministratorContestsService {
  private readonly logger = new Logger(AdministratorContestsService.name);
  constructor(
    @InjectModel(Contest.name) private readonly contestModel: Model<Contest>,
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    private readonly problemsService: AdministratorProblemsService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async checkAuthorizedUser(
    contestId: string,
    userId: string,
    role: RoleShareContestEnum | 'OWNER',
  ) {
    contestId = convertSlugToId(contestId);
    const key = `${CONTEST_PERMISSION_CACHE_PREFIX}${contestId}:${userId}:${role}`;
    const cached = await this.cacheManager.get<boolean>(key);

    if (cached === false) {
      throw new ForbiddenException();
    }

    if (cached === true) {
      return this.contestModel.findById(contestId);
    }

    const contest = await this.contestModel.findById(contestId).lean().exec();
    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    let allowed = false;
    const ownerId = contest.createdBy.toString();
    switch (role) {
      case 'OWNER':
        allowed = ownerId === userId;
        break;
      case RoleShareContestEnum.VIEW:
        allowed =
          contest.status === StatusContestEnum.PUBLIC ||
          ownerId === userId ||
          contest.sharedWith.some((s) => s.user.toString() === userId);
        break;
      default: // EDIT
        allowed =
          ownerId === userId ||
          contest.sharedWith.some(
            (s) =>
              s.user.toString() === userId &&
              s.role === RoleShareContestEnum.EDIT,
          );
    }

    await this.cacheManager.set(key, allowed, CONTEST_PERMISSION_CACHE_TTL);
    if (!allowed) {
      throw new ForbiddenException();
    }
    return contest;
  }

  async create(
    dto: CreateContestReqDto,
    creatorId: string,
  ): Promise<ContestResDto> {
    try {
      const newContest = await withDatabaseRetry(
        () =>
          this.contestModel.create({
            ...dto,
            createdBy: creatorId,
          }),
        3,
        this.logger,
        'creating contest',
      );

      const savedContest = await withDatabaseRetry(
        () => newContest.save(),
        3,
        this.logger,
        'saving contest',
      );

      return plainToInstance(
        ContestResDto,
        savedContest.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(`Error in create: ${error.message}`, error.stack);
      throw error;
    }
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

  async findOne(
    slug: string,
    userId: string,
    isPreview: boolean = true,
  ): Promise<ContestResDto> {
    const id = convertSlugToId(slug);

    await this.checkAuthorizedUser(
      id,
      userId,
      isPreview ? RoleShareContestEnum.VIEW : RoleShareContestEnum.EDIT,
    );

    const contest = await this.contestModel.findOne({
      _id: id,
    });

    const contestJson = omit(contest.toJSON({ flattenObjectIds: true }), []);

    return plainToInstance(
      ContestResDto,
      {
        ...contestJson,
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
    await this.checkAuthorizedUser(
      convertSlugToId(contestSlug),
      updaterId,
      RoleShareContestEnum.EDIT,
    );

    const contest = await this.contestModel.findOne({
      _id: convertSlugToId(contestSlug),
    });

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

    // Extract problem IDs for later use
    //const problemIds = contest.problems.map((item) => item.problem._id);

    // Build map of problem info for the response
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

    // Extract user IDs from signups
    const userIds = contest.signUps.map((item) => item.user._id);

    if (userIds.length === 0) {
      return { data: [] };
    }

    // Use aggregation to efficiently query all submissions for contest participants at once
    const submissionsAggregation = await this.submissionModel.aggregate([
      {
        $match: {
          contest: contest._id,
          user: { $in: userIds },
          isTest: false,
        },
      },
      {
        $sort: { createdAt: -1 }, // Sort by createdAt descending for each submission
      },
      {
        $group: {
          _id: {
            userId: '$user',
            problemId: '$problem',
          },
          submissions: {
            $push: {
              _id: '$_id',
              status: '$status',
              createdAt: '$createdAt',
            },
          },
          isPassed: {
            $max: {
              $cond: [
                { $eq: ['$status', StatusSubmissionEnum.Accepted] },
                1,
                0,
              ],
            },
          },
          firstPassTime: {
            $min: {
              $cond: [
                { $eq: ['$status', StatusSubmissionEnum.Accepted] },
                '$createdAt',
                null,
              ],
            },
          },
          failedCount: {
            $sum: {
              $cond: [
                { $ne: ['$status', StatusSubmissionEnum.Accepted] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $group: {
          _id: '$_id.userId',
          problemResults: {
            $push: {
              problemId: '$_id.problemId',
              submissions: '$submissions',
              isPassed: { $eq: ['$isPassed', 1] },
              failedCount: '$failedCount',
              time: '$firstPassTime',
            },
          },
          solvedCount: {
            $sum: { $cond: [{ $eq: ['$isPassed', 1] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo',
        },
      },
      {
        $unwind: '$userInfo',
      },
      {
        $project: {
          _id: 1,
          email: '$userInfo.email',
          name: '$userInfo.name',
          avatar: '$userInfo.avatar',
          problemResults: 1,
          solved: '$solvedCount',
        },
      },
      {
        $sort: { name: 1 }, // Sort by name for consistent ordering
      },
    ]);

    // Process aggregation results into the expected format
    const leaderboard = submissionsAggregation.map((userResult) => {
      const userData = {
        _id: userResult._id.toString(),
        email: userResult.email,
        name: userResult.name,
        avatar: userResult.avatar,
        solved: userResult.solved,
      };

      // Add problem specific data
      userResult.problemResults.forEach((probResult) => {
        const problemId = probResult.problemId.toString();
        const problemInfo = problems[problemId];

        if (problemInfo) {
          userData[problemId] = {
            _id: problemId,
            name: problemInfo.name,
            slug: problemInfo.slug,
            submissions: probResult.submissions,
            failedCount: probResult.failedCount,
            isPassed: probResult.isPassed,
            time: probResult.time,
          };
        }
      });

      // Add empty placeholder for problems with no submissions
      Object.values(problems).forEach((problem) => {
        if (!userData[problem._id]) {
          userData[problem._id] = {
            _id: problem._id,
            name: problem.name,
            slug: problem.slug,
            submissions: [],
            failedCount: 0,
            isPassed: false,
          };
        }
      });

      return userData;
    });

    // Add users with no submissions
    const submittedUserIds = new Set(leaderboard.map((user) => user._id));

    const nonSubmittingUsers = contest.signUps
      .filter((signup) => !submittedUserIds.has(signup.user._id.toString()))
      .map((signup) => {
        const user = signup.user;
        const userData = {
          _id: user._id.toString(),
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          solved: 0,
        };

        // Add empty placeholders for all problems
        Object.values(problems).forEach((problem) => {
          userData[problem._id] = {
            _id: problem._id,
            name: problem.name,
            slug: problem.slug,
            submissions: [],
            failedCount: 0,
            isPassed: false,
          };
        });

        return userData;
      });

    // Combine and sort all users
    const allUsers = [...leaderboard, ...nonSubmittingUsers]
      .filter((item) => !!item.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      data: allUsers,
    };
  }

  async getScoreboard(slug: string, userId: string) {
    const contest = await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT, // Changed to EDIT for stricter access
    );

    // Build map of problem info for the response
    const problems = contest.problems.reduce(
      (acc, item) => {
        const problem = item.problem as any; // Cast to any to access potential fields not strictly typed in Contest schema
        const key = problem._id.toString();
        acc[key] = {
          _id: key,
          name: problem.name,
          slug: problem.slug,
          maxScore: item.maxScore,
          difficulty: problem.difficulty, // Added difficulty
          timeLimit: problem.timeLimit, // Added timeLimit
          memoryLimit: problem.memoryLimit, // Added memoryLimit
        };
        return acc;
      },
      {} as {
        [key: string]: {
          _id: string;
          name: string;
          slug: string;
          maxScore: number;
          difficulty?: any; // Added difficulty type (use specific type if known)
          timeLimit?: number; // Added timeLimit type
          memoryLimit?: number; // Added memoryLimit type
        };
      },
    );

    // Extract user IDs from signups
    const userIds = contest.signUps.map((item) => item.user._id);

    if (userIds.length === 0) {
      return { data: [] };
    }

    // Use aggregation to efficiently query all submissions for contest participants at once
    const submissionsAggregation = await this.submissionModel.aggregate([
      {
        $match: {
          contest: contest._id,
          user: { $in: userIds },
          isTest: false,
        },
      },
      {
        $sort: { createdAt: -1 }, // Sort by createdAt descending
      },
      {
        $group: {
          _id: {
            userId: '$user',
            problemId: '$problem',
          },
          submissions: {
            $push: {
              _id: '$_id',
              status: '$status',
              createdAt: '$createdAt',
            },
          },
          isPassed: {
            $max: {
              $cond: [
                { $eq: ['$status', StatusSubmissionEnum.Accepted] },
                1,
                0,
              ],
            },
          },
          lastSubmittedAt: { $first: '$createdAt' }, // Get the latest submission time
          submissionCount: { $sum: 1 }, // Count all submissions for this problem
        },
      },
      {
        $group: {
          _id: '$_id.userId',
          problemResults: {
            $push: {
              problemId: '$_id.problemId',
              submissions: '$submissions', // Keep submissions if needed for detailed view, otherwise can be removed
              isPassed: { $eq: ['$isPassed', 1] },
              lastSubmittedAt: '$lastSubmittedAt',
              submissionCount: '$submissionCount',
            },
          },
        },
      },
      {
        $lookup: {
          from: 'users', // Make sure this matches your users collection name
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo',
        },
      },
      {
        $unwind: '$userInfo',
      },
      {
        $project: {
          _id: 1,
          email: '$userInfo.email',
          name: '$userInfo.name',
          avatar: '$userInfo.avatar',
          problemResults: 1,
        },
      },
      {
        $sort: { 'userInfo.name': 1 }, // Sort by name for consistent ordering
      },
    ]);

    // Process aggregation results into the expected format
    const scoreboard = submissionsAggregation.map((userResult) => {
      const userData: any = {
        _id: userResult._id.toString(),
        email: userResult.email,
        name: userResult.name,
        avatar: userResult.avatar,
        problems: {}, // Store problem results in a nested object
      };

      // Add problem specific data
      Object.values(problems).forEach((problemInfo) => {
        const probResult = userResult.problemResults.find(
          (pr) => pr.problemId.toString() === problemInfo._id,
        );

        if (probResult) {
          userData.problems[problemInfo._id] = {
            _id: problemInfo._id,
            name: problemInfo.name,
            slug: problemInfo.slug,
            maxScore: problemInfo.maxScore,
            difficulty: problemInfo.difficulty,
            timeLimit: problemInfo.timeLimit,
            memoryLimit: problemInfo.memoryLimit,
            isPassed: probResult.isPassed,
            submissionCount: probResult.submissionCount,
            lastSubmittedAt: probResult.lastSubmittedAt,
            // submissions: probResult.submissions, // Optionally include detailed submissions
          };
        } else {
          // Problem not attempted by this user
          userData.problems[problemInfo._id] = {
            _id: problemInfo._id,
            name: problemInfo.name,
            slug: problemInfo.slug,
            maxScore: problemInfo.maxScore,
            difficulty: problemInfo.difficulty,
            timeLimit: problemInfo.timeLimit,
            memoryLimit: problemInfo.memoryLimit,
            isPassed: false,
            submissionCount: 0,
            lastSubmittedAt: null,
            // submissions: [],
          };
        }
      });
      return userData;
    });

    // Add users with no submissions at all
    const submittedUserIds = new Set(scoreboard.map((user) => user._id));
    const nonSubmittingUsers = contest.signUps
      .filter((signup) => !submittedUserIds.has(signup.user._id.toString()))
      .map((signup) => {
        const user = signup.user as any; // Cast to any if type is too strict for direct access
        const userData: any = {
          _id: user._id.toString(),
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          problems: {},
        };

        // Add empty placeholders for all problems
        Object.values(problems).forEach((problemInfo) => {
          userData.problems[problemInfo._id] = {
            _id: problemInfo._id,
            name: problemInfo.name,
            slug: problemInfo.slug,
            maxScore: problemInfo.maxScore,
            difficulty: problemInfo.difficulty,
            timeLimit: problemInfo.timeLimit,
            memoryLimit: problemInfo.memoryLimit,
            isPassed: false,
            submissionCount: 0,
            lastSubmittedAt: null,
            // submissions: [],
          };
        });
        return userData;
      });

    // Combine and sort all users
    const allUsers = [...scoreboard, ...nonSubmittingUsers]
      .filter((item) => !!item.name) // Ensure user has a name (email will also exist if name does)
      .sort((a, b) => a.email.localeCompare(b.email)); // Sort by email

    return {
      data: allUsers,
    };
  }
}
