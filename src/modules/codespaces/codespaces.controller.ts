import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CodespacesService } from '@/modules/codespaces/codespaces.service';
import { CreateCodespaceReqDto } from '@/modules/codespaces/dto/create-codespace.req.dto';
import { UpdateCodespaceReqDto } from '@/modules/codespaces/dto/update-codespace.req.dto';
import { CodespaceResDto } from '@/modules/codespaces/dto/codespace.res.dto';
import { Public } from '@/decorators/public.decorator';

@Controller('codespaces')
export class CodespacesController {
  constructor(private readonly codespacesService: CodespacesService) {}

  @Post()
  @Public()
  async create(@Body() dto: CreateCodespaceReqDto): Promise<CodespaceResDto> {
    return this.codespacesService.create(dto);
  }

  @Get(':id')
  @Public()
  async findOne(@Param('id') id: string): Promise<CodespaceResDto> {
    return this.codespacesService.findOne(id);
  }

  @Patch(':id')
  @Public()
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCodespaceReqDto,
  ): Promise<CodespaceResDto> {
    return this.codespacesService.update(id, dto);
  }

  @Delete(':id')
  @Public()
  async delete(@Param('id') id: string): Promise<void> {
    return this.codespacesService.delete(id);
  }
}
