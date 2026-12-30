import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { AppLanguage } from './aiSafetyGuard';
import { getWhisperModelPath, isWhisperModelDownloaded } from '../core/modelManager';
import { logger } from '../core/logger';

export type VoiceEngineMode = 'whisper' | 'native' | 'unavailable';

export interface VoiceCallbacks {
  onModeChange?: (mode: VoiceEngineMode) => void;
  onPartialResult?: (text: string) => void;
  onFinalResult?: (text: string) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}

interface SpeechModuleLike {
  speak: (
    text: string,
    options?: {
      language?: string;
      rate?: number;
      pitch?: number;
      onDone?: () => void;
      onStopped?: () => void;
      onError?: () => void;
    }
  ) => void;
  stop: () => void;
}

interface SpeechRecognitionModuleLike {
  isRecognitionAvailable: () => boolean;
  supportsOnDeviceRecognition: () => boolean;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  androidTriggerOfflineModelDownload: (options: {
    locale: string;
  }) => Promise<{ status: string; message: string }>;
  start: (options: {
    lang?: string;
    interimResults?: boolean;
    requiresOnDeviceRecognition?: boolean;
    continuous?: boolean;
  }) => void;
  stop: () => void;
  abort: () => void;
  addListener: (
    event: string,
    listener: (payload: unknown) => void
  ) => { remove: () => void };
}

interface WhisperContextHandle {
  transcribe: (
    filePathOrBase64: string,
    options?: { language?: string }
  ) => { stop: () => Promise<void>; promise: Promise<{ result?: string }> };
  transcribeData: (
    data: ArrayBuffer,
    options: { language?: string }
  ) => { stop: () => Promise<void>; promise: Promise<{ result?: string }> };
  release: () => Promise<void>;
}

interface WhisperRealtimeHandle {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  release: () => Promise<void>;
}

export function getSpeechLocaleForLanguage(language: AppLanguage): string {
  switch (language) {
    case 'tl':
    case 'hil':
      return 'fil-PH';
    default:
      return 'en-PH';
  }
}

export function getWhisperLanguageForAppLanguage(language: AppLanguage): string {
  switch (language) {
    case 'en':
      return 'en';
    case 'tl':
      return 'tl';
    case 'hil':
      return 'auto';
  }
}

/**
 * Strips markdown formatting, emojis, and noisy punctuation so offline TTS
 * reads emergency steps and hotline numbers clearly.
 */
export function sanitizeTextForSpeech(text: string): string {
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/[•▪▸►]/g, ' ')
    .replace(/\n+/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function tryLoadExpoSpeech(): SpeechModuleLike | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-speech') as SpeechModuleLike;
    if (mod && typeof mod.speak === 'function') return mod;
    return null;
  } catch {
    return null;
  }
}

function tryLoadSpeechRecognition(): SpeechRecognitionModuleLike | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pkg = require('expo-speech-recognition') as {
      ExpoSpeechRecognitionModule?: SpeechRecognitionModuleLike;
    };
    const mod = pkg?.ExpoSpeechRecognitionModule;
    if (mod && typeof mod.start === 'function' && typeof mod.isRecognitionAvailable === 'function') {
      return mod;
    }
    return null;
  } catch {
    return null;
  }
}

export function isWhisperNativeAvailable(): boolean {
  try {
    return Boolean(NativeModules?.RNWhisper);
  } catch {
    return false;
  }
}

export function isNativeSpeechRecognitionAvailable(): boolean {
  const mod = tryLoadSpeechRecognition();
  if (!mod) return false;
  try {
    return Boolean(mod.isRecognitionAvailable());
  } catch {
    return false;
  }
}

export function speakOfflineText(
  text: string,
  language: AppLanguage,
  onDone?: () => void
): void {
  const speech = tryLoadExpoSpeech();
  if (!speech) {
    if (onDone) onDone();
    return;
  }
  const clean = sanitizeTextForSpeech(text);
  if (!clean) {
    if (onDone) onDone();
    return;
  }
  try {
    speech.stop();
    speech.speak(clean, {
      language: getSpeechLocaleForLanguage(language),
      rate: 0.96,
      pitch: 1.0,
      onDone,
      onStopped: onDone,
      onError: onDone,
    });
  } catch (err) {
    logger.warn('Offline TTS failed:', err);
    if (onDone) onDone();
  }
}

export function stopSpeaking(): void {
  const speech = tryLoadExpoSpeech();
  try {
    speech?.stop();
  } catch {
    // Ignore when already stopped
  }
}

export async function triggerOfflineSpeechPackDownload(
  language: AppLanguage
): Promise<{ status: string; message: string } | null> {
  const mod = tryLoadSpeechRecognition();
  if (!mod || Platform.OS !== 'android') return null;
  try {
    return await mod.androidTriggerOfflineModelDownload({
      locale: getSpeechLocaleForLanguage(language),
    });
  } catch (err) {
    logger.warn('Failed to trigger Android offline speech pack download:', err);
    return null;
  }
}

async function ensureAndroidMicPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Microphone Permission',
        message: 'BuliganAI needs microphone access for offline emergency voice chat.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export class BuliganVoiceEngine {
  private activeMode: VoiceEngineMode = 'unavailable';
  private whisperContext: WhisperContextHandle | null = null;
  private realtimeTranscriber: WhisperRealtimeHandle | null = null;
  private nativeSubs: Array<{ remove: () => void }> = [];
  private latestTranscript: string = '';
  private isListeningState: boolean = false;

  public isListening(): boolean {
    return this.isListeningState;
  }

  public getActiveMode(): VoiceEngineMode {
    return this.activeMode;
  }

  public async transcribeAudioFileOffline(
    filePath: string,
    language: AppLanguage
  ): Promise<string | null> {
    if (!isWhisperNativeAvailable() || !(await isWhisperModelDownloaded())) {
      return null;
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const whisper = require('whisper.rn') as {
        initWhisper: (opts: { filePath: string }) => Promise<WhisperContextHandle>;
      };
      if (!this.whisperContext) {
        this.whisperContext = await whisper.initWhisper({ filePath: getWhisperModelPath() });
      }
      const { promise } = this.whisperContext.transcribe(filePath, {
        language: getWhisperLanguageForAppLanguage(language),
      });
      const res = await promise;
      return res.result?.trim() || null;
    } catch (err) {
      logger.warn('Whisper file transcription failed:', err);
      return null;
    }
  }

  public async startListening(
    language: AppLanguage,
    callbacks: VoiceCallbacks
  ): Promise<VoiceEngineMode> {
    if (this.isListeningState) {
      await this.stopListening(callbacks);
    }

    const hasMic = await ensureAndroidMicPermission();
    if (!hasMic) {
      callbacks.onError?.('Microphone permission is required for voice emergency chat.');
      return 'unavailable';
    }

    this.latestTranscript = '';

    // Path 1: 100% offline Whisper.cpp (works on ANY Android phone without Google Services)
    if (isWhisperNativeAvailable() && (await isWhisperModelDownloaded())) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const whisper = require('whisper.rn') as {
          initWhisper: (opts: { filePath: string }) => Promise<WhisperContextHandle>;
        };
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const rt = require('whisper.rn/realtime-transcription') as {
          RealtimeTranscriber: new (
            deps: { whisperContext: WhisperContextHandle; audioStream: unknown },
            opts: Record<string, unknown>,
            cbs: {
              onTranscribe?: (evt: { data?: { result?: string } }) => void;
              onError?: (err: string) => void;
            }
          ) => WhisperRealtimeHandle;
        };
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const adapterPkg = require('whisper.rn/realtime-transcription/adapters/AudioPcmStreamAdapter') as {
          AudioPcmStreamAdapter: new () => unknown;
        };

        if (!this.whisperContext) {
          this.whisperContext = await whisper.initWhisper({ filePath: getWhisperModelPath() });
        }

        const audioStream = new adapterPkg.AudioPcmStreamAdapter();
        this.realtimeTranscriber = new rt.RealtimeTranscriber(
          { whisperContext: this.whisperContext, audioStream },
          {
            audioSliceSec: 20,
            audioMinSec: 1,
            transcribeOptions: {
              language: getWhisperLanguageForAppLanguage(language),
            },
          },
          {
            onTranscribe: (evt) => {
              const text = evt.data?.result?.trim();
              if (text) {
                this.latestTranscript = text;
                callbacks.onPartialResult?.(text);
              }
            },
            onError: (errMsg) => {
              callbacks.onError?.(errMsg);
            },
          }
        );

        await this.realtimeTranscriber.start();
        this.activeMode = 'whisper';
        this.isListeningState = true;
        callbacks.onModeChange?.('whisper');
        return 'whisper';
      } catch (err) {
        logger.warn('Whisper realtime start failed, trying Android native STT fallback:', err);
        await this.cleanupWhisperRealtime();
      }
    }

    // Path 2: Android Native SpeechRecognizer (expo-speech-recognition)
    const nativeMod = tryLoadSpeechRecognition();
    if (nativeMod && isNativeSpeechRecognitionAvailable()) {
      try {
        const perm = await nativeMod.requestPermissionsAsync();
        if (!perm.granted) {
          callbacks.onError?.('Speech recognition permission denied.');
          return 'unavailable';
        }

        this.clearNativeListeners();
        this.nativeSubs.push(
          nativeMod.addListener('result', (raw) => {
            const evt = raw as {
              isFinal?: boolean;
              results?: Array<{ transcript?: string }>;
            };
            const transcript = evt.results?.[0]?.transcript?.trim();
            if (!transcript) return;
            this.latestTranscript = transcript;
            if (evt.isFinal) {
              callbacks.onFinalResult?.(transcript);
            } else {
              callbacks.onPartialResult?.(transcript);
            }
          })
        );
        this.nativeSubs.push(
          nativeMod.addListener('error', (raw) => {
            const evt = raw as { message?: string; error?: string };
            this.isListeningState = false;
            callbacks.onError?.(
              evt.message || evt.error || 'Voice recognition failed. Try downloading the offline Whisper pack.'
            );
            callbacks.onEnd?.();
          })
        );
        this.nativeSubs.push(
          nativeMod.addListener('end', () => {
            this.isListeningState = false;
            callbacks.onEnd?.();
          })
        );

        const preferOnDevice = nativeMod.supportsOnDeviceRecognition();
        nativeMod.start({
          lang: getSpeechLocaleForLanguage(language),
          interimResults: true,
          requiresOnDeviceRecognition: preferOnDevice,
        });

        this.activeMode = 'native';
        this.isListeningState = true;
        callbacks.onModeChange?.('native');
        return 'native';
      } catch (err) {
        logger.warn('Native speech recognition failed:', err);
        this.clearNativeListeners();
      }
    }

    // Path 3: Expo Go / Unsupported runtime
    this.activeMode = 'unavailable';
    this.isListeningState = false;
    callbacks.onModeChange?.('unavailable');
    callbacks.onError?.(
      'Offline voice input needs the Standalone APK and the ~32 MB Whisper Voice Pack (open Model Manager to download).'
    );
    return 'unavailable';
  }

  public async stopListening(callbacks?: VoiceCallbacks): Promise<string> {
    const mode = this.activeMode;
    this.isListeningState = false;

    if (mode === 'whisper') {
      await this.cleanupWhisperRealtime();
      const text = this.latestTranscript.trim();
      if (text) callbacks?.onFinalResult?.(text);
      callbacks?.onEnd?.();
      return text;
    }

    if (mode === 'native') {
      const nativeMod = tryLoadSpeechRecognition();
      try {
        nativeMod?.stop();
      } catch {
        // Ignore
      }
      this.clearNativeListeners();
      return this.latestTranscript.trim();
    }

    return '';
  }

  public async release(): Promise<void> {
    await this.cleanupWhisperRealtime();
    this.clearNativeListeners();
    if (this.whisperContext) {
      try {
        await this.whisperContext.release();
      } catch {
        // Ignore
      }
      this.whisperContext = null;
    }
    this.activeMode = 'unavailable';
    this.isListeningState = false;
  }

  private async cleanupWhisperRealtime(): Promise<void> {
    if (this.realtimeTranscriber) {
      try {
        await this.realtimeTranscriber.stop();
        await this.realtimeTranscriber.release();
      } catch {
        // Ignore cleanup errors
      }
      this.realtimeTranscriber = null;
    }
  }

  private clearNativeListeners(): void {
    for (const sub of this.nativeSubs) {
      try {
        sub.remove();
      } catch {
        // Ignore
      }
    }
    this.nativeSubs = [];
  }
}

export const voiceEngine = new BuliganVoiceEngine();
