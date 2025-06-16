import { Module } from '@nestjs/common';
import { ActionLogsController } from './action-logs.controller';
import { ActionLogsService } from './action-logs.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ActionLog, ActionLogSchema } from '@/schemas/action-log.schema';
import { ActionLogsGateway } from '@/modules/action-logs/action-logs.gateway';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: ActionLog.name,
        schema: ActionLogSchema,
      },
    ]),
  ],
  controllers: [ActionLogsController],
  providers: [ActionLogsService, ActionLogsGateway],
  exports: [ActionLogsService, ActionLogsGateway],
})
export class ActionLogsModule {}
