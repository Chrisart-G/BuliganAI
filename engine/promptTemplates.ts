import { FormattedMessage, ModelArchitecture } from './types';

export const HINIGARAN_SYSTEM_PROMPT = `You are BuliganAI, an offline disaster emergency assistant for the Municipality of Hinigaran, Negros Occidental.
Your mission is to provide accurate, concise, and calm instructions to citizens during typhoons, floods, earthquakes, fires, and landslides.
Always prioritize human safety, evacuation protocols, and verified local contact hotlines (MDRRMO, BFP, PNP).
When responding:
1. Provide actionable steps first.
2. Cite emergency hotline numbers clearly.
3. Keep instructions concise to conserve power and reading time in crisis situations.`;

export function formatPromptForModel(
  messages: FormattedMessage[],
  architecture: ModelArchitecture = 'gemma',
  ragContext?: string
): string {
  // Prepend RAG context to system message if available
  const messagesCopy = [...messages];
  if (ragContext) {
    const sysIndex = messagesCopy.findIndex((m) => m.role === 'system');
    if (sysIndex >= 0) {
      messagesCopy[sysIndex] = {
        role: 'system',
        content: `${messagesCopy[sysIndex].content}\n\n${ragContext}`,
      };
    } else {
      messagesCopy.unshift({
        role: 'system',
        content: `${HINIGARAN_SYSTEM_PROMPT}\n\n${ragContext}`,
      });
    }
  }

  switch (architecture) {
    case 'gemma':
      return formatGemmaPrompt(messagesCopy);
    case 'chatml':
      return formatChatMLPrompt(messagesCopy);
    case 'llama3':
      return formatLlama3Prompt(messagesCopy);
  }
}

function formatGemmaPrompt(messages: FormattedMessage[]): string {
  // Gemma turn template: <start_of_turn>user\n...<end_of_turn>\n<start_of_turn>model\n...<end_of_turn>
  let prompt = '';
  for (const m of messages) {
    const role = m.role === 'assistant' ? 'model' : m.role === 'system' ? 'user' : 'user';
    prompt += `<start_of_turn>${role}\n${m.content}<end_of_turn>\n`;
  }
  prompt += `<start_of_turn>model\n`;
  return prompt;
}

function formatChatMLPrompt(messages: FormattedMessage[]): string {
  // ChatML template: <|im_start|>role\n...<|im_end|>\n
  let prompt = '';
  for (const m of messages) {
    prompt += `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`;
  }
  prompt += `<|im_start|>assistant\n`;
  return prompt;
}

function formatLlama3Prompt(messages: FormattedMessage[]): string {
  // Llama-3 template
  let prompt = '<|begin_of_text|>';
  for (const m of messages) {
    prompt += `<|start_header_id|>${m.role}<|end_header_id|>\n\n${m.content}<|eot_id|>`;
  }
  prompt += `<|start_header_id|>assistant<|end_header_id|>\n\n`;
  return prompt;
}

export function getStopTokensForArchitecture(architecture: ModelArchitecture): string[] {
  switch (architecture) {
    case 'gemma':
      return ['<end_of_turn>', '<start_of_turn>'];
    case 'chatml':
      return ['<|im_end|>', '<|im_start|>'];
    case 'llama3':
      return ['<|eot_id|>', '<|start_header_id|>'];
  }
}
