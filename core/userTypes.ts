export type BarangayHinigaran =
  | 'Anahaw'
  | 'Aranda'
  | 'Baga-as'
  | 'Barangay I (Pob.)'
  | 'Barangay II (Pob.)'
  | 'Barangay III (Pob.)'
  | 'Barangay IV (Pob.)'
  | 'Bato'
  | 'Calapi'
  | 'Camalobalo'
  | 'Camba-og'
  | 'Cambugsa'
  | 'Candumarao'
  | 'Gargato'
  | 'Himaya'
  | 'Miranda'
  | 'Nanunga'
  | 'Narauis'
  | 'Palayog'
  | 'Paticui'
  | 'Pilar'
  | 'Quiwi'
  | 'Tagda'
  | 'Tuguis';

/**
 * Official 24 Barangays of the Municipality of Hinigaran, Negros Occidental
 * (Philippine Statistics Authority / PhilAtlas).
 */
export const HINIGARAN_BARANGAYS: BarangayHinigaran[] = [
  'Anahaw',
  'Aranda',
  'Baga-as',
  'Barangay I (Pob.)',
  'Barangay II (Pob.)',
  'Barangay III (Pob.)',
  'Barangay IV (Pob.)',
  'Bato',
  'Calapi',
  'Camalobalo',
  'Camba-og',
  'Cambugsa',
  'Candumarao',
  'Gargato',
  'Himaya',
  'Miranda',
  'Nanunga',
  'Narauis',
  'Palayog',
  'Paticui',
  'Pilar',
  'Quiwi',
  'Tagda',
  'Tuguis',
];

export interface UserProfile {
  id: string;
  fullName: string;
  phoneNumber: string;
  barangay: BarangayHinigaran;
  purok?: string;
  pinHash: string; // 4-digit emergency PIN
  syncStatus: 'synced' | 'pending_sync';
  createdAt: number;
  lastSyncedAt?: number;
}
