import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {
  WS_SERVER_REGISTRY,
  WsServerRegistry,
  RealtimeService,
  ThrottleWs,
  RequiresMembership,
  WsAuthGuard,
  WsThrottleGuard,
  WsMembershipGuard,
} from '@sorodriguez/nest-realtime';
import { Inject, UseGuards } from '@nestjs/common';

@WebSocketGateway({ namespace: '/app', cors: { origin: '*' } })
@UseGuards(WsAuthGuard, WsThrottleGuard)
export class AppGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private server!: Server;

  constructor(
    @Inject(WS_SERVER_REGISTRY)
    private readonly registry: WsServerRegistry<Server>,
    private readonly realtime: RealtimeService,
  ) {}

  afterInit(server: Server) {
    // Registra el Server dentro del Registry, así el adapter puede usarlo
    this.registry.setServer(server);
  }

  async handleConnection(client: Socket) {
    // console.log('conn');
    // console.log(client);
    // (opcional) si tu identifyClient pone userId/roles aquí
  }
  async handleDisconnect(client: Socket) {
    // console.log('disc');
    // console.log(client);
  }

  @SubscribeMessage('join')
  @ThrottleWs({ limit: 5, ttl: 10 })
  async onJoin(
    @ConnectedSocket() client: any,
    @MessageBody() { channel }: { channel: string },
  ) {
    const userId = client.userId as string;

    console.log(userId);
    console.log(client.roles);

    // Mapeo socket↔usuario (si tu servicio lo expone)
    if (this.realtime.addUserSocket) {
      await this.realtime.addUserSocket(userId, client.id);
    }

    // Une al room a nivel de Socket.IO
    await client.join(channel);

    // Registra membresía de dominio (store memory/redis)
    await this.realtime.join(userId, channel);

    // console.log(client);

    // Emitir al canal (ya con server registrado)
    await this.realtime.emitToChannel(channel, 'user.joined', { userId });

    return { ok: true };
  }

  @SubscribeMessage('message.send')
  @UseGuards(WsMembershipGuard)
  @RequiresMembership('chat:general')
  async onMessage(
    @ConnectedSocket() client: any,
    @MessageBody() { channel, text }: { channel: string; text: string },
  ) {
    console.log('aaaaa');
    const userId = client.userId as string;
    await this.realtime.emitToChannel(channel, 'message.new', {
      userId,
      text,
      at: Date.now(),
    });
    return { delivered: true };
  }
}
