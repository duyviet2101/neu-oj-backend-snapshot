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
import { Logger } from '@nestjs/common';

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

  constructor(private readonly actionLogsService: ActionLogsService) {}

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
}
