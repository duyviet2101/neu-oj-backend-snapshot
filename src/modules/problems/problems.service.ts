import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { Model } from 'mongoose';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';
import { ListProblemReqDto } from '@/modules/problems/dto/list-problem.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class ProblemsService {
  constructor(
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
  ) {}

  async findMany(
    reqDto: ListProblemReqDto,
  ): Promise<OffsetPaginatedDto<ProblemResDto>> {
    const res = await this.problemModel
      .find()
      .skip(reqDto.offset)
      .limit(reqDto.limit);

    const metaDto = new OffsetPaginationDto(res.length, reqDto);

    return new OffsetPaginatedDto(
      plainToInstance(ProblemResDto, res, { enableCircularCheck: true }),
      metaDto,
    );
  }

  async create(dto: CreateProblemReqDto): Promise<ProblemResDto> {
    const {
      name,
      problemStatement,
      inputFormat,
      outputFormat,
      constraints,
      note,
      tags,
    } = dto;

    const newProblem = new this.problemModel({
      name,
      problemStatement,
      inputFormat,
      outputFormat,
      constraints,
      note,
      tags,
    });

    const savedProblem = await newProblem.save();

    return;
  }
}
