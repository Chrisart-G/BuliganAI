export interface ModelValidationResult {
  isValid: boolean;
  fileSizeBytes: number;
  expectedHashMatch?: boolean;
  error?: string;
}

export function validateModelFilename(filename: string): boolean {
  return filename.toLowerCase().endsWith('.gguf');
}

export function estimateModelRamRequirementsMb(fileSizeBytes: number): number {
  // GGUF models typically require model size + 300MB-500MB context buffer
  const modelMb = fileSizeBytes / (1024 * 1024);
  return Math.ceil(modelMb + 450);
}
