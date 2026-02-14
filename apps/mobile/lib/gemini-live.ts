import {
  ConnectionState,
  isGeminiAudioPart,
  isGeminiTextPart,
} from '@manasbridge/shared';
import type {
  GeminiServerMessage,
  GeminiSetupMessage,
  GeminiAudioInputMessage,
  GeminiClientContentMessage,
  GeminiServerContentMessage,
} from '@manasbridge/shared';
import { DEFAULT_AUDIO_CONFIG } from '@manasbridge/shared';

// --- Event types ---

type GeminiLiveEvent =
  | 'audioChunk'
  | 'transcript'
  | 'turnComplete'
  | 'error'
  | 'connectionStateChange'
  | 'interrupted'
  | 'setupComplete';

interface EventCallbacks {
  audioChunk: (base64Audio: string) => void;
  transcript: (text: string, isInput: boolean) => void;
  turnComplete: () => void;
  error: (error: Error) => void;
  connectionStateChange: (state: ConnectionState) => void;
  interrupted: () => void;
  setupComplete: () => void;
}

// --- Config ---

export interface GeminiLiveConfig {
  apiKey: string;
  model?: string;
  voiceName?: string;
  systemInstruction?: string;
  enableTranscription?: boolean;
}

const DEFAULT_MODEL = 'models/gemini-2.5-flash';
const DEFAULT_VOICE = 'Aoede';
const MAX_RECONNECT_ATTEMPTS = 4;
const BASE_RECONNECT_DELAY_MS = 1000;

// --- Client ---

export class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private connectionState: ConnectionState = ConnectionState.IDLE;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private explicitDisconnect = false;
  private readonly config: Required<GeminiLiveConfig>;
  private readonly listeners = new Map<GeminiLiveEvent, Set<(...args: never[]) => void>>();

  constructor(config: GeminiLiveConfig) {
    this.config = {
      apiKey: config.apiKey,
      model: config.model ?? DEFAULT_MODEL,
      voiceName: config.voiceName ?? DEFAULT_VOICE,
      systemInstruction: config.systemInstruction ?? '',
      enableTranscription: config.enableTranscription ?? true,
    };
  }

  // --- Public API ---

  connect(): void {
    if (
      this.connectionState === ConnectionState.CONNECTING ||
      this.connectionState === ConnectionState.ACTIVE
    ) {
      return;
    }

    this.explicitDisconnect = false;
    this.setConnectionState(ConnectionState.CONNECTING);

    const url = this.buildWebSocketUrl();
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.sendSetupMessage();
    };

    this.ws.onmessage = (event: MessageEvent) => {
      this.handleMessage(event);
    };

    this.ws.onerror = () => {
      this.emit('error', new Error('WebSocket error'));
    };

    this.ws.onclose = () => {
      if (!this.explicitDisconnect) {
        this.attemptReconnect();
      } else {
        this.setConnectionState(ConnectionState.CLOSED);
        this.cleanup();
      }
    };
  }

  disconnect(): void {
    this.explicitDisconnect = true;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      this.ws.close();
    } else {
      this.setConnectionState(ConnectionState.CLOSED);
    }

    this.cleanup();
  }

  sendAudio(base64PcmChunk: string): void {
    if (this.connectionState !== ConnectionState.ACTIVE) {
      console.warn('[GeminiLive] Cannot send audio: connection not active');
      return;
    }

    const message: GeminiAudioInputMessage = {
      realtimeInput: {
        mediaChunks: [
          {
            mimeType: DEFAULT_AUDIO_CONFIG.inputMimeType,
            data: base64PcmChunk,
          },
        ],
      },
    };

    this.ws?.send(JSON.stringify(message));
  }

  sendText(text: string): void {
    if (this.connectionState !== ConnectionState.ACTIVE) {
      console.warn('[GeminiLive] Cannot send text: connection not active');
      return;
    }

    const message: GeminiClientContentMessage = {
      clientContent: {
        turns: [{ role: 'user', parts: [{ text }] }],
        turnComplete: true,
      },
    };

    this.ws?.send(JSON.stringify(message));
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  // --- Event registration ---

  on<E extends GeminiLiveEvent>(event: E, callback: EventCallbacks[E]): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as (...args: never[]) => void);
  }

  off<E extends GeminiLiveEvent>(event: E, callback: EventCallbacks[E]): void {
    this.listeners.get(event)?.delete(callback as (...args: never[]) => void);
  }

  // --- Internal ---

  private buildWebSocketUrl(): string {
    return `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${this.config.apiKey}`;
  }

  private sendSetupMessage(): void {
    const setup: GeminiSetupMessage = {
      setup: {
        model: this.config.model,
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: this.config.voiceName,
              },
            },
          },
        },
      },
    };

    if (this.config.systemInstruction) {
      setup.setup.systemInstruction = {
        parts: [{ text: this.config.systemInstruction }],
      };
    }

    if (this.config.enableTranscription) {
      setup.setup.inputAudioTranscription = {};
      setup.setup.outputAudioTranscription = {};
    }

    this.ws?.send(JSON.stringify(setup));
  }

  private handleMessage(event: MessageEvent): void {
    let message: GeminiServerMessage;

    try {
      message = JSON.parse(String(event.data)) as GeminiServerMessage;
    } catch {
      this.emit('error', new Error('Failed to parse server message'));
      return;
    }

    if ('setupComplete' in message) {
      this.reconnectAttempts = 0;
      this.setConnectionState(ConnectionState.ACTIVE);
      this.emit('setupComplete');
      return;
    }

    if ('goAway' in message) {
      // Proactive reconnect before session expires
      this.attemptReconnect();
      return;
    }

    if ('serverContent' in message) {
      this.handleServerContent(message);
    }
  }

  private handleServerContent(message: GeminiServerContentMessage): void {
    const content = message.serverContent;

    if (content.modelTurn?.parts) {
      for (const part of content.modelTurn.parts) {
        if (isGeminiAudioPart(part)) {
          this.emit('audioChunk', part.inlineData.data);
        } else if (isGeminiTextPart(part)) {
          this.emit('transcript', part.text, false);
        }
      }
    }

    if (content.inputTranscription?.text) {
      this.emit('transcript', content.inputTranscription.text, true);
    }

    if (content.outputTranscription?.text) {
      this.emit('transcript', content.outputTranscription.text, false);
    }

    if (content.interrupted) {
      this.emit('interrupted');
    }

    if (content.turnComplete) {
      this.emit('turnComplete');
    }
  }

  private attemptReconnect(): void {
    if (this.explicitDisconnect) {
      return;
    }

    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this.setConnectionState(ConnectionState.ERROR);
      this.emit('error', new Error('Max reconnect attempts reached'));
      this.cleanup();
      return;
    }

    this.setConnectionState(ConnectionState.RECONNECTING);
    const delay = BASE_RECONNECT_DELAY_MS * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private setConnectionState(state: ConnectionState): void {
    if (this.connectionState !== state) {
      this.connectionState = state;
      this.emit('connectionStateChange', state);
    }
  }

  private cleanup(): void {
    this.ws = null;
  }

  private emit<E extends GeminiLiveEvent>(event: E, ...args: Parameters<EventCallbacks[E]>): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      for (const cb of callbacks) {
        (cb as (...a: Parameters<EventCallbacks[E]>) => void)(...args);
      }
    }
  }
}
