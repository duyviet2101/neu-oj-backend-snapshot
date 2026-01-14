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
import { ListUserReqDto } from '@/modules/users/dto/list-user.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import {
  UserResDto,
  UserWithPasswordResDto,
} from '@/modules/users/dto/user.res.dto';
import { UsersService } from '@/modules/users/users.service';
import { plainToInstance } from 'class-transformer';
import { UpdateUserReqDto } from '@/modules/users/dto/update-user.req.dto';
import { Admin } from '@/decorators/admin.decorator';
import { CreateUserReqDto } from './dto/create-user.req.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Admin()
  async findMany(
    @Query() dto: ListUserReqDto,
  ): Promise<OffsetPaginatedDto<UserResDto>> {
    return await this.usersService.findMany(dto);
  }

  @Get(':id')
  @Admin()
  async findOne(@Param('id') id: string): Promise<UserResDto> {
    const res = await this.usersService.findById(id);
    return plainToInstance(UserResDto, res, {
      enableCircularCheck: true,
    });
  }

  @Patch(':id')
  @Admin()
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserReqDto,
  ): Promise<UserResDto> {
    const res = await this.usersService.update(id, dto);
    return plainToInstance(UserResDto, res, {
      enableCircularCheck: true,
    });
  }

  @Delete(':id')
  @Admin()
  async delete(@Param('id') id: string): Promise<UserResDto> {
    const res = await this.usersService.delete(id);
    return plainToInstance(UserResDto, res, {
      enableCircularCheck: true,
    });
  }

  @Post()
  @Admin()
  async create(@Body() dto: CreateUserReqDto): Promise<UserWithPasswordResDto> {
    return await this.usersService.create(dto);
  }
}
