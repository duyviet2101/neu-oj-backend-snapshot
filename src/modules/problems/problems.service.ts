import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Problem } from '@/schemas/problem.schema';
import { Model } from 'mongoose';
import { CreateProblemReqDto } from '@/modules/problems/dto/create-problem.req.dto';
import { ProblemResDto } from '@/modules/problems/dto/problem.res.dto';

@Injectable()
export class ProblemsService {
  constructor(
    @InjectModel(Problem.name) private problemModel: Model<Problem>,
  ) {}

  async findAll() {
    console.log('ProblemsService.findAll');
    return this.problemModel.find().exec();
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
