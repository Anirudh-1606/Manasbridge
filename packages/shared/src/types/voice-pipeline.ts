// --- Connection State ---

export const ConnectionState = {
  IDLE: 'IDLE',
  CONNECTING: 'CONNECTING',
  ACTIVE: 'ACTIVE',
  RECONNECTING: 'RECONNECTING',
  ERROR: 'ERROR',
  CLOSED: 'CLOSED',
} as const;

export type ConnectionState = (typeof ConnectionState)[keyof typeof ConnectionState];

// --- Audio Config ---

export interface AudioConfig {
  inputSampleRate: number;
  outputSampleRate: number;
  channelCount: number;
  bitDepth: number;
  chunkDurationMs: number;
  inputMimeType: string;
  outputMimeType: string;
}

// --- Gemini Client → Server Messages ---

export interface GeminiSetupMessage {
  setup: {
    model: string;
    generationConfig: {
      responseModalities: ['AUDIO'];
      speechConfig?: {
        voiceConfig?: {
          prebuiltVoiceConfig?: {
            voiceName: string;
          };
        };
      };
    };
    systemInstruction?: {
      parts: Array<{ text: string }>;
    };
    realtimeInputConfig?: {
      automaticActivityDetection?: {
        disabled?: boolean;
      };
    };
    inputAudioTranscription?: Record<string, never>;
    outputAudioTranscription?: Record<string, never>;
  };
}

export interface GeminiAudioInputMessage {
  realtimeInput: {
    mediaChunks: Array<{
      mimeType: string;
      data: string;
    }>;
  };
}

export interface GeminiClientContentMessage {
  clientContent: {
    turns: Array<{
      role: 'user';
      parts: Array<{ text: string }>;
    }>;
    turnComplete: boolean;
  };
}

export type GeminiClientMessage =
  | GeminiSetupMessage
  | GeminiAudioInputMessage
  | GeminiClientContentMessage;

// --- Gemini Server → Client Messages ---

export interface GeminiAudioPart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

export interface GeminiTextPart {
  text: string;
}

export type GeminiPart = GeminiAudioPart | GeminiTextPart;

export interface GeminiServerContentMessage {
  serverContent: {
    modelTurn?: {
      parts: GeminiPart[];
    };
    turnComplete?: boolean;
    interrupted?: boolean;
    inputTranscription?: {
      text: string;
    };
    outputTranscription?: {
      text: string;
    };
  };
}

export interface GeminiSetupCompleteMessage {
  setupComplete: Record<string, never>;
}

export interface GeminiGoAwayMessage {
  goAway: {
    timeLeft: string;
  };
}

export type GeminiServerMessage =
  | GeminiServerContentMessage
  | GeminiSetupCompleteMessage
  | GeminiGoAwayMessage;

// --- Callbacks ---

export interface GeminiLiveCallbacks {
  onAudioChunk: (base64Audio: string) => void;
  onTranscript: (text: string, isInput: boolean) => void;
  onTurnComplete: () => void;
  onError: (error: Error) => void;
  onConnectionStateChange: (state: ConnectionState) => void;
  onInterrupted: () => void;
  onSetupComplete: () => void;
}

// --- Type Guards ---

export function isGeminiAudioPart(part: GeminiPart): part is GeminiAudioPart {
  return 'inlineData' in part;
}

export function isGeminiTextPart(part: GeminiPart): part is GeminiTextPart {
  return 'text' in part;
}
