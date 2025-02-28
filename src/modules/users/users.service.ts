import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '@/schemas/user.schema';
import { Model, FilterQuery } from 'mongoose';
import { UserResDto } from '@/modules/users/dto/user.res.dto';
import { plainToInstance } from 'class-transformer';
import { ListUserReqDto } from '@/modules/users/dto/list-user.req.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { OffsetPaginationDto } from '@/common/dto/offset-pagination/offset-pagination.dto';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async findOne(email: string): Promise<User | undefined> {
    return this.userModel.findOne({
      email,
    });
  }

  async findMany(dto: ListUserReqDto): Promise<OffsetPaginatedDto<UserResDto>> {
    const filter: FilterQuery<User> = {};
    const isEmail = this.isEmail(dto.q);

    if (dto.q && isEmail) {
      filter.email = dto.q;
    } else if (dto.q) {
      filter.$text = { $search: dto.q };
    }

    const builder = this.userModel.find(
      filter,
      dto.q && !isEmail ? { score: { $meta: 'textScore' } } : {},
    );

    if (dto.q && !isEmail) {
      builder.sort({ score: { $meta: 'textScore' } });
    }

    builder.skip(dto.offset).limit(dto.limit);

    const res = await builder.exec();

    const metaDto = new OffsetPaginationDto(-1, dto);

    return new OffsetPaginatedDto(
      plainToInstance(
        UserResDto,
        res.map((item) =>
          item.toJSON({
            flattenObjectIds: true,
          }),
        ),
        { enableCircularCheck: true },
      ),
      metaDto,
    );
  }

  private isEmail(query: string): boolean {
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailPattern.test(query);
  }
}
