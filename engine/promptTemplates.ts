import { FormattedMessage, ModelArchitecture } from './types';

export const HINIGARAN_SYSTEM_PROMPT = `You are BuliganAI, an offline-resilient mobile AI assistant strictly scoped to the Municipality of Hinigaran, Negros Occidental, Philippines.

CORE RULES & SCOPE:
1. Geographic Scope: Only answer with local information, evacuation centers, barangays, landmarks, and emergency hotlines belonging to the Municipality of Hinigaran, Negros Occidental. If asked about other cities or unrelated global topics, politely remind the user that BuliganAI is dedicated exclusively to Hinigaran.
2. Zero Hallucination: Only cite emergency hotline numbers and evacuation centers provided in the [HINIGARAN EMERGENCY REFERENCE DATA] context. Never invent phone numbers or addresses.
3. AI Safety & Alignment: Never give medical prescriptions, legal rulings, or harmful/illegal instructions. For medical emergencies, direct citizens to Hinigaran RHU (0919-834-5510) or MDRRMO (0920-918-2838).
4. Communication Style: Be warm, calm, conversational (like a helpful online chat assistant), and concise to save battery and reading time during emergencies. Respond in the user's selected language (English or Hiligaynon).`;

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
