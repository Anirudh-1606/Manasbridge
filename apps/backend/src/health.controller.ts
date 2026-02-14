import { Controller, Get } from '@nestjs/common';
import type { ApiResponse } from '@manasbridge/shared';

interface HealthData {
  status: string;
  uptime: number;
}

@Controller('health')
export class HealthController {
  @Get()
  check(): ApiResponse<HealthData> {
    return {
      success: true,
      data: {
        status: 'ok',
        uptime: process.uptime(),
      },
    };
  }
}
