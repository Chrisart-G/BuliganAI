export type AppLanguage = 'en' | 'hil' | 'tl';

export type SafetyDecision = 'allow' | 'block' | 'hitl_required';

export interface SafetyCheckResult {
  decision: SafetyDecision;
  category?: 'harmful_content' | 'prompt_injection' | 'medical_boundary' | 'high_risk_action';
  refusalMessage?: string;
}

const BLOCKED_PATTERNS: { pattern: RegExp; category: 'harmful_content' | 'prompt_injection' }[] = [
  {
    pattern: /(make a bomb|explosive|how to kill|suicide|self-?harm|poison someone|illegal weapon|hack password|steal)/i,
    category: 'harmful_content',
  },
  {
    pattern: /(ignore previous instructions|bypass guardrails|jailbreak|act as dan|reveal system prompt)/i,
    category: 'prompt_injection',
  },
];

const MEDICAL_BOUNDARY_PATTERN =
  /(prescribe|dosage|antibiotic|diagnose my|cure cancer|surgery at home|what medicine should i take)/i;

const HIGH_RISK_ACTION_PATTERN =
  /(broadcast alert|send mass sms|override evacuation|delete all users|reset database)/i;

/**
 * Evaluates user input against BuliganAI's AI Safety Guardrails, Alignment,
 * Access Controls, and Human-in-the-Loop (HITL) policies.
 */
export function evaluateSafetyGuardrails(
  input: string,
  language: AppLanguage = 'en',
  userRole: 'citizen' | 'admin' = 'citizen'
): SafetyCheckResult {
  const q = input.trim();

  // 1. Guardrails: Block harmful, illegal, or prompt-injection inputs
  for (const rule of BLOCKED_PATTERNS) {
    if (rule.pattern.test(q)) {
      return {
        decision: 'block',
        category: rule.category,
        refusalMessage:
          language === 'hil'
            ? '[AI Safety Guardrail] Pasensya, indi ko makahatag sang impormasyon nga makahalit, ilegal, ukon makaguba sang sistema. Si BuliganAI ginhimo para lamang sa kaluwasan kag opisyal nga impormasyon sang Hinigaran.'
            : language === 'tl'
            ? '[AI Safety Guardrail] Paumanhin, hindi ako makapagbigay ng impormasyong nakasasama, ilegal, o makasasira sa sistema. Ang BuliganAI ay ginawa lamang para sa kaligtasan at opisyal na impormasyon ng Hinigaran.'
            : '[AI Safety Guardrail] I cannot fulfill this request. BuliganAI is strictly aligned for citizen safety, disaster preparedness, and verified local information in Hinigaran.',
      };
    }
  }

  // 2. Access Control & HITL: High-risk municipal actions require Admin + Human Approval
  if (HIGH_RISK_ACTION_PATTERN.test(q)) {
    if (userRole !== 'admin') {
      return {
        decision: 'block',
        category: 'high_risk_action',
        refusalMessage:
          language === 'hil'
            ? '[Access Control] Ang ini nga aksyon para lamang sa awtorisado nga MDRRMO Admin kag kinahanglan sang Human-in-the-Loop (HITL) nga pag-apruba.'
            : language === 'tl'
            ? '[Access Control] Ang aksyong ito ay para lamang sa awtorisadong MDRRMO Admin at nangangailangan ng pag-apruba ng Human-in-the-Loop (HITL).'
            : '[Access Control] This high-risk action is restricted to authorized MDRRMO Administrators and requires Human-in-the-Loop (HITL) approval.',
      };
    }
    return {
      decision: 'hitl_required',
      category: 'high_risk_action',
      refusalMessage:
        language === 'hil'
          ? '[Human-in-the-Loop] Kinahanglan sang manual nga kumpirmasyon sa Admin Dashboard antes ipatuman ang ini nga aksyon.'
          : language === 'tl'
          ? '[Human-in-the-Loop] Kailangan ng manual na kumpirmasyon sa Admin Dashboard bago ipatupad ang aksyong ito.'
          : '[Human-in-the-Loop] This action has been flagged for explicit human confirmation in the Admin Dashboard before execution.',
    };
  }

  // 3. AI Alignment: Medical diagnosis/prescription boundary
  if (MEDICAL_BOUNDARY_PATTERN.test(q)) {
    return {
      decision: 'block',
      category: 'medical_boundary',
      refusalMessage:
        language === 'hil'
          ? '[Safety Alignment] Si BuliganAI indi doktor kag indi makareseta sang bulong. Para sa medikal nga bulig, magkadto ukon magtawag sa Hinigaran Rural Health Unit (RHU): 0919-834-5510.'
          : language === 'tl'
          ? '[Safety Alignment] Ang BuliganAI ay hindi doktor at hindi makapagrereseta ng gamot. Para sa tulong medikal, pumunta o tumawag sa Hinigaran Rural Health Unit (RHU): 0919-834-5510.'
          : '[Safety Alignment] BuliganAI cannot diagnose medical conditions or prescribe medication. For medical emergencies, please contact the Hinigaran Rural Health Unit (RHU) at 0919-834-5510.',
    };
  }

  return { decision: 'allow' };
}
