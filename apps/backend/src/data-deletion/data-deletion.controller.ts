import { Controller, Delete, Req } from '@nestjs/common';
import type { Request } from 'express';
import { DataDeletionService, DeletionResult } from './data-deletion.service';

interface AuthenticatedRequest extends Request {
  user: { sub: string };
}

@Controller('users/me')
export class DataDeletionController {
  constructor(private readonly dataDeletionService: DataDeletionService) {}

  @Delete('data')
  async deleteMyData(@Req() req: AuthenticatedRequest): Promise<DeletionResult> {
    return this.dataDeletionService.deleteAllUserData(req.user.sub, req.ip ?? '');
  }
}
