import { Module } from '@nestjs/common';
import { ActionLogsController } from './action-logs.controller';
import { ActionLogsService } from './action-logs.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ActionLog, ActionLogSchema } from '@/schemas/action-log.schema';
import { ActionLogsGateway } from '@/modules/action-logs/action-logs.gateway';
import { AuthModule } from '@/modules/auth/auth.module';
import { WsAuthGuard } from '@/guards/ws-auth.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: ActionLog.name,
        schema: ActionLogSchema,
      },
    ]),
    AuthModule,
  ],
  controllers: [ActionLogsController],
  providers: [ActionLogsService, ActionLogsGateway, WsAuthGuard],
  exports: [ActionLogsService, ActionLogsGateway],
})
export class ActionLogsModule {}
