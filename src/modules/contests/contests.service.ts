import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Contest } from '@/schemas/contest.schema';
import { FilterQuery, Model } from 'mongoose';
import { ContestResDto } from '@/modules/contests/dto/contest.res.dto';
import { plainToInstance } from 'class-transformer';
import { ListContestReqDto } from '@/modules/contests/dto/list-contest.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { StatusContestEnum } from '@/constants/entity.enum.constant';
import { paginate } from '@/utils/offset-pagination';
import convertSlugToId from '@/helpers/convertSlugToId';
import { TestCase } from '@/schemas/test-case.schema';
import { Submission } from '@/schemas/submission.schema';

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
  ): Promise<OffsetPaginatedDto<ContestResDto>> {
    const queries: FilterQuery<Contest> = {
      status: StatusContestEnum.PUBLIC,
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
    const contest = await this.contestModel.findOne({
      _id: id,
      status: StatusContestEnum.PUBLIC,
    });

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

  async signUpContest(slug: string, userId: string) {
    const res = await this.contestModel.findOneAndUpdate(
      {
        _id: convertSlugToId(slug),
        status: StatusContestEnum.PUBLIC,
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
}
