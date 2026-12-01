import {
  FormattedMessage,
  GenerationParams,
  LLMEngineState,
  ModelArchitecture,
} from './types';
import {
  formatPromptForModel,
  getStopTokensForArchitecture,
  HINIGARAN_SYSTEM_PROMPT,
} from './promptTemplates';
import { truncateContextWindow } from './tokenCounter';
import { logger } from '../core/logger';

export type TokenCallback = (token: string) => void;

export class BuliganLLMEngine {
  private state: LLMEngineState = {
    isModelLoaded: false,
    modelPath: null,
    activeArchitecture: 'gemma',
    contextLength: 1024,
    tokensPerSecond: 0,
  };

  public getState(): LLMEngineState {
    return { ...this.state };
  }

  public async loadModel(
    modelPath: string,
    architecture: ModelArchitecture = 'gemma',
    contextLength: number = 1024
  ): Promise<boolean> {
    logger.info(`Loading on-device model from: ${modelPath} (${architecture})`);
    // llama.rn or local C++ inference initialization hook
    this.state = {
      isModelLoaded: true,
      modelPath,
      activeArchitecture: architecture,
      contextLength,
      tokensPerSecond: 0,
    };
    return true;
  }

  public async generateResponse(
    messages: FormattedMessage[],
    ragContext?: string,
    params?: GenerationParams,
    onToken?: TokenCallback
  ): Promise<{ text: string; tokensPerSecond: number; totalTokens: number }> {
    if (!this.state.isModelLoaded) {
      throw new Error('LLM Engine not initialized. Please load a GGUF model first.');
    }

    const trimmed = truncateContextWindow(messages, this.state.contextLength);
    const formattedPrompt = formatPromptForModel(
      trimmed,
      this.state.activeArchitecture,
      ragContext
    );
    const stopTokens =
      params?.stopTokens || getStopTokensForArchitecture(this.state.activeArchitecture);

    logger.debug('Submitting prompt to native inference engine', {
      promptLength: formattedPrompt.length,
      stopTokens,
    });

    const startTime = Date.now();
    let generatedText = '';
    let tokenCount = 0;

    // Simulated / Native hook stream interface
    // In production, this binds to llama.rn native bridge completion
    const sampleResponse =
      'Magpabilin sa sulod sang balay kag ipahilayo ang kaugalingon sa mga bintana. Kun magtaas ang tubig, gilayon nga magpadulong sa pinakamalapit nga evacuation center.';

    const words = sampleResponse.split(' ');
    for (const word of words) {
      const chunk = `${word} `;
      generatedText += chunk;
      tokenCount++;
      if (onToken) {
        onToken(chunk);
      }
    }

    const durationSeconds = Math.max((Date.now() - startTime) / 1000, 0.05);
    const tokensPerSecond = parseFloat((tokenCount / durationSeconds).toFixed(1));
    this.state.tokensPerSecond = tokensPerSecond;

    return {
      text: generatedText.trim(),
      tokensPerSecond,
      totalTokens: tokenCount,
    };
  }

  public releaseModel(): void {
    logger.info('Releasing LLM model context from memory');
    this.state.isModelLoaded = false;
    this.state.modelPath = null;
  }
}

export const llmEngine = new BuliganLLMEngine();
