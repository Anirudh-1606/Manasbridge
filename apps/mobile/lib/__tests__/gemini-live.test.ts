import { ConnectionState } from '@manasbridge/shared';
import { GeminiLiveClient } from '../gemini-live';

// --- Mock WebSocket ---

interface MockWSInstance {
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  send: jest.Mock;
  close: jest.Mock;
  readyState: number;
}

let mockWsInstance: MockWSInstance;

class MockWebSocket {
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  send = jest.fn();
  close = jest.fn(() => {
    setTimeout(() => this.onclose?.(), 0);
  });
  readyState = 1;

  constructor(_url: string) {
    mockWsInstance = this;
  }
}

// @ts-expect-error - mocking global WebSocket
global.WebSocket = MockWebSocket;

jest.mock('react-native-quick-base64', () => ({
  fromByteArray: (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64'),
  toByteArray: (base64: string): Uint8Array => {
    const buf = Buffer.from(base64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  },
}));

function createClient(overrides = {}) {
  return new GeminiLiveClient({
    apiKey: 'test-api-key',
    ...overrides,
  });
}

describe('GeminiLiveClient', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('connection lifecycle', () => {
    it('should start in IDLE state', () => {
      const client = createClient();
      expect(client.getConnectionState()).toBe(ConnectionState.IDLE);
    });

    it('should transition to CONNECTING on connect()', () => {
      const client = createClient();
      const stateChanges: ConnectionState[] = [];
      client.on('connectionStateChange', (state) => stateChanges.push(state));

      client.connect();

      expect(client.getConnectionState()).toBe(ConnectionState.CONNECTING);
      expect(stateChanges).toContain(ConnectionState.CONNECTING);
    });

    it('should transition to ACTIVE after setupComplete', () => {
      const client = createClient();
      const stateChanges: ConnectionState[] = [];
      client.on('connectionStateChange', (state) => stateChanges.push(state));

      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      expect(client.getConnectionState()).toBe(ConnectionState.ACTIVE);
      expect(stateChanges).toEqual([ConnectionState.CONNECTING, ConnectionState.ACTIVE]);
    });

    it('should transition to CLOSED on explicit disconnect()', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      client.disconnect();
      jest.runAllTimers();

      expect(client.getConnectionState()).toBe(ConnectionState.CLOSED);
    });

    it('should not reconnect after explicit disconnect()', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      client.disconnect();
      jest.runAllTimers();

      // Should be CLOSED, not RECONNECTING
      expect(client.getConnectionState()).toBe(ConnectionState.CLOSED);
    });
  });

  describe('setup message', () => {
    it('should send setup message with responseModalities ["AUDIO"]', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();

      expect(mockWsInstance.send).toHaveBeenCalledTimes(1);
      const msg = JSON.parse(mockWsInstance.send.mock.calls[0][0]);

      expect(msg.setup).toBeDefined();
      expect(msg.setup.generationConfig.responseModalities).toEqual(['AUDIO']);
    });

    it('should include transcription flags when enabled', () => {
      const client = createClient({ enableTranscription: true });
      client.connect();
      mockWsInstance.onopen!();

      const msg = JSON.parse(mockWsInstance.send.mock.calls[0][0]);
      expect(msg.setup.inputAudioTranscription).toEqual({});
      expect(msg.setup.outputAudioTranscription).toEqual({});
    });

    it('should not include transcription flags when disabled', () => {
      const client = createClient({ enableTranscription: false });
      client.connect();
      mockWsInstance.onopen!();

      const msg = JSON.parse(mockWsInstance.send.mock.calls[0][0]);
      expect(msg.setup.inputAudioTranscription).toBeUndefined();
      expect(msg.setup.outputAudioTranscription).toBeUndefined();
    });

    it('should include system instruction when provided', () => {
      const client = createClient({ systemInstruction: 'You are a counselor.' });
      client.connect();
      mockWsInstance.onopen!();

      const msg = JSON.parse(mockWsInstance.send.mock.calls[0][0]);
      expect(msg.setup.systemInstruction.parts[0].text).toBe('You are a counselor.');
    });

    it('should emit setupComplete event', () => {
      const client = createClient();
      const setupFn = jest.fn();
      client.on('setupComplete', setupFn);

      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      expect(setupFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('message parsing', () => {
    function connectAndSetup(client: GeminiLiveClient) {
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });
    }

    it('should emit audioChunk for audio parts', () => {
      const client = createClient();
      const audioFn = jest.fn();
      client.on('audioChunk', audioFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({
        data: JSON.stringify({
          serverContent: {
            modelTurn: {
              parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: 'AQID' } }],
            },
          },
        }),
      });

      expect(audioFn).toHaveBeenCalledWith('AQID');
    });

    it('should emit transcript for text parts', () => {
      const client = createClient();
      const transcriptFn = jest.fn();
      client.on('transcript', transcriptFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({
        data: JSON.stringify({
          serverContent: {
            modelTurn: {
              parts: [{ text: 'Hello' }],
            },
          },
        }),
      });

      expect(transcriptFn).toHaveBeenCalledWith('Hello', false);
    });

    it('should emit transcript for inputTranscription', () => {
      const client = createClient();
      const transcriptFn = jest.fn();
      client.on('transcript', transcriptFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({
        data: JSON.stringify({
          serverContent: {
            inputTranscription: { text: 'User said something' },
          },
        }),
      });

      expect(transcriptFn).toHaveBeenCalledWith('User said something', true);
    });

    it('should emit transcript for outputTranscription', () => {
      const client = createClient();
      const transcriptFn = jest.fn();
      client.on('transcript', transcriptFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({
        data: JSON.stringify({
          serverContent: {
            outputTranscription: { text: 'Model response' },
          },
        }),
      });

      expect(transcriptFn).toHaveBeenCalledWith('Model response', false);
    });

    it('should emit turnComplete', () => {
      const client = createClient();
      const turnFn = jest.fn();
      client.on('turnComplete', turnFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({
        data: JSON.stringify({
          serverContent: { turnComplete: true },
        }),
      });

      expect(turnFn).toHaveBeenCalledTimes(1);
    });

    it('should emit interrupted', () => {
      const client = createClient();
      const interruptFn = jest.fn();
      client.on('interrupted', interruptFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({
        data: JSON.stringify({
          serverContent: { interrupted: true },
        }),
      });

      expect(interruptFn).toHaveBeenCalledTimes(1);
    });

    it('should emit error on invalid JSON', () => {
      const client = createClient();
      const errorFn = jest.fn();
      client.on('error', errorFn);

      connectAndSetup(client);

      mockWsInstance.onmessage!({ data: 'not json' });

      expect(errorFn).toHaveBeenCalledTimes(1);
      expect(errorFn.mock.calls[0][0].message).toBe('Failed to parse server message');
    });
  });

  describe('sending messages', () => {
    it('should send audio in correct format when ACTIVE', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      client.sendAudio('base64data');

      // setup + sendAudio
      expect(mockWsInstance.send).toHaveBeenCalledTimes(2);
      const msg = JSON.parse(mockWsInstance.send.mock.calls[1][0]);
      expect(msg.realtimeInput.mediaChunks[0].mimeType).toBe('audio/pcm;rate=16000');
      expect(msg.realtimeInput.mediaChunks[0].data).toBe('base64data');
    });

    it('should send text in correct format when ACTIVE', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      client.sendText('Hello');

      const msg = JSON.parse(mockWsInstance.send.mock.calls[1][0]);
      expect(msg.clientContent.turns[0].role).toBe('user');
      expect(msg.clientContent.turns[0].parts[0].text).toBe('Hello');
      expect(msg.clientContent.turnComplete).toBe(true);
    });

    it('should warn and not send audio when not ACTIVE', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      const client = createClient();

      client.sendAudio('data');

      expect(consoleSpy).toHaveBeenCalledWith(
        '[GeminiLive] Cannot send audio: connection not active',
      );
      consoleSpy.mockRestore();
    });

    it('should warn and not send text when not ACTIVE', () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      const client = createClient();

      client.sendText('Hello');

      expect(consoleSpy).toHaveBeenCalledWith(
        '[GeminiLive] Cannot send text: connection not active',
      );
      consoleSpy.mockRestore();
    });
  });

  describe('reconnection', () => {
    it('should attempt reconnect on unexpected close', () => {
      const client = createClient();
      const stateChanges: ConnectionState[] = [];
      client.on('connectionStateChange', (state) => stateChanges.push(state));

      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      // Simulate unexpected close
      mockWsInstance.onclose!();

      expect(client.getConnectionState()).toBe(ConnectionState.RECONNECTING);
    });

    it('should use exponential backoff for reconnects', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      // First close → reconnect after 1s
      mockWsInstance.onclose!();
      expect(client.getConnectionState()).toBe(ConnectionState.RECONNECTING);

      jest.advanceTimersByTime(1000);
      // Should have attempted reconnect (new WS created = CONNECTING)
      expect(client.getConnectionState()).toBe(ConnectionState.CONNECTING);
    });

    it('should reach ERROR state after max reconnect attempts', () => {
      const client = createClient();
      const errorFn = jest.fn();
      client.on('error', errorFn);

      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      // Exhaust all 4 reconnect attempts
      for (let i = 0; i < 4; i++) {
        mockWsInstance.onclose!();
        jest.advanceTimersByTime(Math.pow(2, i) * 1000);
      }

      // 5th close after exhausting attempts
      mockWsInstance.onclose!();

      expect(client.getConnectionState()).toBe(ConnectionState.ERROR);
      expect(errorFn).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Max reconnect attempts reached',
      }));
    });

    it('should handle goAway message with proactive reconnect', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      mockWsInstance.onmessage!({
        data: JSON.stringify({ goAway: { timeLeft: '30s' } }),
      });

      expect(client.getConnectionState()).toBe(ConnectionState.RECONNECTING);
    });
  });

  describe('event management', () => {
    it('should support on/off for event listeners', () => {
      const client = createClient();
      const fn = jest.fn();

      client.on('setupComplete', fn);
      client.connect();
      mockWsInstance.onopen!();
      mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });

      expect(fn).toHaveBeenCalledTimes(1);

      client.off('setupComplete', fn);
      // Reset for new connect
      client.disconnect();
      jest.runAllTimers();
    });

    it('should not error when emitting event with no listeners', () => {
      const client = createClient();
      client.connect();
      mockWsInstance.onopen!();

      expect(() => {
        mockWsInstance.onmessage!({ data: JSON.stringify({ setupComplete: {} }) });
      }).not.toThrow();
    });
  });
});
