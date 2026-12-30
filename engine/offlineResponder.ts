import {
  HINIGARAN_EMERGENCY_CONTACTS,
  HINIGARAN_EVACUATION_CENTERS,
  HINIGARAN_HAZARD_PROTOCOLS,
  DisasterProtocol,
} from '../memory/hinigaranEmergencyData';
import { BULIGAN_IDENTITY, HINIGARAN_LANDMARKS } from '../memory/hinigaranGeneralData';
import { matchSituationalGuide } from '../memory/situationalSurvivalData';
import { searchEmergencyKnowledge } from '../memory/ftsRetriever';
import { HazardType } from '../ui/HazardSelector';
import { AppLanguage, evaluateSafetyGuardrails } from './aiSafetyGuard';

export interface OfflineResponseResult {
  answer: string;
  matchedSource: string;
  responseTimeMs: number;
  safetyFlagged?: boolean;
}

function detectHazardFromQuery(
  query: string,
  selectedHazard: HazardType
): keyof typeof HINIGARAN_HAZARD_PROTOCOLS | null {
  const q = query.toLowerCase();
  if (/(bagyo|typhoon|storm|hangin|signal|ulan)/i.test(q)) return 'typhoon';
  if (/(baha|flood|tubig|submerged|flash flood|taas ang tubig)/i.test(q)) return 'flood';
  if (/(linog|lindol|earthquake|quake|uyog|shaking|aftershock)/i.test(q)) return 'earthquake';
  if (/(sunog|fire|aso|smoke|lpg|nasunog)/i.test(q)) return 'fire';
  if (/(landslide|slide|guho|bukid|slope|mudslide)/i.test(q)) return 'landslide';

  if (selectedHazard !== 'all' && selectedHazard in HINIGARAN_HAZARD_PROTOCOLS) {
    return selectedHazard;
  }
  return null;
}

function detectPhaseFromQuery(query: string): 'before' | 'during' | 'after' | 'all' {
  const q = query.toLowerCase();
  if (/(before|prepare|preparation|handa|go-?bag|kit|antes|bago)/i.test(q)) return 'before';
  if (/(after|pagkatapos|tapos|cleanup|return)/i.test(q)) return 'after';
  if (/(during|now|subong|ngayon|habang|happening|what to do|ano himuon|ano ang himuon|ano ang gagawin)/i.test(q))
    return 'during';
  return 'all';
}

function formatProtocolResponse(
  proto: DisasterProtocol,
  phase: 'before' | 'during' | 'after' | 'all',
  language: AppLanguage
): string {
  const lines: string[] = [`📌 ${proto.title}`];

  if (phase === 'before' || phase === 'all') {
    lines.push(
      language === 'hil'
        ? '\n🛡️ ANTES / PAGPANGHANDA:'
        : language === 'tl'
        ? '\n🛡️ BAGO / PAGHAHANDA:'
        : '\n🛡️ BEFORE / PREPARATION:'
    );
    proto.before.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }
  if (phase === 'during' || phase === 'all') {
    lines.push(
      language === 'hil'
        ? '\n⚠️ SUBONG NGA EMERHENSYA:'
        : language === 'tl'
        ? '\n⚠️ HABANG MAY EMERHENSIYA:'
        : '\n⚠️ DURING THE EMERGENCY:'
    );
    proto.during.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }
  if (phase === 'after' || phase === 'all') {
    lines.push(
      language === 'hil'
        ? '\n✅ PAGKATAPOS:'
        : language === 'tl'
        ? '\n✅ PAGKATAPOS NG SAKUNA:'
        : '\n✅ AFTER THE EVENT:'
    );
    proto.after.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }

  lines.push(
    language === 'hil'
      ? `\n📞 Mga Emergency Hotline:\n• ${proto.criticalHotlines.join('\n• ')}`
      : language === 'tl'
      ? `\n📞 Mga Emergency Hotline:\n• ${proto.criticalHotlines.join('\n• ')}`
      : `\n📞 Emergency Hotlines:\n• ${proto.criticalHotlines.join('\n• ')}`
  );
  return lines.join('\n');
}

export async function generateOfflineScenarioResponse(
  query: string,
  selectedHazard: HazardType,
  language: AppLanguage = 'en',
  userRole: 'citizen' | 'admin' = 'citizen'
): Promise<OfflineResponseResult> {
  const startTime = Date.now();
  const q = query.toLowerCase().trim();

  // 0. AI Safety, Guardrails, Alignment, Access Controls & HITL Check
  const safety = evaluateSafetyGuardrails(query, language, userRole);
  if (safety.decision !== 'allow') {
    return {
      answer: safety.refusalMessage || 'Request blocked by AI Safety Guardrails.',
      matchedSource: `AI Safety (${safety.category || 'guardrail'})`,
      responseTimeMs: Date.now() - startTime,
      safetyFlagged: true,
    };
  }

  // 1. Identity & General Meta Questions
  if (
    /(who are you|what is this ai|what is buligan|sin-?o ka|sino ka|ano ini|ano ito|about buligan|how do you work|offline work|are you offline)/i.test(
      q
    )
  ) {
    return {
      answer: BULIGAN_IDENTITY[language],
      matchedSource: 'BuliganAI Identity',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 2. Greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|maayong|magandang|kumusta|musta)\b/i.test(q)) {
    return {
      answer:
        language === 'hil'
          ? 'Maayong adlaw! Ako si BuliganAI. Paano ako makabulig sa imo subong? Pwede ka kapamangkot parte sa emerhensya (bagyo, baha, linog, sunog), evacuation centers, hotlines, ukon mga lugar sa Hinigaran.'
          : language === 'tl'
          ? 'Magandang araw! Ako si BuliganAI, ang iyong offline assistant sa Hinigaran. Paano ako makatutulong ngayon? Maaari kang magtanong tungkol sa bagyo, baha, lindol, sunog, evacuation centers, hotlines, o mga lugar sa Hinigaran.'
          : 'Hello! I am BuliganAI, your offline Hinigaran assistant. How can I help you today? You can ask about disaster protocols, evacuation centers, emergency hotlines, or places in Hinigaran.',
      matchedSource: 'Greeting',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 3. Most Visited Places / Tourism / Landmarks in Hinigaran
  if (
    /(visited|tourist|place|landmark|plaza|church|beach|fiesta|hinugyaw|delicac|market|spot|attraction|sikat|kadtoan|pasyalan)/i.test(
      q
    )
  ) {
    const formatted = HINIGARAN_LANDMARKS.map(
      (lm, i) =>
        `${i + 1}. **${lm.name}** (${lm.location})\n   ${
          language === 'hil' ? lm.descriptionHil : lm.descriptionEn
        }`
    ).join('\n\n');

    return {
      answer:
        language === 'hil'
          ? `🌴 Mga Sikat kag Pirme Ginakadtuan nga Lugar sa Hinigaran:\n\n${formatted}`
          : language === 'tl'
          ? `🌴 Mga Sikat at Madalas Bisitahing Lugar sa Hinigaran, Negros Occidental:\n\n${formatted}`
          : `🌴 Most Visited Places & Landmarks in Hinigaran, Negros Occidental:\n\n${formatted}`,
      matchedSource: 'Hinigaran Local Landmarks',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 3.4. Situational Survival & Crisis Scenarios
  const situational = matchSituationalGuide(q);
  if (situational) {
    return {
      answer: language === 'hil' ? situational.stepsHil : situational.stepsEn,
      matchedSource: `Situational Survival (${situational.id})`,
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 3.5. First Aid & Personal Injury Triage
  if (/(burn|burned|paso|napaso|scald)/i.test(q)) {
    return {
      answer:
        language === 'hil'
          ? '**First Aid para sa Paso / Burn Injury:**\n\n' +
            '1. **Pabugnawa gilayon**: Ilubog ukon ipailig ang napaso nga parte sa **bugnaw nga tubig (cool running water)** sulod sa **10–20 ka minuto**.\n' +
            '2. **INDI magbutang** sang yelo (ice), toothpaste, mantika, ukon toyo — makapalala ini sang pilas.\n' +
            '3. **Huksa sing mahinay** ang singsing, relo, ukon hugot nga bayo malapit sa paso antes maghubag (indi paggub-a ang paltos/blisters).\n' +
            '4. **Tabuni sing matinlo** kag basa-basa nga gasa ukon matinlo nga tela.\n' +
            '5. **Magkadto gilayon sa ospital / Hinigaran RHU** kung daku ang paso, ara sa nawong/kamot/tiil, ukon may problema sa pagginhawa.\n\n' +
            'Hinigaran Rural Health Unit (RHU): Barangay I (Pob.) — 0919-834-5510\n' +
            'MDRRMO Emergency Rescue: 0920-918-2838'
          : language === 'tl'
          ? '**First Aid para sa Paso / Burn Injury:**\n\n' +
            '1. **Palamigin agad**: Padaluyan ng **malamig (hindi yelong) tubig** ang napasong bahagi sa loob ng **10–20 minuto**.\n' +
            '2. **HUWAG maglagay** ng yelo, toothpaste, mantika, o toyo — nakakapagpalala ito ng impeksiyon.\n' +
            '3. **Dahan-dahang alisin** ang singsing, relo, o masikip na damit bago mamaga. Huwag putukin ang paltos.\n' +
            '4. **Takpan nang maluwag** gamit ang malinis at bahagyang basang tela o gasa.\n' +
            '5. **Magpatingin agad sa Hinigaran RHU o ospital** kung malaki o malalim ang paso o nakalanghap ng usok.\n\n' +
            'Hinigaran Rural Health Unit (RHU): Barangay I (Pob.) — 0919-834-5510\n' +
            'MDRRMO Emergency Rescue: 0920-918-2838'
          : '**First Aid for Burns (Fire / Heat Injury):**\n\n' +
            '1. **Cool the burn immediately**: Run **cool (not ice-cold) clean water** over the burned area for **10 to 20 minutes**.\n' +
            '2. **Do NOT apply** ice, toothpaste, butter, oil, or raw egg — these trap heat and cause infection.\n' +
            '3. **Remove tight items** (rings, watches, tight clothing) near the burn gently before swelling starts. Do NOT pop blisters.\n' +
            '4. **Cover loosely** with a clean, sterile gauze or clean damp cloth.\n' +
            '5. **Go to the nearest clinic/hospital immediately** if the burn is large, deep/white/charred, on the face/hands/feet, or if there is smoke inhalation.\n\n' +
            'Hinigaran Rural Health Unit (RHU): Barangay I (Pob.) — 0919-834-5510\n' +
            'MDRRMO Rescue / Ambulance: 0920-918-2838',
      matchedSource: 'First Aid — Burns',
      responseTimeMs: Date.now() - startTime,
    };
  }

  if (/(hurt|injured|wound|bleed|bleeding|cut|pilas|sugat|dugo|nasamaran|fracture|broken bone|sprain|faint|dizzy)/i.test(q)) {
    return {
      answer:
        language === 'hil'
          ? '**First Aid para sa Pilas / Samad / Injury:**\n\n' +
            '1. **Punggi ang pagdugo**: Pislita sing hugot ang pilas gamit ang matinlo nga tela ukon gasa sulod sa 5–10 ka minuto.\n' +
            '2. **Tinloi sing mahinay**: Hugasi ang palibot sang pilas gamit ang matinlo nga tubig kag sabon.\n' +
            '3. **Kung may bali (fracture)**: Indi pag-uyuga ukon piliton nga tadlungon ang tul-an; suportahi ini gamit ang matig-a nga karton ukon kahoy (splint).\n' +
            '4. **Magkadto sa pinakamalapit nga ospital / Hinigaran RHU** kung madalom ang pilas, indi mag-untat ang dugo, ukon may paglipong.\n\n' +
            'Hinigaran Rural Health Unit (RHU): Barangay I (Pob.) — 0919-834-5510\n' +
            'MDRRMO Rescue: 0920-918-2838'
          : language === 'tl'
          ? '**First Aid para sa Sugat, Pagdurugo at Pinsala:**\n\n' +
            '1. **Patigilin ang pagdurugo**: Diinan nang mariin ang sugat gamit ang malinis na tela o gasa sa loob ng 5–10 minuto.\n' +
            '2. **Linisin nang marahan**: Banlawan ng malinis na tubig ang palibot ng sugat.\n' +
            '3. **Kung may bali (fracture)**: Huwag igalaw o pilitin na ituwid ang buto; suportahan ito gamit ang matigas na karton o kahoy.\n' +
            '4. **Pumunta agad sa Hinigaran RHU o ospital** kung malalim ang sugat, hindi tumitigil ang dugo, o nahihilo ang biktima.\n\n' +
            'Hinigaran Rural Health Unit (RHU): Barangay I (Pob.) — 0919-834-5510\n' +
            'MDRRMO Emergency Rescue: 0920-918-2838'
          : '**First Aid for Injuries, Cuts & Bleeding:**\n\n' +
            '1. **Stop the bleeding**: Apply firm, direct pressure to the wound with a clean cloth or sterile gauze for 5–10 minutes.\n' +
            '2. **Clean gently**: Rinse around the wound with clean running water to remove dirt/debris.\n' +
            '3. **Suspected fracture/sprain**: Keep the injured limb still and supported—do NOT force it back into place.\n' +
            '4. **Seek immediate medical care** at the nearest hospital/clinic if bleeding does not stop, the wound is deep, or the person feels faint/dizzy.\n\n' +
            'Hinigaran Rural Health Unit (RHU): Barangay I (Pob.) — 0919-834-5510\n' +
            'MDRRMO Emergency Rescue: 0920-918-2838',
      matchedSource: 'First Aid — General Injury',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 4. Emergency Contact / Hotline queries
  if (
    /(hotline|number|contact|call|tawag|phone|mdrrmo|bfp|pnp|police|fire station|ambulance|rhu|clinic|rescue)/i.test(
      q
    )
  ) {
    const specific = HINIGARAN_EMERGENCY_CONTACTS.filter((c) => {
      const text = `${c.name} ${c.agency} ${c.role}`.toLowerCase();
      if (/(mdrrmo|rescue|disaster)/i.test(q) && text.includes('disaster')) return true;
      if (/(bfp|fire|sunog)/i.test(q) && text.includes('fire')) return true;
      if (/(pnp|police|pulis)/i.test(q) && text.includes('police')) return true;
      if (/(rhu|health|clinic|medical|ambulance|doctor|hospital)/i.test(q) && text.includes('health'))
        return true;
      return false;
    });

    const list = specific.length > 0 ? specific : HINIGARAN_EMERGENCY_CONTACTS;
    const formatted = list
      .map(
        (c) =>
          `• ${c.name}\n  Tel: ${c.phone}${c.altPhone ? ` / ${c.altPhone}` : ''}\n  Location: ${c.location}\n  Role: ${c.role}`
      )
      .join('\n\n');

    return {
      answer:
        language === 'hil'
          ? `Opisyal nga Emergency Hotlines sang Hinigaran (24/7):\n\n${formatted}\n\nTip: Pwede mo pinduton ang Speed Dial sa idalom para makatawag direkta bisan wala internet.`
          : language === 'tl'
          ? `Opisyal na Emergency Hotlines ng Hinigaran (24/7):\n\n${formatted}\n\nTip: Pindutin ang Speed Dial sa ibaba para direktang tumawag kahit walang internet.`
          : `Hinigaran Verified Emergency Hotlines (24/7):\n\n${formatted}\n\nTip: Tap the Speed Dial buttons below to call directly even without mobile data.`,
      matchedSource: 'Hinigaran Emergency Contacts',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 5. Evacuation Center / Barangay queries (all 24 official barangays)
  if (
    /(evac|evacuation|shelter|center|gym|school|diin|saan|where|barangay|poblacion|anahaw|aranda|baga-?as|bato|calapi|camalobalo|camba-?og|cambugsa|candumarao|gargato|himaya|miranda|nanunga|narauis|palayog|paticui|pilar|quiwi|tagda|tuguis)/i.test(
      q
    )
  ) {
    const matchedCenters = HINIGARAN_EVACUATION_CENTERS.filter((ec) => {
      const brgyLower = ec.barangay.toLowerCase();
      const shortName = brgyLower.replace(/\s*\(pob\.\)/, '');
      return (
        q.includes(brgyLower) ||
        q.includes(shortName) ||
        q.includes(ec.facilityName.toLowerCase())
      );
    });

    const list = matchedCenters.length > 0 ? matchedCenters : HINIGARAN_EVACUATION_CENTERS;
    const formatted = list
      .map(
        (ec) =>
          `• Brgy. ${ec.barangay}: ${ec.facilityName}\n  Location: ${ec.locationDetails}\n  Capacity: ${ec.capacityPersons} | Generator: ${ec.hasStandbyGenerator ? 'Yes' : 'No'}\n  Focal: ${ec.contactPerson}`
      )
      .join('\n\n');

    return {
      answer:
        language === 'hil'
          ? `Mga Evacuation Center sa Hinigaran (24 Official Barangays):\n\n${formatted}\n\nPara sa rescue, tawgi ang MDRRMO Hinigaran: 0920-918-2838.`
          : language === 'tl'
          ? `Mga Opisyal na Evacuation Center sa Hinigaran (24 Barangays):\n\n${formatted}\n\nPara sa rescue, tumawag sa MDRRMO Hinigaran: 0920-918-2838.`
          : `Hinigaran Designated Evacuation Centers (24 Official Barangays):\n\n${formatted}\n\nFor rescue dispatch, call MDRRMO Hinigaran: 0920-918-2838.`,
      matchedSource: 'Hinigaran Evacuation Centers',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 6. Hazard-specific scenario queries
  const detectedHazard = detectHazardFromQuery(q, selectedHazard);
  if (detectedHazard && HINIGARAN_HAZARD_PROTOCOLS[detectedHazard]) {
    const phase = detectPhaseFromQuery(q);
    const proto = HINIGARAN_HAZARD_PROTOCOLS[detectedHazard];
    return {
      answer: formatProtocolResponse(proto, phase, language),
      matchedSource: `Hazard Protocol (${detectedHazard})`,
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 7. Fallback: SQLite FTS5 BM25 offline search
  try {
    const ftsResults = await searchEmergencyKnowledge(q, 2);
    if (ftsResults.length > 0) {
      const formatted = ftsResults
        .map((r) => `${r.title} (${r.barangay})\n${r.content}`)
        .join('\n\n');
      return {
        answer:
          language === 'hil'
            ? `Ini ang pinakamalapit nga offline record para sa Hinigaran:\n\n${formatted}`
            : language === 'tl'
            ? `Narito ang pinakamalapit na offline record para sa Hinigaran:\n\n${formatted}`
            : `Here is the closest verified offline record for Hinigaran:\n\n${formatted}`,
        matchedSource: 'SQLite FTS5 Knowledge Base',
        responseTimeMs: Date.now() - startTime,
      };
    }
  } catch {
    // Ignore SQLite errors on unsupported environments
  }

  // 8. Guided fallback
  return {
    answer:
      language === 'hil'
        ? 'Maayong adlaw! Pwede ka magpili sang hazard category sa ibabaw ukon magpamangkot parte sa:\n\n' +
          '• "Sin-o ka / Ano ang BuliganAI?"\n' +
          '• "Ano ang sikat nga lugar sa Hinigaran?"\n' +
          '• "Ano ang himuon kung may bagyo / baha / linog / sunog / landslide?"\n' +
          '• "Diin ang evacuation center sa Tagda / Gargato / Barangay I?"\n' +
          '• "Ano ang hotline sang MDRRMO / BFP / PNP / RHU?"'
        : language === 'tl'
        ? 'Magandang araw! Maaari kang pumili ng hazard category sa itaas o magtanong tungkol sa:\n\n' +
          '• "Sino ka / Ano ang BuliganAI?"\n' +
          '• "Ano ang mga sikat na lugar sa Hinigaran?"\n' +
          '• "Ano ang gagawin kapag may bagyo / baha / lindol / sunog / landslide?"\n' +
          '• "Saan ang evacuation center sa Tagda / Gargato / Barangay I?"\n' +
          '• "Ano ang hotline ng MDRRMO / BFP / PNP / RHU?"'
        : 'I can help you offline! Try asking:\n\n' +
          '• "Who are you / What is BuliganAI?"\n' +
          '• "What is the most visited place in Hinigaran?"\n' +
          '• "What to do during a typhoon / flood / earthquake / fire / landslide?"\n' +
          '• "Where is the evacuation center in Tagda / Gargato / Barangay I?"\n' +
          '• "What are the emergency hotlines for MDRRMO / BFP / PNP?"',
    matchedSource: 'BuliganAI Guided Help',
    responseTimeMs: Date.now() - startTime,
  };
}
