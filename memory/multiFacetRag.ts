import {
  HINIGARAN_EMERGENCY_CONTACTS,
  HINIGARAN_EVACUATION_CENTERS,
  HINIGARAN_HAZARD_PROTOCOLS,
} from './hinigaranEmergencyData';
import { HINIGARAN_LANDMARKS } from './hinigaranGeneralData';
import { matchSituationalGuide } from './situationalSurvivalData';
import { searchEmergencyKnowledge } from './ftsRetriever';
import { HazardType } from '../ui/HazardSelector';

/**
 * Multi-Facet Offline RAG Context Builder.
 * For compound emergencies (e.g., "injured in a landslide in Brgy. Bato"),
 * retrieves Situational Survival + Hazard Protocol + First-Aid Triage + Hinigaran Local Data simultaneously
 * so the on-device LLM (llama.rn) can synthesize one natural, accurate response.
 */
export async function buildMultiFacetHinigaranContext(
  query: string,
  selectedHazard: HazardType
): Promise<string> {
  const q = query.toLowerCase();
  const sections: string[] = [];

  // Facet 0: Specific Situational Survival Guide (trapped, storm surge, electrocution, drowning, water, blackout, etc.)
  const situational = matchSituationalGuide(q);
  if (situational) {
    sections.push(`[SITUATIONAL SURVIVAL — ${situational.titleEn}]: ${situational.ragSummary}`);
  }

  // Facet 1: Hazard Protocol
  let detectedHazard: keyof typeof HINIGARAN_HAZARD_PROTOCOLS | null = null;
  if (/(bagyo|typhoon|storm|hangin|signal)/i.test(q)) detectedHazard = 'typhoon';
  else if (/(baha|flood|flash flood|tubig|trapped.*water)/i.test(q)) detectedHazard = 'flood';
  else if (/(linog|earthquake|quake|uyog|aftershock)/i.test(q)) detectedHazard = 'earthquake';
  else if (/(sunog|fire|smoke|aso|lpg)/i.test(q)) detectedHazard = 'fire';
  else if (/(landslide|guho|mudslide|slope|trapped.*mud)/i.test(q)) detectedHazard = 'landslide';
  else if (selectedHazard !== 'all' && selectedHazard in HINIGARAN_HAZARD_PROTOCOLS) {
    detectedHazard = selectedHazard;
  }

  if (detectedHazard) {
    const p = HINIGARAN_HAZARD_PROTOCOLS[detectedHazard];
    sections.push(
      `[HAZARD: ${p.title}]\nDuring: ${p.during.slice(0, 3).join(' ')}\nAfter: ${p.after.slice(0, 2).join(' ')}`
    );
  }

  // Facet 2: First-Aid / Injury Triage (combined with any disaster)
  if (/(burn|burned|paso|napaso|scald)/i.test(q)) {
    sections.push(
      '[FIRST AID — BURNS]: Cool burn with clean running water for 10-20 minutes. Do NOT apply ice, toothpaste, or oil. Do NOT pop blisters. Cover loosely with clean damp cloth. Seek care at Hinigaran RHU (0919-834-5510).'
    );
  } else if (/(hurt|injured|wound|bleed|cut|pilas|dugo|fracture|broken|trapped|faint|crush)/i.test(q)) {
    sections.push(
      '[FIRST AID — TRAUMA/INJURY]: Apply firm direct pressure to stop bleeding with clean cloth. Do NOT move suspected spine/fracture injuries unless in immediate danger. Keep person warm and calm. Call MDRRMO Rescue (0920-918-2838) or Hinigaran RHU (0919-834-5510).'
    );
  }

  // Facet 3: Hyper-Local Hinigaran Barangays, Evacuation Centers & Landmarks
  const matchedEvac = HINIGARAN_EVACUATION_CENTERS.filter((ec) =>
    q.includes(ec.barangay.toLowerCase())
  );
  if (matchedEvac.length > 0) {
    const ecStr = matchedEvac
      .map(
        (ec) =>
          `Brgy. ${ec.barangay}: ${ec.facilityName} (${ec.locationDetails}, Cap: ${ec.capacityPersons}, Generator: ${ec.hasStandbyGenerator ? 'Yes' : 'No'})`
      )
      .join('; ');
    sections.push(`[EVACUATION CENTER]: ${ecStr}`);
  } else if (/(evac|shelter|center|trapped|rescue)/i.test(q)) {
    sections.push(
      '[MAIN EVACUATION CENTERS]: Barangay I (Pob.) (Hinigaran Civic Center Gym), Tagda (Tagda Elem. Covered Court), Gargato (Gargato Coastal Center), Miranda (Miranda Multi-Purpose Center), Bato (Bato Brgy. Hall).'
    );
  }

  if (/(visited|tourist|place|landmark|plaza|church|beach|fiesta|market)/i.test(q)) {
    const lmStr = HINIGARAN_LANDMARKS.map((l) => `${l.name} (${l.location})`).join('; ');
    sections.push(`[HINIGARAN LANDMARKS]: ${lmStr}`);
  }

  // Facet 4: Always include verified Hinigaran Emergency Hotlines (prevents hallucination)
  const hotlines = HINIGARAN_EMERGENCY_CONTACTS.map((c) => `${c.name}: ${c.phone}`).join(' | ');
  sections.push(`[VERIFIED HINIGARAN HOTLINES]: ${hotlines}`);

  // Facet 5: Optional SQLite FTS5 match if few facets matched
  if (sections.length <= 2) {
    try {
      const fts = await searchEmergencyKnowledge(query, 2);
      if (fts.length > 0) {
        sections.push(`[LOCAL RECORD]: ${fts.map((f) => `${f.title}: ${f.content}`).join(' ')}`);
      }
    } catch {
      // Safe fallback
    }
  }

  return `=== HINIGARAN EMERGENCY REFERENCE DATA (OFFLINE) ===\n${sections.join('\n')}\n=== END DATA ===`;
}
