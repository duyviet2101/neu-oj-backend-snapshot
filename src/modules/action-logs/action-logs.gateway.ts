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
import { Logger, forwardRef, Inject } from '@nestjs/common';

interface AdminActionLogNotification {
  _id: string;
  contestId: string;
  problemId: string;
  type: string;
  userId: string;
  timestamp: Date;
}

@WebSocketGateway(3001, {
  cors: {
    origin: 'http://localhost:3000', // NextJS URL
    methods: ['GET', 'POST'],
  },
  namespace: '/action-logs',
})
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
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { room: string; userId: string },
  ) {
    client.join(data.room);
    console.log(`Client ${client.id} joined room: ${data.room}`);
  }

  @SubscribeMessage('joinAdminRoom')
  handleJoinAdminRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contestId: string; adminId: string },
  ) {
    const adminRoom = `admin-contest-${data.contestId}`;
    client.join(adminRoom);
    this.logger.log(
      `Admin ${data.adminId} (${client.id}) joined admin room: ${adminRoom}`,
    );
  }

  @SubscribeMessage('leaveAdminRoom')
  handleLeaveAdminRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contestId: string; adminId: string },
  ) {
    const adminRoom = `admin-contest-${data.contestId}`;
    client.leave(adminRoom);
    this.logger.log(
      `Admin ${data.adminId} (${client.id}) left admin room: ${adminRoom}`,
    );
  }

  // Method to notify admins about new action logs
  notifyAdminNewActionLog(
    contestId: string,
    actionLogData: AdminActionLogNotification,
  ) {
    const adminRoom = `admin-contest-${contestId}`;
    this.server.to(adminRoom).emit('newActionLog', {
      type: 'NEW_ACTION_LOG',
      data: actionLogData,
      timestamp: new Date(),
    });

    this.logger.log(
      `Notified admin room ${adminRoom} about new action log: ${actionLogData.type}`,
    );
  }
}
