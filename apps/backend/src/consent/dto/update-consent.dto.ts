import { IsIn, IsBoolean } from 'class-validator';
import type { ConsentScope } from '@manasbridge/shared';

export class UpdateConsentDto {
  @IsIn(['data_collection', 'asha_notifications', 'analytics'])
  scope!: ConsentScope;

  @IsBoolean()
  granted!: boolean;
}
