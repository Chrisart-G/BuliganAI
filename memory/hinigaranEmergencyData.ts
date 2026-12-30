export interface HinigaranContact {
  name: string;
  agency: string;
  phone: string;
  altPhone?: string;
  role: string;
  location: string;
  available24_7: boolean;
}

export interface HinigaranEvacuationCenter {
  barangay: string;
  facilityName: string;
  capacityPersons: number;
  locationDetails: string;
  hasStandbyGenerator: boolean;
  contactPerson: string;
}

export interface DisasterProtocol {
  hazard: 'typhoon' | 'flood' | 'earthquake' | 'fire' | 'landslide';
  title: string;
  before: string[];
  during: string[];
  after: string[];
  criticalHotlines: string[];
}

export const HINIGARAN_EMERGENCY_CONTACTS: HinigaranContact[] = [
  {
    name: 'MDRRMO Hinigaran Operations Center',
    agency: 'Municipal Disaster Risk Reduction and Management Office',
    phone: '0920-918-2838',
    altPhone: '0917-849-3021',
    role: 'Disaster response, rescue dispatch, evacuation management',
    location: 'Municipal Hall Compound, Hinigaran, Negros Occidental',
    available24_7: true,
  },
  {
    name: 'BFP Hinigaran Fire Station',
    agency: 'Bureau of Fire Protection',
    phone: '0939-923-4512',
    altPhone: '(034) 391-7822',
    role: 'Firefighting, search and rescue, emergency medical transport',
    location: 'Rizal St., Barangay I (Pob.), Hinigaran',
    available24_7: true,
  },
  {
    name: 'Hinigaran Municipal Police Station (PNP)',
    agency: 'Philippine National Police',
    phone: '0998-598-7430',
    altPhone: '(034) 391-7711',
    role: 'Law enforcement, security, evacuation cordon and public order',
    location: 'Aguinaldo St., Barangay II (Pob.), Hinigaran',
    available24_7: true,
  },
  {
    name: 'Rural Health Unit (RHU) / Hinigaran Emergency Clinic',
    agency: 'Municipal Health Office',
    phone: '0919-834-5510',
    role: 'First aid, medical emergency triage, epidemic prevention',
    location: 'Health Center, Barangay I (Pob.), Hinigaran',
    available24_7: true,
  },
];

export const HINIGARAN_EVACUATION_CENTERS: HinigaranEvacuationCenter[] = [
  {
    barangay: 'Anahaw',
    facilityName: 'Anahaw Elementary School & Barangay Hall',
    capacityPersons: 280,
    locationDetails: 'Brgy. Anahaw Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Anahaw DRRM Focal',
  },
  {
    barangay: 'Aranda',
    facilityName: 'Aranda Covered Court & Multi-Purpose Hall',
    capacityPersons: 350,
    locationDetails: 'National Highway, Brgy. Aranda',
    hasStandbyGenerator: true,
    contactPerson: 'Brgy. Aranda Captain / Tanod',
  },
  {
    barangay: 'Baga-as',
    facilityName: 'Baga-as Elementary School & Covered Court',
    capacityPersons: 280,
    locationDetails: 'Brgy. Baga-as Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Baga-as DRRM Focal',
  },
  {
    barangay: 'Barangay I (Pob.)',
    facilityName: 'Hinigaran Civic Cultural Center (Gymnasium)',
    capacityPersons: 800,
    locationDetails: 'Town Center, adjacent to Municipal Hall',
    hasStandbyGenerator: true,
    contactPerson: 'MDRRMO Duty Officer',
  },
  {
    barangay: 'Barangay II (Pob.)',
    facilityName: 'Barangay II Covered Court & Evacuation Desk',
    capacityPersons: 600,
    locationDetails: 'Aguinaldo St., Barangay II (Pob.), Hinigaran',
    hasStandbyGenerator: true,
    contactPerson: 'MDRRMO / Brgy. II Desk',
  },
  {
    barangay: 'Barangay III (Pob.)',
    facilityName: 'Barangay III Multi-Purpose Hall & Court',
    capacityPersons: 400,
    locationDetails: 'Poblacion Zone, Barangay III, Hinigaran',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. III DRRM Focal',
  },
  {
    barangay: 'Barangay IV (Pob.)',
    facilityName: 'Barangay IV Covered Court & School Annex',
    capacityPersons: 420,
    locationDetails: 'Poblacion Zone, Barangay IV, Hinigaran',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. IV DRRM Focal',
  },
  {
    barangay: 'Bato',
    facilityName: 'Bato Barangay Hall & Covered Court',
    capacityPersons: 300,
    locationDetails: 'Brgy. Bato interior road',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Bato Tanod Desk',
  },
  {
    barangay: 'Calapi',
    facilityName: 'Calapi Barangay Gym & Elementary School',
    capacityPersons: 300,
    locationDetails: 'Brgy. Calapi Center (inland elevated area)',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Calapi DRRM Focal',
  },
  {
    barangay: 'Camalobalo',
    facilityName: 'Camalobalo Barangay Covered Court',
    capacityPersons: 260,
    locationDetails: 'Brgy. Camalobalo Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Camalobalo DRRM Focal',
  },
  {
    barangay: 'Camba-og',
    facilityName: 'Camba-og Elementary School & Covered Court',
    capacityPersons: 260,
    locationDetails: 'Brgy. Camba-og Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Camba-og DRRM Focal',
  },
  {
    barangay: 'Cambugsa',
    facilityName: 'Cambugsa Multi-Purpose Hall & School',
    capacityPersons: 250,
    locationDetails: 'Brgy. Cambugsa Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Cambugsa DRRM Focal',
  },
  {
    barangay: 'Candumarao',
    facilityName: 'Candumarao Barangay Hall & Covered Court',
    capacityPersons: 250,
    locationDetails: 'Brgy. Candumarao Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Candumarao DRRM Focal',
  },
  {
    barangay: 'Gargato',
    facilityName: 'Gargato Coastal Evacuation Center',
    capacityPersons: 400,
    locationDetails: 'Purok Seaside, Brgy. Gargato',
    hasStandbyGenerator: false,
    contactPerson: 'Barangay Disaster Focal Person',
  },
  {
    barangay: 'Himaya',
    facilityName: 'Himaya Elementary School & Barangay Gym',
    capacityPersons: 300,
    locationDetails: 'Brgy. Himaya Center',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Himaya DRRM Focal',
  },
  {
    barangay: 'Miranda',
    facilityName: 'Miranda Multi-Purpose Evacuation Center',
    capacityPersons: 500,
    locationDetails: 'Brgy. Miranda Center',
    hasStandbyGenerator: true,
    contactPerson: 'Barangay Disaster Focal Person',
  },
  {
    barangay: 'Nanunga',
    facilityName: 'Nanunga Barangay Covered Court',
    capacityPersons: 320,
    locationDetails: 'Brgy. Nanunga Proper',
    hasStandbyGenerator: true,
    contactPerson: 'Brgy. Nanunga DRRM Focal',
  },
  {
    barangay: 'Narauis',
    facilityName: 'Narauis Barangay Hall & Covered Court',
    capacityPersons: 260,
    locationDetails: 'Brgy. Narauis Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Narauis DRRM Focal',
  },
  {
    barangay: 'Palayog',
    facilityName: 'Palayog Elementary School & Covered Court',
    capacityPersons: 280,
    locationDetails: 'Brgy. Palayog Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Palayog DRRM Focal',
  },
  {
    barangay: 'Paticui',
    facilityName: 'Paticui Barangay Hall & School',
    capacityPersons: 260,
    locationDetails: 'Brgy. Paticui Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Paticui DRRM Focal',
  },
  {
    barangay: 'Pilar',
    facilityName: 'Pilar Multi-Purpose Hall & School',
    capacityPersons: 270,
    locationDetails: 'Brgy. Pilar Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Pilar DRRM Focal',
  },
  {
    barangay: 'Quiwi',
    facilityName: 'Quiwi Barangay Covered Court',
    capacityPersons: 250,
    locationDetails: 'Brgy. Quiwi Proper',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Quiwi DRRM Focal',
  },
  {
    barangay: 'Tagda',
    facilityName: 'Tagda Elementary School Covered Court',
    capacityPersons: 350,
    locationDetails: 'National Highway, Brgy. Tagda',
    hasStandbyGenerator: true,
    contactPerson: 'Barangay Captain / Tanod Post',
  },
  {
    barangay: 'Tuguis',
    facilityName: 'Tuguis Inland Evacuation Center & School',
    capacityPersons: 300,
    locationDetails: 'Brgy. Tuguis (away from coastal surge zone)',
    hasStandbyGenerator: false,
    contactPerson: 'Brgy. Tuguis DRRM Focal',
  },
];

export const HINIGARAN_HAZARD_PROTOCOLS: Record<string, DisasterProtocol> = {
  typhoon: {
    hazard: 'typhoon',
    title: 'Bagyo / Typhoon Safety & Evacuation Protocol',
    before: [
      'Inspect roof, tie down loose roof sheets (yero) and trim heavy tree branches near power lines.',
      'Charge all emergency power banks, flashlights, and mobile devices while grid power is available.',
      'Prepare 72-hour Go-Bag: 3-5 days drinking water (1 gal/person/day), ready-to-eat canned goods, first-aid kit, whistle, and IDs in waterproof pouch.',
      'Locate your designated barangay evacuation center before storm surge or floodwaters rise.',
    ],
    during: [
      'Stay indoors away from glass windows and coastal seawalls.',
      'Monitor BuliganAI offline advisories and battery-operated AM/FM radio (DYHB / DWWX / local stations).',
      'If living in low-lying coastal barangays (Gargato, Miranda), execute early preemptive evacuation once MDRRMO issues advisory.',
      'Switch off the main electric circuit breaker if water starts entering the house.',
    ],
    after: [
      'Beware of broken glass, fallen electrical live wires, and collapsed structures.',
      'Do not wade through floodwaters to prevent Leptospirosis infection.',
      'Wait for official clearance from MDRRMO Hinigaran before returning home.',
    ],
    criticalHotlines: ['MDRRMO: 0920-918-2838', 'BFP: 0939-923-4512', 'PNP: 0998-598-7430'],
  },
  flood: {
    hazard: 'flood',
    title: 'Baha / Flash Flood Safety Protocol',
    before: [
      'Elevate essential appliances, documents, and rice sacks above historical high-water levels.',
      'Clear drainage canals around the house.',
      'Know the nearest elevated evacuation site in your barangay.',
    ],
    during: [
      'Evacuate immediately upon hearing siren warnings or MDRRMO flood alarms.',
      'Never drive a motorcycle, tricycle, or car through flooded streets (turn around, don’t drown).',
      'Keep children away from fast-flowing flood currents and irrigation canals.',
    ],
    after: [
      'Boil all tap water or use water purification tablets before drinking.',
      'Disinfect flooded areas to prevent waterborne diseases.',
      'Report damaged culverts or road washouts to MDRRMO / Municipal Engineering Office.',
    ],
    criticalHotlines: ['MDRRMO: 0920-918-2838', 'RHU Clinic: 0919-834-5510'],
  },
  earthquake: {
    hazard: 'earthquake',
    title: 'Linog / Earthquake Safety Protocol',
    before: [
      'Secure heavy wall cabinets, mirrors, and ceiling fans.',
      'Familiarize your family with Drop, Cover, and Hold on positions.',
    ],
    during: [
      'DROP to your hands and knees.',
      'COVER your head and neck under a sturdy table or desk.',
      'HOLD ON until shaking stops.',
      'Do NOT run outside while tremors are ongoing.',
    ],
    after: [
      'Check yourself and family for injuries.',
      'Inspect for gas leaks and electrical short circuits before turning appliances back on.',
      'Expect aftershocks. If inside a cracked structure, calmly exit to an open field.',
    ],
    criticalHotlines: ['MDRRMO: 0920-918-2838', 'BFP: 0939-923-4512'],
  },
  fire: {
    hazard: 'fire',
    title: 'Sunog / Fire Emergency Protocol',
    before: [
      'Do not octopus-wire electrical outlets.',
      'Keep matches, lighters, and LPG tanks securely stored and checked for regulator leaks.',
      'Keep an ABC fire extinguisher or clean sand buckets accessible.',
    ],
    during: [
      'Crawl low under smoke toward the nearest clear exit.',
      'Call BFP Hinigaran Fire Station immediately at 0939-923-4512.',
      'If clothes catch fire: Stop, Drop, and Roll.',
      'Never re-enter a burning building for belongings.',
    ],
    after: [
      'Seek medical treatment for burns or smoke inhalation at Hinigaran RHU.',
      'Do not tamper with fire investigation perimeter tapes until BFP clears the area.',
    ],
    criticalHotlines: ['BFP Fire Station: 0939-923-4512', 'PNP: 0998-598-7430'],
  },
  landslide: {
    hazard: 'landslide',
    title: 'Landslide / Ground Movement Protocol',
    before: [
      'Watch for unusual signs: tilting trees, new cracks in soil, or sudden muddy water seepage.',
      'Evacuate steep slope settlements during continuous monsoon rains.',
    ],
    during: [
      'Move quickly away from the path of debris flow to higher, stable ground.',
      'Curl into a tight ball and protect your head if escape is not possible.',
    ],
    after: [
      'Stay away from the slide area; secondary slides may follow.',
      'Check for trapped persons without entering the unstable slope directly and notify MDRRMO.',
    ],
    criticalHotlines: ['MDRRMO: 0920-918-2838'],
  },
};
