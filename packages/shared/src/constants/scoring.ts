import type { ScreeningType, Severity, RecommendedAction, ScreeningResponse } from '../types';

export interface SeverityResult {
  severity: Severity;
  recommended_action: RecommendedAction;
}

export interface ScoreValidationResult {
  valid: boolean;
  computed_total: number;
  severity: Severity;
  recommended_action: RecommendedAction;
  safety_flag: boolean;
}

const PHQ9_THRESHOLDS: Array<{ max: number; severity: Severity }> = [
  { max: 4, severity: 'minimal' },
  { max: 9, severity: 'mild' },
  { max: 14, severity: 'moderate' },
  { max: 19, severity: 'moderately_severe' },
  { max: 27, severity: 'severe' },
];

const GAD7_THRESHOLDS: Array<{ max: number; severity: Severity }> = [
  { max: 4, severity: 'minimal' },
  { max: 9, severity: 'mild' },
  { max: 14, severity: 'moderate' },
  { max: 21, severity: 'severe' },
];

const SEVERITY_TO_ACTION: Record<Severity, RecommendedAction> = {
  minimal: 'self_care',
  mild: 'self_care',
  moderate: 'tele_manas',
  moderately_severe: 'urgent_referral',
  severe: 'emergency',
};

export function getMaxScore(screeningType: ScreeningType): number {
  return screeningType === 'PHQ9' ? 27 : 21;
}

export function getQuestionCount(screeningType: ScreeningType): number {
  return screeningType === 'PHQ9' ? 9 : 7;
}

export function calculateTotalScore(responses: ScreeningResponse[]): number {
  return responses.reduce((sum, r) => sum + r.score, 0);
}

export function getSeverity(screeningType: ScreeningType, totalScore: number): SeverityResult {
  const thresholds = screeningType === 'PHQ9' ? PHQ9_THRESHOLDS : GAD7_THRESHOLDS;

  for (const threshold of thresholds) {
    if (totalScore <= threshold.max) {
      return {
        severity: threshold.severity,
        recommended_action: SEVERITY_TO_ACTION[threshold.severity],
      };
    }
  }

  // Should never reach here if score is valid, but handle defensively
  const lastThreshold = thresholds[thresholds.length - 1]!;
  return {
    severity: lastThreshold.severity,
    recommended_action: SEVERITY_TO_ACTION[lastThreshold.severity],
  };
}

/**
 * PHQ-9 Question 9 checks for suicidal ideation.
 * ANY score >= 1 on Q9 triggers immediate safety protocol.
 */
export function detectSafetyFlag(
  screeningType: ScreeningType,
  responses: ScreeningResponse[],
): boolean {
  if (screeningType !== 'PHQ9') {
    return false;
  }

  const q9 = responses.find((r) => r.question_number === 9);
  return q9 !== undefined && q9.score >= 1;
}

/**
 * Server-side validation: recompute scores from raw responses.
 * Never trust client-only scoring.
 */
export function validateScreeningResult(
  screeningType: ScreeningType,
  responses: ScreeningResponse[],
  claimedTotal: number,
  claimedSeverity: Severity,
  claimedSafetyFlag: boolean,
): ScoreValidationResult {
  const expectedCount = getQuestionCount(screeningType);
  const maxScore = getMaxScore(screeningType);

  // Validate response count
  if (responses.length !== expectedCount) {
    const computedTotal = calculateTotalScore(responses);
    const { severity, recommended_action } = getSeverity(screeningType, computedTotal);
    return {
      valid: false,
      computed_total: computedTotal,
      severity,
      recommended_action,
      safety_flag: detectSafetyFlag(screeningType, responses),
    };
  }

  // Validate individual scores are 0-3
  const hasInvalidScores = responses.some((r) => r.score < 0 || r.score > 3);
  const computedTotal = calculateTotalScore(responses);
  const { severity, recommended_action } = getSeverity(screeningType, computedTotal);
  const computedSafetyFlag = detectSafetyFlag(screeningType, responses);

  // Safety flag can only be escalated, never de-escalated
  const finalSafetyFlag = computedSafetyFlag || claimedSafetyFlag;

  // Override action to emergency if safety flag is triggered
  const finalAction: RecommendedAction = finalSafetyFlag ? 'emergency' : recommended_action;

  const valid =
    !hasInvalidScores &&
    computedTotal === claimedTotal &&
    severity === claimedSeverity &&
    computedTotal <= maxScore;

  return {
    valid,
    computed_total: computedTotal,
    severity,
    recommended_action: finalAction,
    safety_flag: finalSafetyFlag,
  };
}
