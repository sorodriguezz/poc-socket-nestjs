import { Controller, Post, Body, Inject } from '@nestjs/common';
import { Server } from 'socket.io';
import {
  WS_SERVER_REGISTRY,
  WsServerRegistry,
} from '@sorodriguez/nest-realtime';

@Controller('debug')
export class DebugController {
  constructor(
    @Inject(WS_SERVER_REGISTRY)
    private readonly registry: WsServerRegistry<Server>,
  ) {}

  @Post('ping')
  async ping(@Body() body: any) {
    console.log('[debug] /debug/ping called', body);
    const io = this.registry.getServer?.();
    if (!io) {
      console.warn('[debug] socket server not ready');
      return { ok: false, reason: 'server-not-ready' };
    }
    // intenta emitir al namespace '/app' si existe, si no emite al root
    const ns = (io as any).of && (io as any).of('/app');
    const payload = { from: 'http-endpoint', body, at: Date.now() };
    try {
      if (ns && ns.emit) {
        ns.emit('server.pong', payload);
      } else {
        io.emit('server.pong', payload);
      }
    } catch (err) {
      console.error('[debug] emit error', err);
      return { ok: false, reason: 'emit-error', err: String(err) };
    }
    return { ok: true };
  }
}
