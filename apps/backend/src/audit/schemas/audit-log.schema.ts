import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { AuditAction, AuditResource } from '@manasbridge/shared';

export type AuditLogDocument = HydratedDocument<AuditLogEntity>;

@Schema({
  collection: 'audit_logs',
  timestamps: false,
})
export class AuditLogEntity {
  @Prop({ required: true, index: true })
  user_id!: string;

  @Prop({ required: true, type: String })
  action!: AuditAction;

  @Prop({ required: true, type: String })
  resource!: AuditResource;

  @Prop({ type: String, default: null })
  resource_id!: string | null;

  @Prop({ default: '' })
  ip_address!: string;

  @Prop({ default: '' })
  user_agent!: string;

  @Prop({ type: Object, default: null })
  metadata!: Record<string, unknown> | null;

  @Prop({ type: Date, default: Date.now })
  created_at!: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLogEntity);

AuditLogSchema.index({ user_id: 1, action: 1 });
AuditLogSchema.index({ created_at: 1 }, { expireAfterSeconds: 63072000 }); // TTL 2 years
