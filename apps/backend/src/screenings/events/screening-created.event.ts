import type { ScreeningDocument } from '../schemas/screening.schema';
import type { UserDocument } from '../../users/schemas/user.schema';

export const SCREENING_CREATED_EVENT = 'screening.created';

export interface ScreeningCreatedEvent {
  screening: ScreeningDocument;
  user: UserDocument;
}
