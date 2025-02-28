import { Controller, Get, Query } from '@nestjs/common';
import { ListUserReqDto } from '@/modules/users/dto/list-user.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { UsersService } from '@/modules/users/users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findMany(
    @Query() dto: ListUserReqDto,
  ): Promise<OffsetPaginatedDto<UserResDto>> {
    return await this.usersService.findMany(dto);
  }
}
