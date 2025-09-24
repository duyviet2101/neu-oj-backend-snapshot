import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Tag, TagSchema } from '@/schemas/tag.schema';
import { TagsService } from './tags.service';
import { TagsController } from './tags.controller';
import { Problem, ProblemSchema } from '@/schemas/problem.schema';
import { SubmissionsModule } from '@/modules/submissions/submissions.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Tag.name, schema: TagSchema },
      {
        name: Problem.name,
        schema: ProblemSchema,
      },
    ]),
    forwardRef(() => SubmissionsModule),
  ],
  exports: [MongooseModule],
  providers: [TagsService],
  controllers: [TagsController],
})
export class TagsModule {}
