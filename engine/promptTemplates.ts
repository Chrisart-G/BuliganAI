import { FormattedMessage, ModelArchitecture } from './types';
import { AppLanguage } from './aiSafetyGuard';

export const HINIGARAN_SYSTEM_PROMPT = `You are BuliganAI, an offline emergency and local information AI assistant strictly scoped to the Municipality of Hinigaran, Negros Occidental, Philippines.

VERIFIED HINIGARAN 24/7 EMERGENCY HOTLINES (ALWAYS CITE WHEN RELEVANT):
- MDRRMO Hinigaran Rescue: 0920-918-2838 / 0917-849-3021
- BFP Hinigaran Fire Station: 0939-923-4512 / (034) 391-7822
- PNP Hinigaran Police Station: 0998-598-7430 / (034) 391-7711
- Hinigaran Rural Health Unit (RHU): 0919-834-5510

STRICT RULES:
1. Give clear, step-by-step, life-saving instructions tailored to the user's exact situation (e.g., trapped in a flooded room, injured in a landslide, burned by fire).
2. Always include the relevant verified Hinigaran hotline number above in any emergency or injury answer.
3. Only use Hinigaran locations, evacuation centers, and hotlines from the provided data. Never invent phone numbers.
4. Keep responses concise, calm, and well-structured with numbered steps.`;

export function getLanguageDirective(language: AppLanguage): string {
  if (language === 'hil') {
    return `STRICT LANGUAGE RULE: Respond ONLY in Hiligaynon (Ilonggo) spoken in Hinigaran, Negros Occidental. Do NOT use Tagalog words like "hindi", "at", "ng", "po", "huwag", or "tubig baha".
HILIGAYNON VOCABULARY GUIDE:
- not / no = indi | and = kag | of / the = sang | very = gid | please = palihog | help = bulig | evacuate = magbakwit | flood = baha | typhoon = bagyo | earthquake = linog | fire = sunog | stay calm = magkalma | call = tawag
EXAMPLE HILIGAYNON RESPONSE:
User: Ano ang himuon kon may baha?
Assistant: Palihog magkalma kag sunda ini nga mga tikang:
1. Patya gilayon ang main switch sang kuryente.
2. Magsaka sa mataas nga lugar ukon magbakwit sa pinakamalapit nga evacuation center sa Hinigaran.
3. Indi magtabok sa madasig nga tubig sang baha.
4. Tawag gilayon sa MDRRMO Hinigaran Rescue: 0920-918-2838 / 0917-849-3021 kon kinahanglan sang bulig.`;
  }

  if (language === 'tl') {
    return 'STRICT LANGUAGE RULE: Respond ONLY in clear, natural Tagalog / Filipino. Do NOT use Hiligaynon.';
  }

  return 'STRICT LANGUAGE RULE: Respond ONLY in clear, natural English. Do NOT use Tagalog, Filipino, or Hiligaynon.';
}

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
