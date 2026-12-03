export type ModelArchitecture = 'gemma' | 'chatml' | 'llama3';

export interface GenerationParams {
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  stopTokens?: string[];
}

export interface FormattedMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMEngineState {
  isModelLoaded: boolean;
  activeModelId: string | null;
  modelPath: string | null;
  activeArchitecture: ModelArchitecture;
  contextLength: number;
  tokensPerSecond: number;
}
