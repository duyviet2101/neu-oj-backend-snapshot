import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { TagsService } from '@/modules/tags/tags.service';
import { ListTagDto } from '@/modules/tags/dto/list-tag.dto';
import { CreateTagDto } from '@/modules/tags/dto/create-tag.dto';
import { TagResDto } from '@/modules/tags/dto/tag-res.dto';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { UpdateTagDto } from '@/modules/tags/dto/update-tag.dto';

@Controller('tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  async findMany(
    @Query() dto: ListTagDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<TagResDto>> {
    return this.tagsService.findMany(dto, userToken.id);
  }

  @Post()
  async create(
    @Body() dto: CreateTagDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<TagResDto> {
    return this.tagsService.create(dto, userToken.id);
  }

  @Get(':slug')
  @UseInterceptors(CacheInterceptor)
  async findOne(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<TagResDto> {
    return this.tagsService.findOne(slug, userToken?.id);
  }

  @Patch(':slug')
  async update(
    @Param('slug') slug: string,
    @Body() dto: UpdateTagDto,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<TagResDto> {
    return this.tagsService.update(slug, dto, userToken.id);
  }

  @Delete(':slug')
  async remove(
    @Param('slug') slug: string,
    @CurrentUser() userToken: JwtPayloadType,
  ): Promise<void> {
    return this.tagsService.remove(slug, userToken.id);
  }
}
