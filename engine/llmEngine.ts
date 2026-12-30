import { AppState, AppStateStatus, NativeModules } from 'react-native';
import {
  FormattedMessage,
  GenerationParams,
  LLMEngineState,
  ModelArchitecture,
} from './types';
import {
  formatPromptForModel,
  getStopTokensForArchitecture,
} from './promptTemplates';
import { truncateContextWindow } from './tokenCounter';
import { logger } from '../core/logger';

export type TokenCallback = (token: string) => void;

interface NativeLlamaContext {
  completion: (
    params: {
      prompt: string;
      n_predict?: number;
      temperature?: number;
      top_p?: number;
      stop?: string[];
    },
    callback?: (data: { token: string }) => void
  ) => Promise<{ text: string; timings?: { predicted_per_second?: number; predicted_n?: number } }>;
  stopCompletion?: () => Promise<void>;
  release: () => Promise<void>;
}

interface LlamaRNModule {
  initLlama: (params: {
    model: string;
    n_ctx: number;
    n_threads?: number;
    n_gpu_layers?: number;
    use_mmap?: boolean;
    use_mlock?: boolean;
  }) => Promise<NativeLlamaContext>;
}

function tryLoadLlamaRN(): LlamaRNModule | null {
  try {
    // Verify the actual native C++ RNLlama module is linked (it is null inside Expo Go)
    if (!NativeModules?.RNLlama) {
      return null;
    }
    // Dynamic require so Expo Go never crashes when native C++ module is absent
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('llama.rn') as LlamaRNModule;
    if (mod && typeof mod.initLlama === 'function') {
      return mod;
    }
    return null;
  } catch {
    return null;
  }
}

export class BuliganLLMEngine {
  private nativeContext: NativeLlamaContext | null = null;
  private appStateSub: { remove: () => void } | null = null;
  private isGenerating: boolean = false;

  private state: LLMEngineState = {
    isModelLoaded: false,
    activeModelId: null,
    modelPath: null,
    activeArchitecture: 'gemma',
    contextLength: 2048,
    tokensPerSecond: 0,
  };

  public isNativeAvailable(): boolean {
    return tryLoadLlamaRN() !== null;
  }

  public getState(): LLMEngineState {
    return { ...this.state };
  }

  public async loadModel(
    modelPath: string,
    architecture: ModelArchitecture = 'gemma',
    contextLength: number = 2048,
    modelId?: string
  ): Promise<boolean> {
    const llamaRN = tryLoadLlamaRN();
    if (!llamaRN) {
      logger.warn('llama.rn native binary not available (running in Expo Go). Using offline RAG fallback.');
      return false;
    }

    // Already loaded in RAM — skip redundant reload
    if (this.nativeContext && this.state.isModelLoaded && this.state.modelPath === modelPath) {
      return true;
    }

    if (this.nativeContext) {
      await this.releaseModel();
    }

    logger.info(`Initializing llama.rn GGUF model: ${modelPath} (${architecture}, n_ctx=${contextLength})`);

    let effectiveCtx = contextLength;
    try {
      this.nativeContext = await llamaRN.initLlama({
        model: modelPath,
        n_ctx: effectiveCtx,
        n_threads: 4,
        n_gpu_layers: 0, // Safe default for low-to-mid-range Android devices
        use_mmap: true,
        use_mlock: false,
      });
    } catch (primaryErr) {
      logger.warn(
        `Primary initLlama failed at n_ctx=${effectiveCtx}, retrying with low-RAM fallback (n_ctx=1024):`,
        primaryErr
      );
      effectiveCtx = 1024;
      try {
        this.nativeContext = await llamaRN.initLlama({
          model: modelPath,
          n_ctx: effectiveCtx,
          n_threads: 2,
          n_gpu_layers: 0,
          use_mmap: true,
          use_mlock: false,
        });
      } catch (fallbackErr) {
        const msg =
          (fallbackErr as Error)?.message ||
          (primaryErr as Error)?.message ||
          'Failed to initialize GGUF model (insufficient RAM or unsupported GGUF architecture).';
        throw new Error(msg);
      }
    }

    this.state = {
      isModelLoaded: true,
      activeModelId: modelId ?? null,
      modelPath,
      activeArchitecture: architecture,
      contextLength: effectiveCtx,
      tokensPerSecond: 0,
    };

    // Low-RAM lifecycle guard: release native context when backgrounded and idle
    if (!this.appStateSub) {
      this.appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
        if (nextState === 'background' && this.nativeContext && !this.isGenerating) {
          logger.info('App backgrounded while idle — releasing GGUF context to free RAM.');
          void this.releaseModel();
        }
      });
    }

    return true;
  }

  public async generateResponse(
    messages: FormattedMessage[],
    ragContext?: string,
    params?: GenerationParams,
    onToken?: TokenCallback
  ): Promise<{ text: string; tokensPerSecond: number; totalTokens: number }> {
    if (!this.state.isModelLoaded || !this.nativeContext) {
      throw new Error('Native GGUF model not loaded.');
    }

    const trimmed = truncateContextWindow(messages, this.state.contextLength);
    const formattedPrompt = formatPromptForModel(
      trimmed,
      this.state.activeArchitecture,
      ragContext
    );
    const stopTokens =
      params?.stopTokens || getStopTokensForArchitecture(this.state.activeArchitecture);

    const startTime = Date.now();
    let streamedText = '';
    let tokenCount = 0;

    this.isGenerating = true;
    try {
      const result = await this.nativeContext.completion(
        {
          prompt: formattedPrompt,
          n_predict: params?.maxTokens ?? 256,
          temperature: params?.temperature ?? 0.4,
          top_p: params?.topP ?? 0.9,
          stop: stopTokens,
        },
        (data) => {
          if (data.token) {
            streamedText += data.token;
            tokenCount++;
            if (onToken) {
              onToken(data.token);
            }
          }
        }
      );

      const durationSeconds = Math.max((Date.now() - startTime) / 1000, 0.05);
      const tps =
        result.timings?.predicted_per_second ??
        parseFloat((tokenCount / durationSeconds).toFixed(1));

      this.state.tokensPerSecond = parseFloat(tps.toFixed(1));

      return {
        text: (result.text || streamedText).trim(),
        tokensPerSecond: this.state.tokensPerSecond,
        totalTokens: result.timings?.predicted_n ?? tokenCount,
      };
    } finally {
      this.isGenerating = false;
    }
  }

  public async stopGeneration(): Promise<void> {
    if (this.nativeContext && typeof this.nativeContext.stopCompletion === 'function') {
      logger.info('Stopping active llama.rn token generation');
      try {
        await this.nativeContext.stopCompletion();
      } catch {
        // Ignore if already stopped
      }
    }
  }

  public async releaseModel(): Promise<void> {
    if (this.nativeContext) {
      logger.info('Releasing llama.rn native GGUF context from RAM');
      await this.nativeContext.release();
      this.nativeContext = null;
    }
    this.state.isModelLoaded = false;
    this.state.activeModelId = null;
    this.state.modelPath = null;
  }
}

export const llmEngine = new BuliganLLMEngine();
