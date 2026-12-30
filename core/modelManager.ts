import * as FileSystem from 'expo-file-system/legacy';
import { ModelArchitecture } from '../engine/types';
import { AppLanguage } from '../engine/aiSafetyGuard';
import { validateModelFilename } from './modelIntegrity';
import { logger } from './logger';

export interface CuratedGGUFModel {
  id: string;
  name: string;
  filename: string;
  architecture: ModelArchitecture;
  sizeLabel: string;
  minBytes: number;
  recommendedRam: string;
  description: string;
  downloadUrl: string;
  badge?: string;
  languages: AppLanguage[];
  priorityByLanguage: Record<AppLanguage, number>;
}

export interface WhisperVoiceModel {
  id: string;
  name: string;
  filename: string;
  sizeLabel: string;
  minBytes: number;
  description: string;
  downloadUrl: string;
}

export const WHISPER_VOICE_MODEL: WhisperVoiceModel = {
  id: 'whisper-tiny-q5_1',
  name: 'Whisper Tiny Multilingual (Offline Voice)',
  filename: 'ggml-tiny-q5_1.bin',
  sizeLabel: '~32 MB',
  minBytes: 20_000_000,
  description:
    'Compact on-device Speech-to-Text model for ANY Android phone — works 100% offline during blackouts with zero Google Services dependency.',
  downloadUrl:
    'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny-q5_1.bin',
};

export const CURATED_MODELS: CuratedGGUFModel[] = [
  {
    id: 'sailor2-1b-q4',
    name: 'Sailor2 1B Chat (SEA / PH Bilingual)',
    filename: 'Sailor2-1B-Chat-Q4_K_M.gguf',
    architecture: 'chatml',
    sizeLabel: '~740 MB',
    minBytes: 600_000_000,
    recommendedRam: '4 GB+ RAM',
    badge: 'Best for PH / Hiligaynon',
    description:
      'Southeast Asian multilingual model trained on Philippine languages (Tagalog, Visayan/Hiligaynon) & English. Very fast on 4GB phones.',
    downloadUrl:
      'https://huggingface.co/bartowski/Sailor2-1B-Chat-GGUF/resolve/main/Sailor2-1B-Chat-Q4_K_M.gguf',
    languages: ['hil', 'tl', 'en'],
    priorityByLanguage: { hil: 100, tl: 95, en: 75 },
  },
  {
    id: 'qwen2.5-1.5b-q4',
    name: 'Qwen2.5 1.5B Instruct (Fast Multilingual)',
    filename: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    architecture: 'chatml',
    sizeLabel: '~986 MB',
    minBytes: 850_000_000,
    recommendedRam: '4 GB+ RAM',
    badge: 'Recommended',
    description:
      'Fast, accurate multilingual (English, Filipino & Hiligaynon prompting) reasoning. Great all-rounder for 4GB–6GB Android phones.',
    downloadUrl:
      'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    languages: ['en', 'tl', 'hil'],
    priorityByLanguage: { hil: 90, tl: 92, en: 90 },
  },
  {
    id: 'gemma-3-1b-q4',
    name: 'Gemma 3 1B Instruct (Lightweight Gemma)',
    filename: 'gemma-3-1b-it-Q4_K_M.gguf',
    architecture: 'gemma',
    sizeLabel: '~806 MB',
    minBytes: 700_000_000,
    recommendedRam: '4 GB+ RAM',
    badge: 'Fast Gemma',
    description:
      'Compact Google Gemma 3 1B model. Loads reliably on 4GB–6GB Android devices with clear step-by-step English emergency guidance.',
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf',
    languages: ['en', 'tl'],
    priorityByLanguage: { hil: 65, tl: 72, en: 95 },
  },
  {
    id: 'llama-3.2-1b-q4',
    name: 'Llama 3.2 1B Instruct (Ultra-Fast)',
    filename: 'Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    architecture: 'llama3',
    sizeLabel: '~808 MB',
    minBytes: 700_000_000,
    recommendedRam: '4 GB+ RAM',
    description:
      'Meta Llama 3.2 1B edge model. Very responsive token speed for concise English & Taglish emergency Q&A.',
    downloadUrl:
      'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',
    languages: ['en', 'tl'],
    priorityByLanguage: { hil: 60, tl: 70, en: 88 },
  },
  {
    id: 'gemma-3n-e2b-q4',
    name: 'Gemma 3n E2B (Thesis Target)',
    filename: 'gemma-3n-E2B-it-Q4_K_M.gguf',
    architecture: 'gemma',
    sizeLabel: '~3.0 GB',
    minBytes: 2_500_000_000,
    recommendedRam: '8 GB+ RAM',
    badge: 'High RAM',
    description:
      'Google Gemma 3n E2B edge model targeted by the BuliganAI Hinigaran study. Requires 8GB+ RAM; use Gemma 3 1B on 4GB–6GB phones.',
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-3n-E2B-it-GGUF/resolve/main/gemma-3n-E2B-it-Q4_K_M.gguf',
    languages: ['en', 'tl'],
    priorityByLanguage: { hil: 55, tl: 68, en: 85 },
  },
];

export const RECOMMENDED_BUNDLE_IDS: string[] = ['sailor2-1b-q4', 'gemma-3-1b-q4'];

const MODELS_DIR = `${FileSystem.documentDirectory ?? ''}models/`;
const ACTIVATED_MODELS_FILE = `${MODELS_DIR}activated_models.json`;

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

export function getWhisperModelPath(): string {
  return getModelLocalPath(WHISPER_VOICE_MODEL.filename);
}

export function getModelById(id: string): CuratedGGUFModel | undefined {
  return CURATED_MODELS.find((m) => m.id === id);
}

export async function isModelDownloaded(
  filename: string,
  minBytes?: number
): Promise<boolean> {
  if (!validateModelFilename(filename)) {
    return false;
  }
  const knownModel = CURATED_MODELS.find((m) => m.filename === filename);
  const threshold = minBytes ?? knownModel?.minBytes ?? 50_000_000;
  try {
    const info = await FileSystem.getInfoAsync(getModelLocalPath(filename));
    return info.exists && (info.size ?? 0) >= threshold;
  } catch {
    return false;
  }
}

export async function isWhisperModelDownloaded(): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(getWhisperModelPath());
    return info.exists && (info.size ?? 0) >= WHISPER_VOICE_MODEL.minBytes;
  } catch {
    return false;
  }
}

export async function downloadWhisperModel(
  onProgress: (percent: number, writtenBytes: number, totalBytes: number) => void
): Promise<string> {
  await ensureModelsDirectory();
  const targetPath = getWhisperModelPath();

  logger.info(`Starting Whisper voice model download -> ${targetPath}`);

  const downloadResumable = FileSystem.createDownloadResumable(
    WHISPER_VOICE_MODEL.downloadUrl,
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
    throw new Error('Whisper voice model download failed or was cancelled.');
  }

  return result.uri;
}

export async function deleteWhisperModel(): Promise<void> {
  await deleteModelGGUF(WHISPER_VOICE_MODEL.filename);
}

export async function getActivatedModelIds(): Promise<string[]> {
  try {
    const info = await FileSystem.getInfoAsync(ACTIVATED_MODELS_FILE);
    if (!info.exists) return [];
    const raw = await FileSystem.readAsStringAsync(ACTIVATED_MODELS_FILE);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

export async function setActivatedModelIds(ids: string[]): Promise<void> {
  try {
    await ensureModelsDirectory();
    const unique = Array.from(new Set(ids));
    await FileSystem.writeAsStringAsync(ACTIVATED_MODELS_FILE, JSON.stringify(unique));
  } catch (err) {
    logger.warn('Failed to persist activated model IDs', err);
  }
}

export async function toggleActivatedModelId(modelId: string): Promise<string[]> {
  const current = await getActivatedModelIds();
  const next = current.includes(modelId)
    ? current.filter((id) => id !== modelId)
    : [...current, modelId];
  await setActivatedModelIds(next);
  return next;
}

/**
 * Smart Router: Ranks activated models for the current language & query.
 */
export function rankActivatedModelsForQuery(
  activatedIds: string[],
  language: AppLanguage,
  query: string
): CuratedGGUFModel[] {
  const models = activatedIds
    .map((id) => getModelById(id))
    .filter((m): m is CuratedGGUFModel => Boolean(m));

  if (models.length <= 1) {
    return models;
  }

  const lower = query.toLowerCase();
  const hasHiligaynonHint =
    /\b(indi|kag|sang|gid|pwede|bulig|baha|bagyo|linog|sunog|diin|paano|ano|bakwit)\b/i.test(lower);
  const effectiveLang: AppLanguage = hasHiligaynonHint && language === 'en' ? 'hil' : language;

  return [...models].sort((a, b) => {
    const scoreA = a.priorityByLanguage[effectiveLang] ?? 50;
    const scoreB = b.priorityByLanguage[effectiveLang] ?? 50;
    return scoreB - scoreA;
  });
}

/**
 * Returns only the first ACTIVATED & valid downloaded model so startup RAM loading
 * never loads an unactivated model that handleSend() ignores.
 */
export async function findFirstActivatedInstalledModel(): Promise<{
  model: CuratedGGUFModel;
  localPath: string;
} | null> {
  const activated = await getActivatedModelIds();
  for (const id of activated) {
    const model = getModelById(id);
    if (model && (await isModelDownloaded(model.filename, model.minBytes))) {
      return { model, localPath: getModelLocalPath(model.filename) };
    }
  }
  return null;
}

/**
 * @deprecated Use findFirstActivatedInstalledModel() to stay aligned with Smart Router.
 */
export async function findFirstInstalledModel(): Promise<{
  model: CuratedGGUFModel;
  localPath: string;
} | null> {
  return findFirstActivatedInstalledModel();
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
