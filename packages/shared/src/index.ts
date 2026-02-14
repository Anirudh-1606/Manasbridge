// Types
export type {
  Language,
  Gender,
  User,
  UserProfile,
  UpdateAshaWorkerDto,
  UpdateEmergencyContactDto,
  ScreeningType,
  Severity,
  RecommendedAction,
  ScreeningResponse,
  Screening,
  ScreeningResult,
  CreateScreeningDto,
  ReferralType,
  ReferralStatus,
  SmsDeliveryStatus,
  Referral,
  AshaAlert,
  ApiResponse,
} from './types';

// Constants
export {
  getMaxScore,
  getQuestionCount,
  calculateTotalScore,
  getSeverity,
  detectSafetyFlag,
  validateScreeningResult,
  SEVERITY_CONFIG,
  HELPLINES,
} from './constants';
export type { SeverityResult, ScoreValidationResult, SeverityConfig, Helpline } from './constants';
