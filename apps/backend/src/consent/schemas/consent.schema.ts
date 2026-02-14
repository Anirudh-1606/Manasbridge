import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { ConsentScope } from '@manasbridge/shared';

export type ConsentDocument = HydratedDocument<ConsentEntity>;

@Schema({
  collection: 'consents',
  timestamps: false,
})
export class ConsentEntity {
  @Prop({ required: true, index: true })
  user_id!: string;

  @Prop({ required: true, type: String, enum: ['data_collection', 'asha_notifications', 'analytics'] })
  scope!: ConsentScope;

  @Prop({ required: true, default: false })
  granted!: boolean;

  @Prop({ type: Date, default: null })
  granted_at!: Date | null;

  @Prop({ type: Date, default: null })
  revoked_at!: Date | null;

  @Prop({ default: '' })
  ip_address!: string;

  @Prop({ type: Date, default: Date.now })
  created_at!: Date;

  @Prop({ type: Date, default: Date.now })
  updated_at!: Date;
}

export const ConsentSchema = SchemaFactory.createForClass(ConsentEntity);

ConsentSchema.index({ user_id: 1, scope: 1 }, { unique: true });
