import * as FileSystem from 'expo-file-system/legacy';
import { ModelArchitecture } from '../engine/types';
import { logger } from './logger';

export interface CuratedGGUFModel {
  id: string;
  name: string;
  filename: string;
  architecture: ModelArchitecture;
  sizeLabel: string;
  recommendedRam: string;
  description: string;
  downloadUrl: string;
}

export const CURATED_MODELS: CuratedGGUFModel[] = [
  {
    id: 'qwen2.5-1.5b-q4',
    name: 'Qwen2.5 1.5B Instruct (Fast)',
    filename: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    architecture: 'chatml',
    sizeLabel: '~986 MB',
    recommendedRam: '4 GB+ RAM',
    description: 'Fast, accurate multilingual (English & Filipino) reasoning. Best for 4GB–6GB Android phones.',
    downloadUrl:
      'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
  },
  {
    id: 'gemma-3n-e2b-q4',
    name: 'Gemma 3n E2B (Thesis Target)',
    filename: 'gemma-3n-E2B-it-Q4_K_M.gguf',
    architecture: 'gemma',
    sizeLabel: '~1.5 GB',
    recommendedRam: '6 GB–8 GB RAM',
    description: 'Google Gemma 3n E2B edge model targeted by the BuliganAI Hinigaran study.',
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-3n-E2B-it-GGUF/resolve/main/gemma-3n-E2B-it-Q4_K_M.gguf',
  },
];

const MODELS_DIR = `${FileSystem.documentDirectory ?? ''}models/`;

export async function ensureModelsDirectory(): Promise<string> {
  const dirInfo = await FileSystem.getInfoAsync(MODELS_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(MODELS_DIR, { intermediates: true });
  }
  return MODELS_DIR;
}

export function getModelLocalPath(filename: string): string {
  return `${MODELS_DIR}${filename}`;
}

export async function isModelDownloaded(filename: string): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(getModelLocalPath(filename));
    return info.exists && (info.size ?? 0) > 10_000_000; // Must be >10MB to be valid GGUF
  } catch {
    return false;
  }
}

export async function findFirstInstalledModel(): Promise<{
  model: CuratedGGUFModel;
  localPath: string;
} | null> {
  for (const model of CURATED_MODELS) {
    if (await isModelDownloaded(model.filename)) {
      return { model, localPath: getModelLocalPath(model.filename) };
    }
  }
  return null;
}

export async function downloadModelGGUF(
  model: CuratedGGUFModel,
  onProgress: (percent: number, writtenBytes: number, totalBytes: number) => void
): Promise<string> {
  await ensureModelsDirectory();
  const targetPath = getModelLocalPath(model.filename);

  logger.info(`Starting GGUF download: ${model.name} -> ${targetPath}`);

  const downloadResumable = FileSystem.createDownloadResumable(
    model.downloadUrl,
    targetPath,
    {},
    (progress) => {
      const total = progress.totalBytesExpectedToWrite || 1;
      const written = progress.totalBytesWritten;
      const percent = Math.min(100, Math.max(0, Math.round((written / total) * 100)));
      onProgress(percent, written, total);
    }
  );

  const result = await downloadResumable.downloadAsync();
  if (!result || !result.uri) {
    throw new Error('Download failed or was cancelled.');
  }

  logger.info(`Download complete: ${result.uri}`);
  return result.uri;
}

export async function deleteModelGGUF(filename: string): Promise<void> {
  const path = getModelLocalPath(filename);
  const info = await FileSystem.getInfoAsync(path);
  if (info.exists) {
    await FileSystem.deleteAsync(path, { idempotent: true });
  }
}
