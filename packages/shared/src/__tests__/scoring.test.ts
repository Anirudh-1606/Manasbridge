import {
  getMaxScore,
  getQuestionCount,
  calculateTotalScore,
  getSeverity,
  detectSafetyFlag,
  validateScreeningResult,
} from '../constants/scoring';
import type { ScreeningResponse } from '../types';

function makeResponses(
  scores: number[],
  startQuestion = 1,
): ScreeningResponse[] {
  return scores.map((score, i) => ({
    question_number: startQuestion + i,
    score,
    raw_user_response: `response ${i + 1}`,
    ai_question_asked: `question ${i + 1}`,
  }));
}

function makePHQ9Responses(scores: number[]): ScreeningResponse[] {
  return makeResponses(scores, 1);
}

function makeGAD7Responses(scores: number[]): ScreeningResponse[] {
  return makeResponses(scores, 1);
}

describe('getMaxScore', () => {
  it('returns 27 for PHQ9', () => {
    expect(getMaxScore('PHQ9')).toBe(27);
  });

  it('returns 21 for GAD7', () => {
    expect(getMaxScore('GAD7')).toBe(21);
  });
});

describe('getQuestionCount', () => {
  it('returns 9 for PHQ9', () => {
    expect(getQuestionCount('PHQ9')).toBe(9);
  });

  it('returns 7 for GAD7', () => {
    expect(getQuestionCount('GAD7')).toBe(7);
  });
});

describe('calculateTotalScore', () => {
  it('sums all response scores', () => {
    const responses = makePHQ9Responses([0, 1, 2, 3, 0, 1, 2, 3, 0]);
    expect(calculateTotalScore(responses)).toBe(12);
  });

  it('returns 0 for all-zero scores', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(calculateTotalScore(responses)).toBe(0);
  });

  it('returns max for all-3 scores (PHQ9)', () => {
    const responses = makePHQ9Responses([3, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(calculateTotalScore(responses)).toBe(27);
  });

  it('returns max for all-3 scores (GAD7)', () => {
    const responses = makeGAD7Responses([3, 3, 3, 3, 3, 3, 3]);
    expect(calculateTotalScore(responses)).toBe(21);
  });

  it('handles empty responses', () => {
    expect(calculateTotalScore([])).toBe(0);
  });
});

describe('getSeverity — PHQ9', () => {
  it('score 0 → minimal', () => {
    expect(getSeverity('PHQ9', 0)).toEqual({
      severity: 'minimal',
      recommended_action: 'self_care',
    });
  });

  it('score 4 → minimal (upper boundary)', () => {
    expect(getSeverity('PHQ9', 4)).toEqual({
      severity: 'minimal',
      recommended_action: 'self_care',
    });
  });

  it('score 5 → mild (lower boundary)', () => {
    expect(getSeverity('PHQ9', 5)).toEqual({
      severity: 'mild',
      recommended_action: 'self_care',
    });
  });

  it('score 9 → mild (upper boundary)', () => {
    expect(getSeverity('PHQ9', 9)).toEqual({
      severity: 'mild',
      recommended_action: 'self_care',
    });
  });

  it('score 10 → moderate (lower boundary)', () => {
    expect(getSeverity('PHQ9', 10)).toEqual({
      severity: 'moderate',
      recommended_action: 'tele_manas',
    });
  });

  it('score 14 → moderate (upper boundary)', () => {
    expect(getSeverity('PHQ9', 14)).toEqual({
      severity: 'moderate',
      recommended_action: 'tele_manas',
    });
  });

  it('score 15 → moderately_severe (lower boundary)', () => {
    expect(getSeverity('PHQ9', 15)).toEqual({
      severity: 'moderately_severe',
      recommended_action: 'urgent_referral',
    });
  });

  it('score 19 → moderately_severe (upper boundary)', () => {
    expect(getSeverity('PHQ9', 19)).toEqual({
      severity: 'moderately_severe',
      recommended_action: 'urgent_referral',
    });
  });

  it('score 20 → severe (lower boundary)', () => {
    expect(getSeverity('PHQ9', 20)).toEqual({
      severity: 'severe',
      recommended_action: 'emergency',
    });
  });

  it('score 27 → severe (max)', () => {
    expect(getSeverity('PHQ9', 27)).toEqual({
      severity: 'severe',
      recommended_action: 'emergency',
    });
  });
});

describe('getSeverity — GAD7', () => {
  it('score 0 → minimal', () => {
    expect(getSeverity('GAD7', 0)).toEqual({
      severity: 'minimal',
      recommended_action: 'self_care',
    });
  });

  it('score 4 → minimal (upper boundary)', () => {
    expect(getSeverity('GAD7', 4)).toEqual({
      severity: 'minimal',
      recommended_action: 'self_care',
    });
  });

  it('score 5 → mild (lower boundary)', () => {
    expect(getSeverity('GAD7', 5)).toEqual({
      severity: 'mild',
      recommended_action: 'self_care',
    });
  });

  it('score 9 → mild (upper boundary)', () => {
    expect(getSeverity('GAD7', 9)).toEqual({
      severity: 'mild',
      recommended_action: 'self_care',
    });
  });

  it('score 10 → moderate (lower boundary)', () => {
    expect(getSeverity('GAD7', 10)).toEqual({
      severity: 'moderate',
      recommended_action: 'tele_manas',
    });
  });

  it('score 14 → moderate (upper boundary)', () => {
    expect(getSeverity('GAD7', 14)).toEqual({
      severity: 'moderate',
      recommended_action: 'tele_manas',
    });
  });

  it('score 15 → severe (lower boundary — GAD7 has no moderately_severe)', () => {
    expect(getSeverity('GAD7', 15)).toEqual({
      severity: 'severe',
      recommended_action: 'emergency',
    });
  });

  it('score 21 → severe (max)', () => {
    expect(getSeverity('GAD7', 21)).toEqual({
      severity: 'severe',
      recommended_action: 'emergency',
    });
  });
});

describe('detectSafetyFlag', () => {
  it('returns true when PHQ9 Q9 score is 1', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 1]);
    expect(detectSafetyFlag('PHQ9', responses)).toBe(true);
  });

  it('returns true when PHQ9 Q9 score is 2', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 2]);
    expect(detectSafetyFlag('PHQ9', responses)).toBe(true);
  });

  it('returns true when PHQ9 Q9 score is 3', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 3]);
    expect(detectSafetyFlag('PHQ9', responses)).toBe(true);
  });

  it('returns false when PHQ9 Q9 score is 0', () => {
    const responses = makePHQ9Responses([3, 3, 3, 3, 3, 3, 3, 3, 0]);
    expect(detectSafetyFlag('PHQ9', responses)).toBe(false);
  });

  it('returns false for GAD7 (no Q9)', () => {
    const responses = makeGAD7Responses([3, 3, 3, 3, 3, 3, 3]);
    expect(detectSafetyFlag('GAD7', responses)).toBe(false);
  });

  it('returns false when Q9 is missing from responses', () => {
    const responses = makeResponses([0, 0, 0, 0, 0, 0, 0, 0], 1);
    expect(detectSafetyFlag('PHQ9', responses)).toBe(false);
  });
});

describe('validateScreeningResult', () => {
  it('returns valid for correct PHQ9 result', () => {
    const responses = makePHQ9Responses([1, 1, 1, 1, 1, 0, 0, 0, 0]);
    const result = validateScreeningResult('PHQ9', responses, 5, 'mild', false);
    expect(result.valid).toBe(true);
    expect(result.computed_total).toBe(5);
    expect(result.severity).toBe('mild');
    expect(result.safety_flag).toBe(false);
  });

  it('returns valid for correct GAD7 result', () => {
    const responses = makeGAD7Responses([2, 2, 2, 2, 2, 2, 2]);
    const result = validateScreeningResult('GAD7', responses, 14, 'moderate', false);
    expect(result.valid).toBe(true);
    expect(result.computed_total).toBe(14);
    expect(result.severity).toBe('moderate');
  });

  it('detects wrong total score', () => {
    const responses = makePHQ9Responses([1, 1, 1, 1, 1, 0, 0, 0, 0]);
    const result = validateScreeningResult('PHQ9', responses, 10, 'moderate', false);
    expect(result.valid).toBe(false);
    expect(result.computed_total).toBe(5);
    expect(result.severity).toBe('mild');
  });

  it('detects wrong severity claim', () => {
    const responses = makePHQ9Responses([1, 1, 1, 1, 1, 0, 0, 0, 0]);
    const result = validateScreeningResult('PHQ9', responses, 5, 'moderate', false);
    expect(result.valid).toBe(false);
    expect(result.severity).toBe('mild');
  });

  it('detects wrong response count', () => {
    const responses = makeResponses([1, 1, 1], 1);
    const result = validateScreeningResult('PHQ9', responses, 3, 'minimal', false);
    expect(result.valid).toBe(false);
  });

  it('detects invalid individual scores', () => {
    const responses = makePHQ9Responses([1, 1, 1, 1, 1, 0, 0, 0, 0]);
    responses[0]!.score = 4; // Invalid: max is 3
    const result = validateScreeningResult('PHQ9', responses, 8, 'mild', false);
    expect(result.valid).toBe(false);
  });

  it('detects negative scores', () => {
    const responses = makePHQ9Responses([1, 1, 1, 1, 1, 0, 0, 0, 0]);
    responses[0]!.score = -1;
    const result = validateScreeningResult('PHQ9', responses, 4, 'minimal', false);
    expect(result.valid).toBe(false);
  });

  it('computes safety flag from Q9 even if client claims false', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 1]);
    const result = validateScreeningResult('PHQ9', responses, 1, 'minimal', false);
    expect(result.safety_flag).toBe(true);
    expect(result.recommended_action).toBe('emergency');
  });

  it('preserves client safety flag even if Q9 is 0 (safety flag never de-escalates)', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const result = validateScreeningResult('PHQ9', responses, 0, 'minimal', true);
    expect(result.safety_flag).toBe(true);
    expect(result.recommended_action).toBe('emergency');
  });

  it('overrides action to emergency when safety flag is true', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 2]);
    const result = validateScreeningResult('PHQ9', responses, 2, 'minimal', false);
    expect(result.safety_flag).toBe(true);
    expect(result.recommended_action).toBe('emergency');
    expect(result.severity).toBe('minimal'); // Severity stays, but action escalates
  });

  it('handles all-zero PHQ9', () => {
    const responses = makePHQ9Responses([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const result = validateScreeningResult('PHQ9', responses, 0, 'minimal', false);
    expect(result.valid).toBe(true);
    expect(result.computed_total).toBe(0);
    expect(result.severity).toBe('minimal');
    expect(result.safety_flag).toBe(false);
  });

  it('handles max PHQ9 score', () => {
    const responses = makePHQ9Responses([3, 3, 3, 3, 3, 3, 3, 3, 3]);
    const result = validateScreeningResult('PHQ9', responses, 27, 'severe', true);
    expect(result.valid).toBe(true);
    expect(result.computed_total).toBe(27);
    expect(result.severity).toBe('severe');
    expect(result.safety_flag).toBe(true);
  });

  it('handles max GAD7 score', () => {
    const responses = makeGAD7Responses([3, 3, 3, 3, 3, 3, 3]);
    const result = validateScreeningResult('GAD7', responses, 21, 'severe', false);
    expect(result.valid).toBe(true);
    expect(result.computed_total).toBe(21);
    expect(result.severity).toBe('severe');
    expect(result.safety_flag).toBe(false);
  });

  it('rejects score exceeding max', () => {
    const responses = makePHQ9Responses([3, 3, 3, 3, 3, 3, 3, 3, 3]);
    responses[0]!.score = 4; // force invalid
    const result = validateScreeningResult('PHQ9', responses, 28, 'severe', false);
    expect(result.valid).toBe(false);
  });
});
