import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { Language, Gender } from '@manasbridge/shared';

export type UserDocument = HydratedDocument<UserEntity>;

@Schema({
  collection: 'users',
  timestamps: false,
})
export class UserEntity {
  @Prop({ required: true, unique: true, index: true })
  phone!: string;

  @Prop({ default: '' })
  name!: string;

  @Prop({ default: 0 })
  age!: number;

  @Prop({ type: String, enum: ['male', 'female', 'other'], default: 'other' })
  gender!: Gender;

  @Prop({ type: String, enum: ['te', 'hi', 'ta', 'en'], default: 'en' })
  language!: Language;

  @Prop({ default: '' })
  district!: string;

  @Prop({ default: '' })
  state!: string;

  @Prop({ type: String, default: null })
  abha_id!: string | null;

  @Prop({ type: String, default: null })
  asha_worker_phone!: string | null;

  @Prop({ type: String, default: null })
  emergency_contact_phone!: string | null;

  @Prop({ type: Date, default: Date.now })
  created_at!: Date;

  @Prop({ type: Date, default: null })
  last_screening_at!: Date | null;

  @Prop({ type: Date, default: Date.now })
  consent_given_at!: Date;
}

export const UserSchema = SchemaFactory.createForClass(UserEntity);

UserSchema.index({ district: 1, state: 1 });
