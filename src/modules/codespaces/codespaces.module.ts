import { Module } from '@nestjs/common';
import { CodespacesController } from './codespaces.controller';
import { CodespacesService } from './codespaces.service';
import { MongooseModule } from '@nestjs/mongoose';
import { Codespace, CodespaceSchema } from '@/schemas/codespace.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Codespace.name, schema: CodespaceSchema },
    ]),
  ],
  controllers: [CodespacesController],
  providers: [CodespacesService],
})
export class CodespacesModule {}
