export type BarangayHinigaran =
  | 'Anahaw'
  | 'Aranda'
  | 'Bais'
  | 'Bocana'
  | 'Calapi'
  | 'Camalobalo'
  | 'Cambugsa'
  | 'Candumao'
  | 'Gargato'
  | 'Himaya'
  | 'Miranda'
  | 'Nanunga'
  | 'Paghidaet'
  | 'Palayog'
  | 'Poblacion 1'
  | 'Poblacion 2'
  | 'Paticui'
  | 'Quiwi'
  | 'Tagda'
  | 'Tuguis';

export const HINIGARAN_BARANGAYS: BarangayHinigaran[] = [
  'Anahaw',
  'Aranda',
  'Bais',
  'Bocana',
  'Calapi',
  'Camalobalo',
  'Cambugsa',
  'Candumao',
  'Gargato',
  'Himaya',
  'Miranda',
  'Nanunga',
  'Paghidaet',
  'Palayog',
  'Poblacion 1',
  'Poblacion 2',
  'Paticui',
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
