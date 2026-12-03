import { FormattedMessage } from './types';

export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  // Approximation for edge models: 1 token ~= 3.5 - 4 characters for English / Filipino mix
  return Math.ceil(text.trim().length / 3.8);
}

export function truncateContextWindow(
  messages: FormattedMessage[],
  maxTokens: number = 1024,
  reservedResponseTokens: number = 256
): FormattedMessage[] {
  const allowedPromptTokens = maxTokens - reservedResponseTokens;
  if (messages.length <= 1) return messages;

  const systemMessage = messages.find((m) => m.role === 'system');
  const chatTurns = messages.filter((m) => m.role !== 'system');

  const systemTokens = systemMessage ? estimateTokenCount(systemMessage.content) : 0;
  let remainingBudget = allowedPromptTokens - systemTokens;

  // Slide backwards (keep newest messages), always preserving at least the latest turn
  const keptTurns: FormattedMessage[] = [];
  for (let i = chatTurns.length - 1; i >= 0; i--) {
    const turnTokens = estimateTokenCount(chatTurns[i].content);
    if (keptTurns.length > 0 && remainingBudget - turnTokens < 0) {
      break;
    }
    keptTurns.unshift(chatTurns[i]);
    remainingBudget -= turnTokens;
  }

  return systemMessage ? [systemMessage, ...keptTurns] : keptTurns;
}
