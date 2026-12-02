import { getDatabase } from './database';
import { UserProfile, BarangayHinigaran } from './userTypes';

// Simple deterministic hash for offline PIN comparison (replace with bcrypt/argon in prod)
export function hashPin(pin: string): string {
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    const char = pin.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash)}`;
}

export async function initUserTable(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL UNIQUE,
      barangay TEXT NOT NULL,
      purok TEXT,
      pin_hash TEXT NOT NULL,
      sync_status TEXT NOT NULL DEFAULT 'pending_sync',
      created_at INTEGER NOT NULL,
      last_synced_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS app_session (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
}

export async function saveActiveSession(userId: string): Promise<void> {
  const db = await getDatabase();
  await initUserTable();
  await db.runAsync(
    `INSERT OR REPLACE INTO app_session (key, value) VALUES ('active_user_id', ?);`,
    [userId]
  );
}

export async function clearActiveSession(): Promise<void> {
  const db = await getDatabase();
  await initUserTable();
  await db.runAsync(`DELETE FROM app_session WHERE key = 'active_user_id';`);
}

export async function restoreActiveSession(): Promise<UserProfile | null> {
  const db = await getDatabase();
  await initUserTable();

  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM app_session WHERE key = 'active_user_id';`
  );
  if (!row?.value) return null;

  const user = await db.getFirstAsync<{
    id: string;
    full_name: string;
    phone_number: string;
    barangay: string;
    purok: string;
    pin_hash: string;
    sync_status: 'synced' | 'pending_sync';
    created_at: number;
    last_synced_at?: number;
  }>('SELECT * FROM users WHERE id = ?;', [row.value]);

  if (!user) return null;

  return {
    id: user.id,
    fullName: user.full_name,
    phoneNumber: user.phone_number,
    barangay: user.barangay as BarangayHinigaran,
    purok: user.purok,
    pinHash: user.pin_hash,
    syncStatus: user.sync_status,
    createdAt: user.created_at,
    lastSyncedAt: user.last_synced_at,
  };
}

export async function registerUserOffline(
  fullName: string,
  phoneNumber: string,
  barangay: BarangayHinigaran,
  pin: string,
  purok?: string
): Promise<UserProfile> {
  const db = await getDatabase();
  await initUserTable();

  const id = `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const pinHash = hashPin(pin);
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO users (id, full_name, phone_number, barangay, purok, pin_hash, sync_status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'pending_sync', ?);`,
    [id, fullName, phoneNumber, barangay, purok || '', pinHash, now]
  );

  return {
    id,
    fullName,
    phoneNumber,
    barangay,
    purok,
    pinHash,
    syncStatus: 'pending_sync',
    createdAt: now,
  };
}

export async function loginUserOffline(phoneNumber: string, pin: string): Promise<UserProfile | null> {
  const db = await getDatabase();
  await initUserTable();

  const pinHash = hashPin(pin);
  const user = await db.getFirstAsync<{
    id: string;
    full_name: string;
    phone_number: string;
    barangay: string;
    purok: string;
    pin_hash: string;
    sync_status: 'synced' | 'pending_sync';
    created_at: number;
    last_synced_at?: number;
  }>('SELECT * FROM users WHERE phone_number = ? AND pin_hash = ?;', [phoneNumber, pinHash]);

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.full_name,
    phoneNumber: user.phone_number,
    barangay: user.barangay as BarangayHinigaran,
    purok: user.purok,
    pinHash: user.pin_hash,
    syncStatus: user.sync_status,
    createdAt: user.created_at,
    lastSyncedAt: user.last_synced_at,
  };
}

export async function getPendingSyncUsers(): Promise<UserProfile[]> {
  const db = await getDatabase();
  await initUserTable();

  const rows = await db.getAllAsync<{
    id: string;
    full_name: string;
    phone_number: string;
    barangay: string;
    purok: string;
    pin_hash: string;
    sync_status: 'synced' | 'pending_sync';
    created_at: number;
    last_synced_at?: number;
  }>("SELECT * FROM users WHERE sync_status = 'pending_sync';");

  return rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    phoneNumber: r.phone_number,
    barangay: r.barangay as BarangayHinigaran,
    purok: r.purok,
    pinHash: r.pin_hash,
    syncStatus: r.sync_status,
    createdAt: r.created_at,
    lastSyncedAt: r.last_synced_at,
  }));
}

export async function markUserSynced(userId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE users SET sync_status = 'synced', last_synced_at = ? WHERE id = ?;",
    [Date.now(), userId]
  );
}

export async function updateUserProfile(
  userId: string,
  updates: {
    fullName: string;
    barangay: BarangayHinigaran;
    purok?: string;
    newPin?: string;
  }
): Promise<UserProfile | null> {
  const db = await getDatabase();
  await initUserTable();

  if (updates.newPin && updates.newPin.length >= 4) {
    const newHash = hashPin(updates.newPin);
    await db.runAsync(
      `UPDATE users SET full_name = ?, barangay = ?, purok = ?, pin_hash = ?, sync_status = 'pending_sync' WHERE id = ?;`,
      [updates.fullName, updates.barangay, updates.purok || '', newHash, userId]
    );
  } else {
    await db.runAsync(
      `UPDATE users SET full_name = ?, barangay = ?, purok = ?, sync_status = 'pending_sync' WHERE id = ?;`,
      [updates.fullName, updates.barangay, updates.purok || '', userId]
    );
  }

  return await restoreActiveSession();
}
