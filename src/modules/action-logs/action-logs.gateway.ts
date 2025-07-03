import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ActionLogsService } from '@/modules/action-logs/action-logs.service';
import { forwardRef, Inject, Logger, UseGuards } from '@nestjs/common';
import { WsAuthGuard } from '@/guards/ws-auth.guard';
import { ActionLogResDto } from '@/modules/action-logs/dto/action-log.res.dto';
import process from 'node:process';
import { getCorsOriginEarly } from '@/config/env.loader';

@WebSocketGateway(parseInt(process.env.SOCKET_PORT, 10) || 8019, {
  cors: {
    origin: getCorsOriginEarly(),
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  },
  namespace: '/action-logs',
  path: `${process.env.NODE_ENV === 'production' ? '/codelab' : ''}/socket.io/`,
})
@UseGuards(WsAuthGuard)
export class ActionLogsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;
  private readonly logger = new Logger(ActionLogsGateway.name);

  constructor(
    @Inject(forwardRef(() => ActionLogsService))
    private readonly actionLogsService: ActionLogsService,
  ) {}

  afterInit() {
    this.logger.log('ActionLogsGateway initialized');
  }

  handleConnection(client: Socket) {
    const userId = client.data.userId;
    this.logger.log(
      `Authenticated client connected: ${client.id} (UserID: ${userId})`,
    );
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    this.logger.log(
      `Authenticated client disconnected: ${client.id} (UserID: ${userId})`,
    );
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { room: string },
  ) {
    const userId = client.data.userId;
    client.join(data.room);
    this.logger.log(
      `Client ${client.id} (User: ${userId}) joined room: ${data.room}`,
    );
  }

  @SubscribeMessage('joinAdminRoom')
  handleJoinAdminRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contestId: string },
  ) {
    const userId = client.data.userId;
    const adminRoom = `admin-contest-${data.contestId}`;
    client.join(adminRoom);
    this.logger.log(
      `Admin ${userId} (${client.id}) joined admin room: ${adminRoom}`,
    );
  }

  @SubscribeMessage('leaveAdminRoom')
  handleLeaveAdminRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contestId: string },
  ) {
    const userId = client.data.userId;
    const adminRoom = `admin-contest-${data.contestId}`;
    client.leave(adminRoom);
    this.logger.log(
      `Admin ${userId} (${client.id}) left admin room: ${adminRoom}`,
    );
  }

  // Method to notify admins about new action logs
  notifyAdminNewActionLog(contestId: string, actionLogData: ActionLogResDto) {
    const adminRoom = `admin-contest-${contestId}`;
    this.server.to(adminRoom).emit('newActionLog', {
      type: 'NEW_ACTION_LOG',
      data: actionLogData,
    });

    this.logger.log(
      `Notified admin room ${adminRoom} about new action log: ${actionLogData.type}`,
    );
  }
}
