import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { Model } from 'mongoose';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { plainToInstance } from 'class-transformer';
import { paginate } from '@/utils/offset-pagination';
import { StatusProblemEnum } from '@/constants/entity.enum.constant';

@Injectable()
export class ProblemsService {
  constructor(
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
  ) {}

  async findMany(
    reqDto: ListProblemReqDto,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    const [entities, metaDto] = await paginate<Problem>(
      this.problemModel,
      reqDto,
      { status: StatusProblemEnum.PUBLIC },
      {
        skipCount: false,
        takeAll: false,
      },
    );

    return new OffsetPaginatedDto(
      plainToInstance(ProblemResDto, entities, { enableCircularCheck: true }),
      metaDto,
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

    return plainToInstance(ProblemResDto, savedProblem.toJSON(), {
      enableCircularCheck: true,
    });
  }
}
