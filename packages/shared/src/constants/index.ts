export {
  getMaxScore,
  getQuestionCount,
  calculateTotalScore,
  getSeverity,
  detectSafetyFlag,
  validateScreeningResult,
} from './scoring';
export type { SeverityResult, ScoreValidationResult } from './scoring';

export { SEVERITY_CONFIG } from './severity';
export type { SeverityConfig } from './severity';

export { HELPLINES } from './helplines';
export type { Helpline } from './helplines';

export { DEFAULT_AUDIO_CONFIG } from './audio';
