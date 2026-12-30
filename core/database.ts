import * as SQLite from 'expo-sqlite';
import {
  HINIGARAN_EMERGENCY_CONTACTS,
  HINIGARAN_EVACUATION_CENTERS,
  HINIGARAN_HAZARD_PROTOCOLS,
} from '../memory/hinigaranEmergencyData';

const DB_NAME = 'buligan_ai.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  await initializeDatabase(dbInstance);
  return dbInstance;
}

export async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS chat_threads (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      hazard_category TEXT NOT NULL DEFAULT 'general',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY NOT NULL,
      thread_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      tokens_used INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (thread_id) REFERENCES chat_threads (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS emergency_knowledge (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT NOT NULL,
      barangay TEXT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      metadata_json TEXT,
      updated_at INTEGER NOT NULL
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
      title,
      content,
      category,
      barangay,
      content='emergency_knowledge',
      content_rowid='rowid'
    );

    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  await seedEmergencyKnowledge(db);
}

const CURRENT_SEED_VERSION = '2';

async function seedEmergencyKnowledge(db: SQLite.SQLiteDatabase): Promise<void> {
  const versionRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM schema_meta WHERE key = 'seed_version';"
  );
  const countResult = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM emergency_knowledge;'
  );

  if (
    versionRow?.value === CURRENT_SEED_VERSION &&
    countResult &&
    countResult.count > 0
  ) {
    return;
  }

  // Clear stale seed data when upgrading seed version (e.g. to 24 official barangays)
  await db.execAsync('DELETE FROM emergency_knowledge;');

  const now = Date.now();

  // 1. Seed Contacts
  for (const contact of HINIGARAN_EMERGENCY_CONTACTS) {
    const id = `contact_${contact.agency.replace(/\s+/g, '_').toLowerCase()}`;
    const content = `${contact.name} (${contact.agency}). Contact: ${contact.phone} / ${contact.altPhone || 'N/A'}. Location: ${contact.location}. Service: ${contact.role}. Available 24/7: ${contact.available24_7 ? 'Yes' : 'No'}.`;
    
    await db.runAsync(
      `INSERT OR REPLACE INTO emergency_knowledge (id, category, barangay, title, content, metadata_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [id, 'emergency_contact', 'Hinigaran General', contact.name, content, JSON.stringify(contact), now]
    );
  }

  // 2. Seed Evacuation Centers
  for (const ec of HINIGARAN_EVACUATION_CENTERS) {
    const id = `evac_${ec.barangay.replace(/\s+/g, '_').toLowerCase()}_${ec.facilityName.slice(0, 8).replace(/\s+/g, '_').toLowerCase()}`;
    const content = `Evacuation Center at Barangay ${ec.barangay}: ${ec.facilityName}. Capacity: ${ec.capacityPersons} persons. Location: ${ec.locationDetails}. Generator on standby: ${ec.hasStandbyGenerator ? 'Yes' : 'No'}. Focal contact: ${ec.contactPerson}.`;
    
    await db.runAsync(
      `INSERT OR REPLACE INTO emergency_knowledge (id, category, barangay, title, content, metadata_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [id, 'evacuation_center', ec.barangay, ec.facilityName, content, JSON.stringify(ec), now]
    );
  }

  // 3. Seed Hazard Protocols
  for (const key of Object.keys(HINIGARAN_HAZARD_PROTOCOLS)) {
    const proto = HINIGARAN_HAZARD_PROTOCOLS[key];
    const id = `protocol_${proto.hazard}`;
    const content = `${proto.title}.\nBefore: ${proto.before.join(' ')}\nDuring: ${proto.during.join(' ')}\nAfter: ${proto.after.join(' ')}\nEmergency hotlines: ${proto.criticalHotlines.join(', ')}`;

    await db.runAsync(
      `INSERT OR REPLACE INTO emergency_knowledge (id, category, barangay, title, content, metadata_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [id, 'hazard_protocol', 'Municipality-Wide', proto.title, content, JSON.stringify(proto), now]
    );
  }

  // Rebuild FTS index from content table
  await db.execAsync(`
    INSERT INTO knowledge_fts(knowledge_fts) VALUES('rebuild');
  `);

  await db.runAsync(
    "INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('seed_version', ?);",
    [CURRENT_SEED_VERSION]
  );
}
