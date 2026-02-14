import type { Language } from './user';

export type ScreeningType = 'PHQ9' | 'GAD7';

export type Severity = 'minimal' | 'mild' | 'moderate' | 'moderately_severe' | 'severe';

export type RecommendedAction = 'self_care' | 'tele_manas' | 'urgent_referral' | 'emergency';

export interface ScreeningResponse {
  question_number: number;
  score: number;
  raw_user_response: string;
  ai_question_asked: string;
}

export interface Screening {
  _id: string;
  user_id: string;
  screening_type: ScreeningType;
  responses: ScreeningResponse[];
  total_score: number;
  severity: Severity;
  safety_flag: boolean;
  recommended_action: RecommendedAction;
  language: Language;
  session_duration_seconds: number;
  created_at: string;
}

export interface ScreeningResult {
  screening_type: ScreeningType;
  responses: ScreeningResponse[];
  total_score: number;
  severity: Severity;
  safety_flag: boolean;
  recommended_action: RecommendedAction;
}

export interface CreateScreeningDto {
  screening_type: ScreeningType;
  responses: ScreeningResponse[];
  total_score: number;
  severity: Severity;
  safety_flag: boolean;
  recommended_action: RecommendedAction;
  language: Language;
  session_duration_seconds: number;
}
