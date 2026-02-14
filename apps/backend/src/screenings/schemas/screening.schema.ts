import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { ScreeningType, Severity, RecommendedAction, Language } from '@manasbridge/shared';

export type ScreeningDocument = HydratedDocument<ScreeningEntity>;

export class ScreeningResponseItem {
  @Prop({ required: true })
  question_number!: number;

  @Prop({ required: true })
  score!: number;

  @Prop({ required: true })
  raw_user_response!: string;

  @Prop({ required: true })
  ai_question_asked!: string;
}

@Schema({
  collection: 'screenings',
  timestamps: false,
})
export class ScreeningEntity {
  @Prop({ type: Types.ObjectId, ref: 'UserEntity', required: true, index: true })
  user_id!: Types.ObjectId;

  @Prop({ type: String, enum: ['PHQ9', 'GAD7'], required: true })
  screening_type!: ScreeningType;

  @Prop({ type: [Object], required: true })
  responses!: ScreeningResponseItem[];

  @Prop({ required: true })
  total_score!: number;

  @Prop({ type: String, enum: ['minimal', 'mild', 'moderate', 'moderately_severe', 'severe'], required: true })
  severity!: Severity;

  @Prop({ required: true, default: false })
  safety_flag!: boolean;

  @Prop({ type: String, enum: ['self_care', 'tele_manas', 'urgent_referral', 'emergency'], required: true })
  recommended_action!: RecommendedAction;

  @Prop({ type: String, enum: ['te', 'hi', 'ta', 'en'], required: true })
  language!: Language;

  @Prop({ required: true, default: 0 })
  session_duration_seconds!: number;

  @Prop({ type: Date, default: Date.now })
  created_at!: Date;
}

export const ScreeningSchema = SchemaFactory.createForClass(ScreeningEntity);

ScreeningSchema.index({ user_id: 1, created_at: -1 });
