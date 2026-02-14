import { createContext, useReducer, useCallback, type ReactNode } from 'react';
import type {
  ScreeningType,
  ScreeningResponse,
  ScreeningResult,
  Severity,
  RecommendedAction,
} from '@manasbridge/shared';
import {
  calculateTotalScore,
  getSeverity,
  detectSafetyFlag,
} from '@manasbridge/shared';

export type ScreeningPhase =
  | 'IDLE'
  | 'GREETING'
  | 'WARM_UP'
  | 'SCREENING_ACTIVE'
  | 'SCORING'
  | 'RESULTS'
  | 'CRISIS';

interface ScreeningState {
  phase: ScreeningPhase;
  screeningType: ScreeningType | null;
  currentQuestion: number;
  totalQuestions: number;
  responses: ScreeningResponse[];
  safetyFlag: boolean;
  result: ScreeningResult | null;
  startTime: number | null;
}

type ScreeningAction =
  | { type: 'START' }
  | { type: 'SET_PHASE'; phase: ScreeningPhase }
  | { type: 'SET_SCREENING_TYPE'; screeningType: ScreeningType }
  | { type: 'SET_QUESTION'; current: number; total: number }
  | { type: 'ADD_RESPONSE'; response: ScreeningResponse }
  | { type: 'TRIGGER_SAFETY' }
  | { type: 'SET_RESULT'; result: ScreeningResult }
  | { type: 'RESET' };

const initialState: ScreeningState = {
  phase: 'IDLE',
  screeningType: null,
  currentQuestion: 0,
  totalQuestions: 0,
  responses: [],
  safetyFlag: false,
  result: null,
  startTime: null,
};

function reducer(state: ScreeningState, action: ScreeningAction): ScreeningState {
  switch (action.type) {
    case 'START':
      return { ...initialState, phase: 'GREETING', startTime: Date.now() };
    case 'SET_PHASE':
      return { ...state, phase: action.phase };
    case 'SET_SCREENING_TYPE':
      return {
        ...state,
        screeningType: action.screeningType,
        totalQuestions: action.screeningType === 'PHQ9' ? 9 : 7,
      };
    case 'SET_QUESTION':
      return { ...state, currentQuestion: action.current, totalQuestions: action.total };
    case 'ADD_RESPONSE': {
      const responses = [...state.responses, action.response];
      const isSafe = state.screeningType
        ? detectSafetyFlag(state.screeningType, responses)
        : false;
      if (isSafe) {
        return { ...state, responses, safetyFlag: true, phase: 'CRISIS' };
      }
      return { ...state, responses };
    }
    case 'TRIGGER_SAFETY':
      return { ...state, safetyFlag: true, phase: 'CRISIS' };
    case 'SET_RESULT':
      return { ...state, result: action.result, phase: 'RESULTS' };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

interface ScreeningContextValue {
  state: ScreeningState;
  start: () => void;
  setPhase: (phase: ScreeningPhase) => void;
  setScreeningType: (type: ScreeningType) => void;
  setQuestion: (current: number, total: number) => void;
  addResponse: (response: ScreeningResponse) => void;
  triggerSafety: () => void;
  computeAndSetResult: () => void;
  reset: () => void;
  getSessionDuration: () => number;
}

export const ScreeningContext = createContext<ScreeningContextValue>({
  state: initialState,
  start: () => {},
  setPhase: () => {},
  setScreeningType: () => {},
  setQuestion: () => {},
  addResponse: () => {},
  triggerSafety: () => {},
  computeAndSetResult: () => {},
  reset: () => {},
  getSessionDuration: () => 0,
});

export function ScreeningProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const start = useCallback(() => dispatch({ type: 'START' }), []);
  const setPhase = useCallback((phase: ScreeningPhase) => dispatch({ type: 'SET_PHASE', phase }), []);
  const setScreeningType = useCallback(
    (screeningType: ScreeningType) => dispatch({ type: 'SET_SCREENING_TYPE', screeningType }),
    [],
  );
  const setQuestion = useCallback(
    (current: number, total: number) => dispatch({ type: 'SET_QUESTION', current, total }),
    [],
  );
  const addResponse = useCallback(
    (response: ScreeningResponse) => dispatch({ type: 'ADD_RESPONSE', response }),
    [],
  );
  const triggerSafety = useCallback(() => dispatch({ type: 'TRIGGER_SAFETY' }), []);

  const computeAndSetResult = useCallback(() => {
    if (!state.screeningType) return;
    const totalScore = calculateTotalScore(state.responses);
    const { severity, recommended_action } = getSeverity(state.screeningType, totalScore);
    const safetyFlag = detectSafetyFlag(state.screeningType, state.responses) || state.safetyFlag;
    const finalAction: RecommendedAction = safetyFlag ? 'emergency' : recommended_action;

    const result: ScreeningResult = {
      screening_type: state.screeningType,
      responses: state.responses,
      total_score: totalScore,
      severity,
      safety_flag: safetyFlag,
      recommended_action: finalAction,
    };
    dispatch({ type: 'SET_RESULT', result });
  }, [state.screeningType, state.responses, state.safetyFlag]);

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  const getSessionDuration = useCallback(() => {
    if (!state.startTime) return 0;
    return Math.round((Date.now() - state.startTime) / 1000);
  }, [state.startTime]);

  return (
    <ScreeningContext.Provider
      value={{
        state,
        start,
        setPhase,
        setScreeningType,
        setQuestion,
        addResponse,
        triggerSafety,
        computeAndSetResult,
        reset,
        getSessionDuration,
      }}
    >
      {children}
    </ScreeningContext.Provider>
  );
}
