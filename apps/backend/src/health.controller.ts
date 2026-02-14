import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { Public } from './auth/decorators/public.decorator';

interface HealthData {
  status: string;
  uptime: number;
  db: 'connected' | 'disconnected';
}

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Public()
  @Get()
  check(): { success: boolean; data: HealthData } {
    const dbState = this.connection.readyState === 1 ? 'connected' : 'disconnected';

    return {
      success: true,
      data: {
        status: 'ok',
        uptime: process.uptime(),
        db: dbState,
      },
    };
  }
}
