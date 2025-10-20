import { Module } from '@nestjs/common';
import {
  RealtimeModule,
  WsAuthGuard,
  WsMembershipGuard,
  WsRoleGuard,
  WsThrottleGuard,
} from '@sorodriguez/nest-realtime';
import { AppGateway } from './chat.gateway';
import { DebugController } from './debug.controller';

function verifyJwtMock(
  token?: string,
): { sub: string; roles: string[] } | null {
  if (!token) return null;
  if (token.startsWith('user:'))
    return { sub: token.slice(5), roles: ['user'] };
  if (token.startsWith('admin:'))
    return { sub: token.slice(6), roles: ['admin'] };
  return null;
}

@Module({
  imports: [
    RealtimeModule.forRootAsync({
      useFactory: async () => ({
        transport: 'socket.io',
        namespace: '/app',
        defaultLimit: 10,
        defaultTtl: 30,
        redis: process.env.REDIS_HOST
          ? {
              host: process.env.REDIS_HOST,
              port: Number(process.env.REDIS_PORT ?? 6379),
            }
          : false,
        identifyClient: async (hs) => {
          const raw = String(hs?.headers?.authorization ?? '');
          const token = raw.startsWith('Bearer ') ? raw.substring(7) : raw;
          const parsed = verifyJwtMock(token);
          return parsed ? { userId: parsed.sub, roles: parsed.roles } : null;
        },
      }),
    }),
  ],
  providers: [
    AppGateway,
    WsAuthGuard,
    WsThrottleGuard,
    WsMembershipGuard,
    WsRoleGuard,
  ],
  controllers: [DebugController],
})
export class AppModule {}
