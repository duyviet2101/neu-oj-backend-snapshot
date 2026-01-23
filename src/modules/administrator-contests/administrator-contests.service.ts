import {
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Contest } from '@/schemas/contest.schema';
import { FilterQuery, Model } from 'mongoose';
import { TestCase } from '@/schemas/test-case.schema';
import { Submission } from '@/schemas/submission.schema';
import {
  AdminList,
  ExamineeAccessModeEnum,
  RoleShareContestEnum,
  RoleShareProblemEnum,
  StatusContestEnum,
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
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
import { omit, pick } from 'lodash';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  CONTEST_PERMISSION_CACHE_PREFIX,
  CONTEST_PERMISSION_CACHE_TTL,
} from '@/constants/cache.constant';
import { AdministratorProblemsService } from '@/modules/administrator-problems/administrator-problems.service';
import { UsersService } from '@/modules/users/users.service';
import { SubmissionsService } from '@/modules/submissions/submissions.service';
import { ReorderProblemContestReqDto } from '@/modules/contests/dto/reorder-problem-contest-req.dto';
import {
  RemoveExamineeReqDto,
  RemoveExamineeTypeEnum,
} from './dto/remove-examinee.req.dto';
import { UpdateTimeSignUpReqDto } from './dto/update-time-sign-up.req.dto';
import { SaveExamineeSettingReqDto } from './dto/save-examinee-setting.req.dto';

@Injectable()
export class AdministratorContestsService {
  private readonly logger = new Logger(AdministratorContestsService.name);

  constructor(
    @InjectModel(Contest.name) private readonly contestModel: Model<Contest>,
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    @Inject(forwardRef(() => AdministratorProblemsService))
    private readonly problemsService: AdministratorProblemsService,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => SubmissionsService))
    private readonly submissionsService: SubmissionsService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async checkAuthorizedUser(
    contestId: string,
    userId: string,
    role: RoleShareContestEnum | 'OWNER',
  ) {
    contestId = convertSlugToId(contestId);
    if (AdminList.includes(userId)) {
      return this.contestModel.findOne({
        _id: convertSlugToId(contestId),
      });
    }
    const key = `${CONTEST_PERMISSION_CACHE_PREFIX}${contestId}:${userId}:${role}`;
    const cached = await this.cacheManager.get<boolean>(key);

    if (cached === false) {
      throw new ForbiddenException();
    }

    if (cached === true) {
      return this.contestModel.findOne({
        _id: convertSlugToId(contestId),
      });
    }

    const contest = await this.contestModel
      .findOne({
        _id: convertSlugToId(contestId),
      })
      .lean()
      .exec();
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
    if (AdminList.includes(userId)) {
      queries.$or.push({ createdBy: { $ne: null } });
    }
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

  async findByProblem(id: string): Promise<boolean> {
    const contest = await this.contestModel.findOne({
      'problems.problem': id,
    });

    return !!contest;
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

    const maxIndex = Math.max(
      -1,
      ...contest.problems.map((item) => item.index),
    );

    const res = await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
      },
      {
        $push: {
          problems: {
            index: maxIndex + 1,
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

  async reorderProblemsInContest(
    contestSlug: string,
    dto: ReorderProblemContestReqDto,
    userId: string,
  ) {
    const contestId = convertSlugToId(contestSlug);

    await this.checkAuthorizedUser(
      contestId,
      userId,
      RoleShareContestEnum.EDIT,
    );

    const bulkOps = dto.problems.map((item) => ({
      updateOne: {
        filter: {
          _id: contestId,
          'problems.problem': convertSlugToId(item.problemId),
        },
        update: {
          $set: {
            'problems.$.index': item.newIndex,
          },
          $setOnInsert: {
            updatedBy: userId,
          },
        },
      },
    }));

    await this.contestModel.bulkWrite(bulkOps);

    const updatedContest = await this.contestModel.findOne({
      _id: convertSlugToId(contestId),
    });

    return plainToInstance(
      ContestResDto,
      updatedContest.toJSON({ flattenObjectIds: true }),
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

  async getContestWithProblems(contestId: string): Promise<any> {
    const contest = await this.contestModel
      .findOne({
        _id: convertSlugToId(contestId),
      })
      .populate({
        path: 'problems.problem',
        select:
          'name slug problemStatement inputFormat outputFormat constraints',
      })
      .populate('signUps.user', 'name email avatar')
      .lean()
      .exec();

    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    contest.signUps = contest.signUps.filter(
      (signup) => !!signup.user && !!signup.user._id,
    );

    return contest;
  }

  async getLeaderboard(slug: string, userId: string) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    // Load contest with populated problems to get name and slug
    const contest = await this.contestModel
      .findOne({ _id: convertSlugToId(slug) })
      .populate('problems.problem', 'name slug')
      .populate('signUps.user', 'name email avatar')
      .lean()
      .exec();

    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    await this.submissionsService.updateSubmissionByContest(
      convertSlugToId(slug),
    );

    // Extract problem IDs for later use
    //const problemIds = contest.problems.map((item) => item.problem._id);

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

    // Create user map from populated signUps for faster lookup
    // const userMap = contest.signUps.reduce(
    //   (acc, signup) => {
    //     const user = signup.user;
    //     acc[user._id.toString()] = {
    //       _id: user._id.toString(),
    //       email: user.email,
    //       name: user.name,
    //       avatar: user.avatar,
    //     };
    //     return acc;
    //   },
    //   {} as { [key: string]: any },
    // );

    // Extract user IDs from signups
    const userIds = contest.signUps
      .map((item) => item?.user?._id)
      .filter((id) => !!id);

    if (userIds.length === 0) {
      return { data: [] };
    }

    // Optimized aggregation - removed $lookup since we have user data
    const submissionsAggregation = await this.submissionModel.aggregate([
      {
        $match: {
          contest: contest._id,
          user: { $in: userIds },
          isTest: false,
        },
      },
      {
        $addFields: {
          // Calculate passed test cases count for each submission
          passedTestCasesCount: {
            $size: {
              $filter: {
                input: '$testCases',
                as: 'tc',
                cond: {
                  $eq: ['$$tc.status', StatusTestCaseSubmissionEnum.Accepted],
                },
              },
            },
          },
          totalTestCasesCount: { $size: '$testCases' },
          // Add a priority field: Accepted = 1, others = 0 for sorting
          isAccepted: {
            $cond: [{ $eq: ['$status', StatusSubmissionEnum.Accepted] }, 1, 0],
          },
        },
      },
      {
        $sort: {
          // Sort by: 1) Accepted status first, 2) Most passed test cases, 3) Latest submission
          isAccepted: -1,
          passedTestCasesCount: -1,
          createdAt: -1,
        },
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
          // Best submission data (first after sort = Accepted or most passed test cases)
          latestStatus: { $first: '$status' },
          latestSubmissionTime: { $first: '$createdAt' },
          // Test cases info for best submission
          latestTestCases: { $first: '$testCases' },

          // Count different types of submissions
          passedCount: {
            $sum: {
              $cond: [
                { $eq: ['$status', StatusSubmissionEnum.Accepted] },
                1,
                0,
              ],
            },
          },
          failedCount: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    [
                      StatusSubmissionEnum.WrongAnswer,
                      StatusSubmissionEnum.Error,
                    ],
                  ],
                },
                1,
                0,
              ],
            },
          },
          pendingCount: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$status',
                    [
                      StatusSubmissionEnum.InQueue,
                      StatusSubmissionEnum.Processing,
                    ],
                  ],
                },
                1,
                0,
              ],
            },
          },

          // First pass time (if any)
          firstPassTime: {
            $min: {
              $cond: [
                { $eq: ['$status', StatusSubmissionEnum.Accepted] },
                '$createdAt',
                null,
              ],
            },
          },

          // Total submission count
          totalSubmissions: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.userId',
          problemResults: {
            $push: {
              problemId: '$_id.problemId',
              submissions: '$submissions',
              // isPassed based on latest submission status
              isPassed: {
                $eq: ['$latestStatus', StatusSubmissionEnum.Accepted],
              },
              latestStatus: '$latestStatus',
              latestSubmissionTime: '$latestSubmissionTime',
              latestTestCases: '$latestTestCases',
              passedCount: '$passedCount',
              failedCount: '$failedCount',
              pendingCount: '$pendingCount',
              firstPassTime: '$firstPassTime',
              totalSubmissions: '$totalSubmissions',
            },
          },
          // Count problems solved (based on latest submission status)
          solvedCount: {
            $sum: {
              $cond: [
                { $eq: ['$latestStatus', StatusSubmissionEnum.Accepted] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    // Create submission results map for faster lookup
    const submissionsByUser = submissionsAggregation.reduce(
      (acc, userResult) => {
        acc[userResult._id.toString()] = {
          problemResults: userResult.problemResults,
          solved: userResult.solvedCount,
        };
        return acc;
      },
      {} as { [key: string]: any },
    );

    // Process all users (with or without submissions) efficiently
    const allUsers = contest.signUps
      .filter((signup) => !!signup.user?.name)
      .map((signup) => {
        const user = signup.user;
        const userId = user._id.toString();
        const userSubmissions = submissionsByUser[userId];

        const userData = {
          _id: userId,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          solved: userSubmissions?.solved || 0,
          totalScore: 0, // Will be calculated after processing all problems
        };

        // Create problem results map for faster lookup
        const problemResultsMap =
          userSubmissions?.problemResults?.reduce((acc, probResult) => {
            acc[probResult.problemId.toString()] = probResult;
            return acc;
          }, {}) || {};

        // Add all problems (with or without submissions)
        Object.values(problems).forEach((problem) => {
          const probResult = problemResultsMap[problem._id];

          // Calculate test case statistics from latest submission
          let passedTestCases = 0;
          let totalTestCases = 0;
          let score = 0;
          if (
            probResult?.latestTestCases &&
            Array.isArray(probResult.latestTestCases)
          ) {
            totalTestCases = probResult.latestTestCases.length;
            passedTestCases = probResult.latestTestCases.filter(
              (tc) => tc.status === StatusTestCaseSubmissionEnum.Accepted,
            ).length;

            // Calculate score: 100 if accepted (all tests passed), otherwise percentage
            if (probResult?.isPassed) {
              score = 100;
            } else if (totalTestCases > 0) {
              score = Math.round((passedTestCases / totalTestCases) * 100);
            }
          }

          // Add score to total
          userData.totalScore += score;

          userData[problem._id] = {
            _id: problem._id,
            name: problem.name,
            slug: problem.slug,
            submissions: probResult?.submissions || [],
            // Based on latest submission status
            isPassed: probResult?.isPassed || false,
            latestStatus: probResult?.latestStatus || null,
            latestSubmissionTime: probResult?.latestSubmissionTime || null,
            // Test case statistics for latest submission
            passedTestCases,
            totalTestCases,
            score,
            // Detailed submission counts
            passedCount: probResult?.passedCount || 0,
            failedCount: probResult?.failedCount || 0,
            pendingCount: probResult?.pendingCount || 0,
            totalSubmissions: probResult?.totalSubmissions || 0,
            // First pass time (for ranking/sorting purposes)
            firstPassTime: probResult?.firstPassTime || null,
          };
        });

        return userData;
      })
      .sort((a, b) => {
        // Sort by total score (descending)
        if (b.totalScore !== a.totalScore) {
          return b.totalScore - a.totalScore;
        }
        // If equal score, sort by number of solved problems (descending)
        if (b.solved !== a.solved) {
          return b.solved - a.solved;
        }
        // If equal, sort by name (ascending)
        return a.name.localeCompare(b.name);
      });

    return {
      data: allUsers,
      contest: {
        _id: contest._id.toString(),
        name: contest.name,
        slug: contest.slug,
        participantCount: allUsers.length,
        problems: Object.values(problems)
          .map((problem) => ({
            _id: problem._id,
            name: problem.name,
            slug: problem.slug,
          }))
          .sort((a, b) => a.name?.localeCompare(b?.name) || 0),
      },
    };
  }

  async getDataset(slug: string, userId: string) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    // Load contest with populated problems to get name and slug
    const contest = await this.contestModel
      .findOne({ _id: convertSlugToId(slug) })
      .populate('problems.problem', 'name slug')
      .populate('signUps.user', 'name email avatar')
      .lean()
      .exec();

    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    await this.submissionsService.updateSubmissionByContest(
      convertSlugToId(slug),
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

    // Extract user IDs from signups
    const userIds = contest.signUps
      .map((item) => item?.user?._id)
      .filter((id) => !!id);

    if (userIds.length === 0) {
      return { data: [] };
    }

    // Aggregation to get latest submission per user per problem with answer
    const submissionsAggregation = await this.submissionModel.aggregate([
      {
        $match: {
          contest: contest._id,
          user: { $in: userIds },
          isTest: false,
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $group: {
          _id: {
            userId: '$user',
            problemId: '$problem',
          },
          // Get the latest submission data
          latestSubmission: { $first: '$$ROOT' },
        },
      },
      {
        $group: {
          _id: '$_id.userId',
          problemResults: {
            $push: {
              problemId: '$_id.problemId',
              latestSubmission: '$latestSubmission',
            },
          },
        },
      },
    ]);

    // Create submission results map for faster lookup
    const submissionsByUser = submissionsAggregation.reduce(
      (acc, userResult) => {
        acc[userResult._id.toString()] = {
          problemResults: userResult.problemResults,
        };
        return acc;
      },
      {} as { [key: string]: any },
    );

    // Process all users with their submissions
    const allUsersPromises = contest.signUps
      .filter((signup) => !!signup.user?.name)
      .map(async (signup) => {
        const user = signup.user;
        const uId = user._id.toString();
        const userSubmissions = submissionsByUser[uId];

        const userData: any = {
          _id: uId,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
        };

        // Create problem results map for faster lookup
        const problemResultsMap =
          userSubmissions?.problemResults?.reduce((acc, probResult) => {
            acc[probResult.problemId.toString()] = probResult;
            return acc;
          }, {}) || {};

        // Process all problems (with or without submissions)
        const problemsDataPromises = Object.values(problems).map(
          async (problem) => {
            const probResult = problemResultsMap[problem._id];
            const latestSubmission = probResult?.latestSubmission;

            // Get detailed testcase status with error messages
            let testCasesDetails: any[] = [];
            if (latestSubmission?.testCases) {
              const testCasePromises = latestSubmission.testCases.map(
                async (tc: any) => {
                  const isError =
                    tc.status !== StatusTestCaseSubmissionEnum.Accepted &&
                    tc.status !== StatusTestCaseSubmissionEnum.InQueue &&
                    tc.status !== StatusTestCaseSubmissionEnum.Processing;

                  let errorMessage = null;
                  if (isError && tc.token) {
                    try {
                      const result =
                        await this.submissionsService.getResultRunCode(
                          tc.token,
                        );
                      errorMessage =
                        result.message ||
                        result.stderr ||
                        result.compile_output ||
                        null;
                    } catch (error) {
                      this.logger.warn(
                        `Failed to get result for token ${tc.token}: ${error.message}`,
                      );
                    }
                  }

                  return {
                    testCaseId: tc.testCase?.toString() || null,
                    status: tc.status,
                    token: tc.token,
                    type: tc.type,
                    errorMessage,
                  };
                },
              );

              testCasesDetails = await Promise.all(testCasePromises);
            }

            return {
              problemId: problem._id,
              name: problem.name,
              slug: problem.slug,
              // User's answer from latest submission
              answer: latestSubmission?.answer || null,
              language: latestSubmission?.language || null,
              isMultipleFiles: latestSubmission?.isMultipleFiles || false,
              latestStatus: latestSubmission?.status || null,
              latestSubmissionTime: latestSubmission?.createdAt || null,
              submissionId: latestSubmission?._id?.toString() || null,
              // Detailed testcase info
              testCases: testCasesDetails,
              passedTestCases: testCasesDetails.filter(
                (tc) => tc.status === StatusTestCaseSubmissionEnum.Accepted,
              ).length,
              totalTestCases: testCasesDetails.length,
            };
          },
        );

        const problemsData = await Promise.all(problemsDataPromises);

        // Add problems data to user
        problemsData.forEach((pd) => {
          userData[pd.problemId] = pd;
        });

        return userData;
      });

    const allUsers = await Promise.all(allUsersPromises);

    return {
      data: allUsers,
    };
  }

  async saveExamineeSettings(
    slug: string,
    dto: SaveExamineeSettingReqDto,
    userId: string,
  ) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    const contest = await this.contestModel.findOne({
      _id: convertSlugToId(slug),
    });

    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    const updateFields: Record<string, any> = {};

    if (dto.mode) {
      updateFields['settings.examinee.mode'] = dto.mode;

      if (dto.mode === ExamineeAccessModeEnum.FREE_ACCESS) {
        updateFields['settings.examinee.allowedUsers'] = [];
      } else {
        updateFields['settings.examinee.allowedUsers'] = contest.signUps.map(
          (signUp) => signUp.user._id.toString(),
        );
      }
    }

    if (dto.allowedUsers) {
      const users = await this.usersService.findManyByEmails(dto.allowedUsers);
      const userIds = users.map((user) => user._id);

      // Use $addToSet to add without duplicates
      await this.contestModel.updateOne(
        {
          _id: convertSlugToId(slug),
        },
        {
          $addToSet: {
            'settings.examinee.allowedUsers': { $each: userIds },
          },
        },
      );
    }

    if (Object.keys(updateFields).length > 0) {
      await this.contestModel.updateOne(
        {
          _id: convertSlugToId(slug),
        },
        {
          $set: updateFields,
        },
      );
    }

    return {};
  }

  async getExamineeSettings(slug: string, userId: string) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    const contest = await this.contestModel.findOne({
      _id: convertSlugToId(slug),
    });

    if (!contest?.settings?.examinee) {
      if (!contest.settings) {
        contest.settings = {
          examinee: {
            mode: ExamineeAccessModeEnum.FREE_ACCESS,
            allowedUsers: [],
          },
        };
      } else {
        contest.settings.examinee = {
          mode: ExamineeAccessModeEnum.FREE_ACCESS,
          allowedUsers: [],
        };
      }
    }
    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    if (
      contest.settings.examinee.mode ===
      ExamineeAccessModeEnum.RESTRICTED_ACCESS
    ) {
      const notSigned = contest.settings.examinee.allowedUsers.filter(
        (user) =>
          !contest.signUps.some(
            (signUp) => signUp.user._id.toString() === user._id.toString(),
          ),
      );
      contest.signUps = contest.signUps.concat(
        notSigned.map((user) => ({
          user,
          signUpTime: null,
          isLeaved: false,
          paddingTime: 0,
        })),
      );
    }

    contest.signUps = contest.signUps.sort((a, b) =>
      a.user.email.localeCompare(b.user.email),
    );

    return plainToInstance(
      ContestResDto,
      pick(contest.toJSON({ flattenObjectIds: true }), [
        'signUps',
        'settings.examinee',
        'startTime',
        'endTime',
        'duration',
      ]),
      {
        enableCircularCheck: true,
      },
    );
  }

  async removeExaminee(
    slug: string,
    dto: RemoveExamineeReqDto,
    userId: string,
  ) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    const pullOption = {};

    if (dto.type === RemoveExamineeTypeEnum.CLEAR_SIGNUP) {
      pullOption['signUps'] = {
        user: dto.examineeId,
      };
    } else if (dto.type === RemoveExamineeTypeEnum.REMOVE_USER) {
      pullOption['settings.examinee.allowedUsers'] = dto.examineeId;
      pullOption['signUps'] = {
        user: dto.examineeId,
      };
    }

    await this.contestModel.findOneAndUpdate(
      {
        _id: convertSlugToId(slug),
      },
      {
        $pull: pullOption,
      },
      {
        new: true,
      },
    );

    return {
      message: 'Signup removed successfully',
    };
  }

  async updateTimeSignUp(
    slug: string,
    dto: UpdateTimeSignUpReqDto,
    userId: string,
  ) {
    await this.checkAuthorizedUser(
      convertSlugToId(slug),
      userId,
      RoleShareContestEnum.EDIT,
    );

    const contestId = convertSlugToId(slug);

    // Find the contest and the specific examinee signup
    const contest = await this.contestModel.findOne({
      _id: contestId,
      'signUps.user': dto.examineeId,
    });

    if (!contest) {
      throw new ValidationException(ErrorCode.CONTEST_NOT_FOUND);
    }

    const signUpIndex = contest.signUps.findIndex(
      (signup) => signup.user._id.toString() === dto.examineeId,
    );

    if (signUpIndex === -1) {
      throw new ValidationException(ErrorCode.EXAMINEE_NOT_FOUND);
    }

    const currentSignUp = contest.signUps[signUpIndex];
    const currentSignUpTime = new Date(currentSignUp.signUpTime).getTime();
    const currentPaddingTime = currentSignUp.paddingTime || 0;

    // Calculate new values:
    // - dto.time > 0: extend time -> shift signUpTime forward (later) -> less elapsed = more remaining
    // - dto.time < 0: reduce time -> shift signUpTime backward (earlier) -> more elapsed = less remaining
    // The delta in minutes is subtracted from paddingTime so that:
    // newSignUpTime + newPaddingTime (in ms) = originalSignUpTime (when user first signed up)
    const deltaMs = dto.time * 60 * 1000;
    const newSignUpTime = new Date(currentSignUpTime + deltaMs);
    const newPaddingTime = currentPaddingTime - dto.time;

    // Update the specific signup entry
    const result = await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
        'signUps.user': dto.examineeId,
      },
      {
        $set: {
          'signUps.$.signUpTime': newSignUpTime,
          'signUps.$.paddingTime': newPaddingTime,
        },
        updatedBy: userId,
      },
      {
        new: true,
      },
    );

    const updatedSignUp = result.signUps.find(
      (signup) => signup.user._id.toString() === dto.examineeId,
    );

    return {
      message: 'Time updated successfully',
      data: {
        examineeId: dto.examineeId,
        signUpTime: updatedSignUp.signUpTime,
        paddingTime: updatedSignUp.paddingTime,
        adjustedMinutes: dto.time,
      },
    };
  }
}
