import { Body, Controller, Post, Put } from '@nestjs/common';
import { SubmissionsService } from '@/modules/submissions/submissions.service';
import { RunCodeReqDto } from '@/modules/submissions/dto/run-code.req.dto';
import { RunCodeResDto } from '@/modules/submissions/dto/run-code.res.dto';
import { Public } from '@/decorators/public.decorator';

@Controller('submissions')
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @Post('run-code')
  async runCode(@Body() dto: RunCodeReqDto): Promise<RunCodeResDto> {
    return this.submissionsService.runCode(dto);
  }

  @Public()
  @Put('callback-run-code')
  async callbackRunCode(@Body() dto: any): Promise<void> {
    return this.submissionsService.callbackRunCode(dto);
  }
}
