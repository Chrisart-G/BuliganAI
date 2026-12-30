export interface LocalLandmark {
  name: string;
  location: string;
  descriptionEn: string;
  descriptionHil: string;
}

export const HINIGARAN_LANDMARKS: LocalLandmark[] = [
  {
    name: 'St. Mary Magdalene Parish Church & Hinigaran Public Plaza',
    location: 'Barangay I (Pob.), Town Center',
    descriptionEn:
      'The historic heart of Hinigaran, featuring the centuries-old parish church and the lively town plaza where community gatherings and the Hinugyaw Festival take place.',
    descriptionHil:
      'Ang sentro kag maragtason nga lugar sang Hinigaran, diin makita ang daan nga simbahan ni Santa Maria Magdalena kag ang plaza nga ginahiwatan sang Hinugyaw Festival.',
  },
  {
    name: 'Gargato & Miranda Coastal Beachfronts',
    location: 'Brgy. Gargato & Brgy. Miranda',
    descriptionEn:
      'Popular coastal spots along Panay Gulf visited for fresh seafood, sunset views, and family picnics (note: follow MDRRMO advisories during typhoons/storm surges).',
    descriptionHil:
      'Kilala nga baybayon sa Hinigaran nga ginakadtuan para sa preska nga isda, paglantaw sang pagtunod sang adlaw, kag family picnic.',
  },
  {
    name: 'Hinigaran Civic Cultural Center (Municipal Gymnasium)',
    location: 'Barangay I (Pob.), adjacent to Municipal Hall',
    descriptionEn:
      'Major venue for sports, municipal events, and also serves as the primary high-capacity evacuation center with a standby generator.',
    descriptionHil:
      'Daku nga gymnasium para sa mga programa kag hampang sang banwa, kag nagaserbi man nga panguna nga evacuation center nga may standby generator.',
  },
  {
    name: 'Hinigaran Public Market & Local Delicacies',
    location: 'Poblacion, Hinigaran',
    descriptionEn:
      'Known for fresh Negros seafood, talaba (oysters), and traditional Ilonggo kakanin.',
    descriptionHil:
      'Kilala sa preska nga isda, talaba, kag manamit nga mga kakanin sang mga Ilonggo.',
  },
];

export const BULIGAN_IDENTITY = {
  en:
    '🤖 I am **BuliganAI**, an offline-resilient mobile AI assistant designed specifically for the **Municipality of Hinigaran, Negros Occidental**.\n\n' +
    '• **Purpose**: Provide instant, 100% offline access to disaster preparedness protocols (Typhoon, Flood, Earthquake, Fire, Landslide), evacuation centers, emergency hotlines, and local Hinigaran information—even during power outages or no cell signal.\n' +
    '• **Architecture**: Powered by on-device small language models (Gemma 3n E2B / GGUF) + local SQLite FTS5 knowledge base.\n' +
    '• **Safety**: Built with strict AI Safety Guardrails, Access Controls, and Human-in-the-Loop (HITL) governance.',
  hil:
    '🤖 Ako si **BuliganAI**, ang offline mobile AI assistant nga ginhimo para sa **Banwa sang Hinigaran, Negros Occidental**.\n\n' +
    '• **Katuyuan**: Maghatag sang madasig kag 100% offline nga giya sa tion sang kalamidad (Bagyo, Baha, Linog, Sunog, Landslide), mga evacuation center, emergency hotline, kag lokal nga impormasyon bisan wala sang kuryente ukon internet.\n' +
    '• **Teknolohiya**: Nagagamit sang on-device AI model (Gemma 3n E2B) kag lokal nga SQLite database.\n' +
    '• **Kaluwasan**: May ara sang AI Safety Guardrails kag Human-in-the-Loop (HITL) para masiguro nga eksakto kag luwas ang kada sabat.',
  tl:
    '🤖 Ako si **BuliganAI**, ang offline mobile AI assistant na ginawa para sa **Bayan ng Hinigaran, Negros Occidental**.\n\n' +
    '• **Layunin**: Magbigay ng mabilis at 100% offline na gabay sa panahon ng sakuna (Bagyo, Baha, Lindol, Sunog, Landslide), mga evacuation center, emergency hotline, at lokal na impormasyon kahit walang kuryente o internet.\n' +
    '• **Teknolohiya**: Gumagamit ng on-device AI model (Qwen2.5 / Gemma 3n E2B) at lokal na SQLite database.\n' +
    '• **Kaligtasan**: May AI Safety Guardrails at Human-in-the-Loop (HITL) upang matiyak na ligtas at tama ang bawat sagot.',
};
