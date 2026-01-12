import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CodespacesService } from '@/modules/codespaces/codespaces.service';
import { CreateCodespaceReqDto } from '@/modules/codespaces/dto/create-codespace.req.dto';
import { UpdateCodespaceReqDto } from '@/modules/codespaces/dto/update-codespace.req.dto';
import { CodespaceResDto } from '@/modules/codespaces/dto/codespace.res.dto';
import { Public } from '@/decorators/public.decorator';
import { AuthOptional } from '@/decorators/auth-optional.decorator';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '../auth/types/jwt-payload.type';
import { ListCodespaceReqDto } from './dto/list-codespace.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';

@Controller('codespaces')
export class CodespacesController {
  constructor(private readonly codespacesService: CodespacesService) {}

  @Post()
  @AuthOptional()
  async create(
    @Body() dto: CreateCodespaceReqDto,
    @CurrentUser() user: JwtPayloadType,
  ): Promise<CodespaceResDto> {
    return this.codespacesService.create(dto, user?.id);
  }

  @Get(':id')
  @Public()
  async findOne(@Param('id') id: string): Promise<CodespaceResDto> {
    return this.codespacesService.findOne(id);
  }

  @Patch(':id')
  @AuthOptional()
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCodespaceReqDto,
    @CurrentUser() user: JwtPayloadType,
  ): Promise<CodespaceResDto> {
    return this.codespacesService.update(id, dto, user?.id);
  }

  @Delete(':id')
  @Public()
  async delete(@Param('id') id: string): Promise<void> {
    return this.codespacesService.delete(id);
  }

  @Get()
  async findMyCodespaces(
    @Query() dto: ListCodespaceReqDto,
    @CurrentUser() user: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<CodespaceResDto>> {
    return this.codespacesService.findMyCodespaces(user?.id, dto);
  }
}
