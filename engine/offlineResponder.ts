import {
  HINIGARAN_EMERGENCY_CONTACTS,
  HINIGARAN_EVACUATION_CENTERS,
  HINIGARAN_HAZARD_PROTOCOLS,
  DisasterProtocol,
} from '../memory/hinigaranEmergencyData';
import { searchEmergencyKnowledge } from '../memory/ftsRetriever';
import { HazardType } from '../ui/HazardSelector';

export interface OfflineResponseResult {
  answer: string;
  matchedSource: string;
  responseTimeMs: number;
}

function detectHazardFromQuery(query: string, selectedHazard: HazardType): keyof typeof HINIGARAN_HAZARD_PROTOCOLS | null {
  const q = query.toLowerCase();
  if (/(bagyo|typhoon|storm|hangin|signal|ulan)/i.test(q)) return 'typhoon';
  if (/(baha|flood|tubig|submerged|flash flood|taas ang tubig)/i.test(q)) return 'flood';
  if (/(linog|earthquake|quake|uyog|shaking|aftershock)/i.test(q)) return 'earthquake';
  if (/(sunog|fire|aso|smoke|lpg|nasunog)/i.test(q)) return 'fire';
  if (/(landslide|slide|guho|bukid|slope|mudslide)/i.test(q)) return 'landslide';

  if (selectedHazard !== 'all' && selectedHazard in HINIGARAN_HAZARD_PROTOCOLS) {
    return selectedHazard;
  }
  return null;
}

function detectPhaseFromQuery(query: string): 'before' | 'during' | 'after' | 'all' {
  const q = query.toLowerCase();
  if (/(before|prepare|preparation|handa|go-?bag|kit|antes)/i.test(q)) return 'before';
  if (/(after|pagkatapos|tapos|cleanup|return)/i.test(q)) return 'after';
  if (/(during|now|subong|happening|what to do|ano himuon|ano ang himuon)/i.test(q)) return 'during';
  return 'all';
}

function formatProtocolResponse(proto: DisasterProtocol, phase: 'before' | 'during' | 'after' | 'all'): string {
  const lines: string[] = [`📌 ${proto.title}`];

  if (phase === 'before' || phase === 'all') {
    lines.push('\n🛡️ BEFORE / PAGPANGHANDA:');
    proto.before.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }
  if (phase === 'during' || phase === 'all') {
    lines.push('\n⚠️ DURING / SUBONG NGA EMERHENSYA:');
    proto.during.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }
  if (phase === 'after' || phase === 'all') {
    lines.push('\n✅ AFTER / PAGKATAPOS:');
    proto.after.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
  }

  lines.push(`\n📞 Emergency Hotlines:\n• ${proto.criticalHotlines.join('\n• ')}`);
  return lines.join('\n');
}

export async function generateOfflineScenarioResponse(
  query: string,
  selectedHazard: HazardType
): Promise<OfflineResponseResult> {
  const startTime = Date.now();
  const q = query.toLowerCase().trim();

  // 1. Emergency Contact / Hotline queries
  if (/(hotline|number|contact|call|tawag|phone|mdrrmo|bfp|pnp|police|fire station|ambulance|rhu|clinic|rescue)/i.test(q)) {
    const specific = HINIGARAN_EMERGENCY_CONTACTS.filter((c) => {
      const text = `${c.name} ${c.agency} ${c.role}`.toLowerCase();
      if (/(mdrrmo|rescue|disaster)/i.test(q) && text.includes('disaster')) return true;
      if (/(bfp|fire|sunog)/i.test(q) && text.includes('fire')) return true;
      if (/(pnp|police|pulis)/i.test(q) && text.includes('police')) return true;
      if (/(rhu|health|clinic|medical|ambulance|doctor|hospital)/i.test(q) && text.includes('health')) return true;
      return false;
    });

    const list = specific.length > 0 ? specific : HINIGARAN_EMERGENCY_CONTACTS;
    const formatted = list
      .map(
        (c) =>
          `• ${c.name}\n  📞 ${c.phone}${c.altPhone ? ` / ${c.altPhone}` : ''}\n  📍 ${c.location}\n  ℹ️ ${c.role}`
      )
      .join('\n\n');

    return {
      answer: `📞 Hinigaran Verified Emergency Hotlines (24/7):\n\n${formatted}\n\nTip: You can tap the Speed Dial buttons below to call directly even without mobile data.`,
      matchedSource: 'Hinigaran Emergency Contacts',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 2. Evacuation Center / Barangay queries
  if (/(evac|evacuation|shelter|center|gym|school|diin|where|poblacion|tagda|gargato|miranda|bais|barangay)/i.test(q)) {
    const matchedCenters = HINIGARAN_EVACUATION_CENTERS.filter(
      (ec) =>
        q.includes(ec.barangay.toLowerCase()) ||
        q.includes(ec.facilityName.toLowerCase())
    );

    const list = matchedCenters.length > 0 ? matchedCenters : HINIGARAN_EVACUATION_CENTERS;
    const formatted = list
      .map(
        (ec) =>
          `• Brgy. ${ec.barangay}: ${ec.facilityName}\n  📍 ${ec.locationDetails}\n  👥 Capacity: ${ec.capacityPersons} persons | ⚡ Standby Generator: ${ec.hasStandbyGenerator ? 'Yes' : 'No'}\n  👤 Focal: ${ec.contactPerson}`
      )
      .join('\n\n');

    return {
      answer: `🏫 Hinigaran Designated Evacuation Centers:\n\n${formatted}\n\n📞 For transport or rescue dispatch, call MDRRMO Hinigaran: 0920-918-2838.`,
      matchedSource: 'Hinigaran Evacuation Centers',
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 3. Hazard-specific scenario queries (Typhoon, Flood, Earthquake, Fire, Landslide)
  const detectedHazard = detectHazardFromQuery(q, selectedHazard);
  if (detectedHazard && HINIGARAN_HAZARD_PROTOCOLS[detectedHazard]) {
    const phase = detectPhaseFromQuery(q);
    const proto = HINIGARAN_HAZARD_PROTOCOLS[detectedHazard];
    return {
      answer: formatProtocolResponse(proto, phase),
      matchedSource: `Hazard Protocol (${detectedHazard})`,
      responseTimeMs: Date.now() - startTime,
    };
  }

  // 4. Fallback: SQLite FTS5 BM25 offline search
  try {
    const ftsResults = await searchEmergencyKnowledge(q, 2);
    if (ftsResults.length > 0) {
      const formatted = ftsResults
        .map((r) => `📌 ${r.title} (${r.barangay})\n${r.content}`)
        .join('\n\n');
      return {
        answer: `Here is the closest verified offline record for Hinigaran:\n\n${formatted}`,
        matchedSource: 'SQLite FTS5 Knowledge Base',
        responseTimeMs: Date.now() - startTime,
      };
    }
  } catch {
    // Ignore SQLite errors on web/unsupported environments and fall through to guidance
  }

  // 5. Guided fallback when query is too general
  return {
    answer:
      'Maayong adlaw! Para makahatag ako sang eksakto nga sabat, pwede ka magpili sang hazard category sa ibabaw ukon magpamangkot parte sa:\n\n' +
      '• "Ano ang himuon kung may bagyo / baha / linog / sunog / landslide?"\n' +
      '• "Diin ang evacuation center sa Tagda / Gargato / Poblacion 1?"\n' +
      '• "Ano ang hotline sang MDRRMO / BFP / PNP / RHU?"',
    matchedSource: 'BuliganAI Guided Help',
    responseTimeMs: Date.now() - startTime,
  };
}
