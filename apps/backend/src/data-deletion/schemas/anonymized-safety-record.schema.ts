import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { ScreeningType, Severity } from '@manasbridge/shared';

export type AnonymizedSafetyRecordDocument = HydratedDocument<AnonymizedSafetyRecordEntity>;

@Schema({
  collection: 'anonymized_safety_records',
  timestamps: false,
})
export class AnonymizedSafetyRecordEntity {
  @Prop({ required: true })
  original_screening_id!: string;

  @Prop({ required: true, type: String })
  screening_type!: ScreeningType;

  @Prop({ required: true, type: String })
  severity!: Severity;

  @Prop({ required: true, default: true })
  safety_flag!: boolean;

  @Prop({ required: true, type: Date })
  screening_created_at!: Date;

  @Prop({ type: Date, default: Date.now })
  anonymized_at!: Date;

  @Prop({ default: '' })
  district!: string;

  @Prop({ default: '' })
  state!: string;
}

export const AnonymizedSafetyRecordSchema = SchemaFactory.createForClass(AnonymizedSafetyRecordEntity);
