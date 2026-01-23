import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Contest } from '@/schemas/contest.schema';
import { FilterQuery, Model } from 'mongoose';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { plainToInstance } from 'class-transformer';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import {
  ExamineeAccessModeEnum,
  StatusContestEnum,
} from '@/constants/entity.enum.constant';
import { paginate } from '@/utils/offset-pagination';
import convertSlugToId from '@/helpers/convertSlugToId';
import { TestCase } from '@/schemas/test-case.schema';
import { Submission } from '@/schemas/submission.schema';
import moment from 'moment-timezone';

moment.tz.setDefault('Asia/Ho_Chi_Minh');

@Injectable()
export class ContestsService {
  constructor(
    @InjectModel(Contest.name) private readonly contestModel: Model<Contest>,
    @InjectModel(TestCase.name) private readonly testCaseModel: Model<TestCase>,
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
  ) {}

  async findMany(
    reqDto: ListContestReqDto,
    userId?: string,
  ): Promise<OffsetPaginatedDto<ContestResDto>> {
    const queries: FilterQuery<Contest> = {
      status: {
        $in: [StatusContestEnum.PUBLIC, StatusContestEnum.PUBLIC_WITH_PASSWORD],
      },
      $or: [
        {
          // startTime: { $lte: new Date() },
          endTime: { $gte: new Date() },
        },
        {
          startTime: null,
          endTime: null,
        },
      ],
    };

    if (reqDto.q) {
      queries.$text = { $search: reqDto.q };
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

    const res = plainToInstance(
      ContestResDto,
      entities.map((contest) => contest.toJSON({ flattenObjectIds: true })),
      { enableCircularCheck: true },
    );

    if (userId) {
      for (let i = 0; i < entities.length; i++) {
        const signedUp = entities[i].signUps.find(
          (item) => item?.user?._id?.toString() === userId,
        );

        res[i].isSignedUp = !!signedUp;
        res[i].userSignUpTime = signedUp ? signedUp.signUpTime : null;
        res[i].hasUserLeaved = signedUp ? signedUp.isLeaved : false;
      }
    }

    return new OffsetPaginatedDto(res, metaDto);
  }

  async findOne(slug: string, userId: string): Promise<ContestResDto> {
    const id = convertSlugToId(slug);
    const contest = await this.contestModel.findOne({
      _id: id,
      status: {
        $in: [StatusContestEnum.PUBLIC, StatusContestEnum.PUBLIC_WITH_PASSWORD],
      },
      $or: [
        { startTime: { $lte: new Date() }, endTime: { $gte: new Date() } },
        {
          startTime: null,
          endTime: null,
        },
      ],
    });

    if (contest) {
      contest.problems = contest.problems.filter(
        (problem) => problem !== null && problem.problem !== null,
      );
    } else {
      throw new NotFoundException(
        `Contest with slug '${slug}' not found or not public.`,
      );
    }

    const problems: object[] = [];

    for (let i = 0; i < contest?.problems?.length; i++) {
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
        index: contest.problems[i].index,
        problem,
        maxScore: contest.problems[i].maxScore,
      });
    }

    // const isEditor =
    //   userId === contest.createdBy._id.toString() ||
    //   contest.sharedWith.some((item) => item.user._id.toString() === userId);

    const signedUp = contest?.signUps?.find(
      (item) => item?.user?._id?.toString() === userId,
    );

    return plainToInstance(
      ContestResDto,
      {
        ...contest.toJSON({ flattenObjectIds: true }),
        problems,
        isSignedUp: !!signedUp,
        userSignUpTime: signedUp ? signedUp.signUpTime : null,
        hasUserLeaved: signedUp ? signedUp.isLeaved : false,
      },
      { enableCircularCheck: true },
    );
  }

  async signUpContest(
    slug: string,
    password: string,
    userId: string,
  ): Promise<ContestResDto> {
    const contestId = convertSlugToId(slug);
    const contest = await this.contestModel.findOne({
      _id: contestId,
      status: {
        $in: [StatusContestEnum.PUBLIC, StatusContestEnum.PUBLIC_WITH_PASSWORD],
      },
    });
    if (!contest) {
      throw new NotFoundException(
        `Contest with slug '${slug}' not found or not public.`,
      );
    }

    const mode = contest.settings.examinee.mode;
    const allowedUsers = contest.settings.examinee.allowedUsers;

    if (mode === ExamineeAccessModeEnum.RESTRICTED_ACCESS) {
      const user = allowedUsers.find((item) => item._id.toString() === userId);
      if (!user) {
        throw new BadRequestException(`user_not_allowed_to_sign_up_contest`);
      }
    }

    if (
      contest.status === StatusContestEnum.PUBLIC_WITH_PASSWORD &&
      contest.password !== password
    ) {
      throw new BadRequestException(`incorrect_contest_password`);
    }

    const updatedContest = await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
        status: {
          $in: [
            StatusContestEnum.PUBLIC,
            StatusContestEnum.PUBLIC_WITH_PASSWORD,
          ],
        },
        'signUps.user': { $ne: userId },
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

    if (updatedContest) {
      return plainToInstance(
        ContestResDto,
        updatedContest.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } else {
      const existingContest = await this.contestModel.findOne({
        _id: contestId,
        status: StatusContestEnum.PUBLIC,
      });

      if (!existingContest) {
        throw new NotFoundException(
          `Contest with slug '${slug}' not found or not public.`,
        );
      }

      return plainToInstance(
        ContestResDto,
        existingContest.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    }
  }

  async leaveContest(slug: string, userId: string): Promise<void> {
    const contestId = convertSlugToId(slug);

    // Set isLeaved to true instead of removing the user from signUps array
    await this.contestModel.findOneAndUpdate(
      {
        _id: contestId,
        status: {
          $in: [
            StatusContestEnum.PUBLIC,
            StatusContestEnum.PUBLIC_WITH_PASSWORD,
          ],
        },
        'signUps.user': userId,
      },
      {
        $set: {
          'signUps.$.isLeaved': true,
        },
      },
      {
        new: true,
      },
    );
  }

  async checkValidContest(slug: string, userId?: string): Promise<boolean> {
    const contestId = convertSlugToId(slug);
    const contest = await this.contestModel.findOne({
      _id: contestId,
      status: {
        $in: [StatusContestEnum.PUBLIC, StatusContestEnum.PUBLIC_WITH_PASSWORD],
      },
    });

    if (!contest) {
      throw new NotFoundException(`Contest with slug '${slug}' not found.`);
    }

    const now = moment().toDate();
    if (contest.startTime && contest.startTime > now) {
      throw new BadRequestException(`contest_not_started`);
    }

    if (contest.endTime && contest.endTime < now) {
      throw new BadRequestException(`contest_has_ended`);
    }

    if (userId) {
      const isOwner = userId === contest.createdBy._id.toString();

      if (isOwner) {
        return true;
      }

      const signedUp = contest.signUps.find(
        (item) => item?.user?._id?.toString() === userId,
      );

      if (!signedUp) {
        throw new BadRequestException(`user_not_signed_up`);
      }

      if (contest.monitoring === true && signedUp.isLeaved === true) {
        throw new BadRequestException(`user_has_left_contest`);
      }

      if (
        contest.monitoring === true &&
        contest.duration &&
        signedUp.signUpTime &&
        moment(signedUp.signUpTime)
          .add(contest.duration, 'minutes')
          .isBefore(now)
      ) {
        throw new BadRequestException(`time_up`);
      }
    }

    return !!contest;
  }
}
