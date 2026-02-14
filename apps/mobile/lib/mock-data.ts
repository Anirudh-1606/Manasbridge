import type {
  Screening,
  ScreeningResponse,
  ScreeningType,
  Language,
} from '@manasbridge/shared';
import { getSeverity, detectSafetyFlag, calculateTotalScore } from '@manasbridge/shared';

function createMockResponses(type: ScreeningType, scores: number[]): ScreeningResponse[] {
  return scores.map((score, i) => ({
    question_number: i + 1,
    score,
    raw_user_response: `Mock response for Q${i + 1}`,
    ai_question_asked: `Mock question ${i + 1}`,
  }));
}

export function createMockScreening(overrides: Partial<Screening> = {}): Screening {
  const type: ScreeningType = overrides.screening_type ?? 'PHQ9';
  const scores = type === 'PHQ9'
    ? [1, 2, 1, 0, 1, 2, 1, 0, 0]
    : [1, 2, 1, 0, 1, 2, 1];
  const responses = overrides.responses ?? createMockResponses(type, scores);
  const totalScore = calculateTotalScore(responses);
  const { severity, recommended_action } = getSeverity(type, totalScore);
  const safetyFlag = detectSafetyFlag(type, responses);

  return {
    _id: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    user_id: 'mock_user_1',
    screening_type: type,
    responses,
    total_score: totalScore,
    severity,
    safety_flag: safetyFlag,
    recommended_action,
    language: 'en' as Language,
    session_duration_seconds: 180,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

export function createMockScreeningHistory(count: number): Screening[] {
  const screenings: Screening[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const daysAgo = i * 7;
    const date = new Date(now - daysAgo * 24 * 60 * 60 * 1000);
    const type: ScreeningType = i % 3 === 0 ? 'GAD7' : 'PHQ9';
    const baseScore = Math.max(0, 12 - i * 2);
    const scores = type === 'PHQ9'
      ? Array.from({ length: 9 }, (_, j) => Math.min(3, Math.max(0, Math.round(baseScore / 9 + (j % 2)))))
      : Array.from({ length: 7 }, (_, j) => Math.min(3, Math.max(0, Math.round(baseScore / 7 + (j % 2)))));

    screenings.push(
      createMockScreening({
        _id: `mock_history_${i}`,
        screening_type: type,
        responses: createMockResponses(type, scores),
        created_at: date.toISOString(),
      }),
    );
  }

  return screenings;
}

export async function mockSubmitScreening(screening: Omit<Screening, '_id' | 'user_id' | 'created_at'>): Promise<Screening> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    ...screening,
    _id: `mock_${Date.now()}`,
    user_id: 'mock_user_1',
    created_at: new Date().toISOString(),
  };
}
