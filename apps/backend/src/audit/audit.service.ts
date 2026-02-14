import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { AuditAction, AuditResource } from '@manasbridge/shared';
import { AuditLogEntity, AuditLogDocument } from './schemas/audit-log.schema';

export interface LogParams {
  user_id: string;
  action: AuditAction;
  resource: AuditResource;
  resource_id?: string;
  ip_address?: string;
  user_agent?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectModel(AuditLogEntity.name)
    private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async log(params: LogParams): Promise<void> {
    try {
      await this.auditLogModel.create({
        user_id: params.user_id,
        action: params.action,
        resource: params.resource,
        resource_id: params.resource_id ?? null,
        ip_address: params.ip_address ?? '',
        user_agent: params.user_agent ?? '',
        metadata: params.metadata ?? null,
        created_at: new Date(),
      });
    } catch (error) {
      this.logger.error('Failed to write audit log', error instanceof Error ? error.stack : error);
    }
  }

  async findByUser(userId: string): Promise<AuditLogDocument[]> {
    return this.auditLogModel
      .find({ user_id: userId })
      .sort({ created_at: -1 })
      .limit(100)
      .exec();
  }
}
