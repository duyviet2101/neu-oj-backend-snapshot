import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Submission } from '@/schemas/submission.schema';
import { Model } from 'mongoose';
import { RunCodeReqDto } from '@/modules/submissions/dto/run-code.req.dto';
import { RunCodeResDto } from '@/modules/submissions/dto/run-code.res.dto';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class SubmissionsService {
  constructor(
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    private readonly httpService: HttpService,
  ) {}

  async runCode(dto: RunCodeReqDto): Promise<RunCodeResDto> {
    const {
      source_code,
      language_id,
      base64_encoded,
      wait,
      stdin,
      expected_output,
    } = dto;

    const res = await firstValueFrom(
      this.httpService.post(
        '/submissions',
        {
          source_code,
          language_id,
          stdin,
          expected_output,
          callback_url:
            'http://host.docker.internal:3333/submissions/callback-run-code',
        },
        { params: { base64_encoded, wait } },
      ),
    );

    console.log(res.data);

    return plainToInstance(RunCodeResDto, res.data, {
      enableCircularCheck: true,
    });
  }

  async callbackRunCode(dto) {
    console.log('callback:::', dto);
  }
}
