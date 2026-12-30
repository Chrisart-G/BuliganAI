import { getDatabase } from '../core/database';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'critical';
  author: string;
  created_at: number;
}

export async function initAnnouncementsTable(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      author TEXT NOT NULL DEFAULT 'MDRRMO Hinigaran',
      created_at INTEGER NOT NULL
    );
  `);

  const count = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM announcements;');
  if (!count || count.c === 0) {
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO announcements (id, title, body, severity, author, created_at) VALUES (?, ?, ?, ?, ?, ?);`,
      [
        'ann_seed_1',
        'MDRRMO Hinigaran Preparedness Advisory',
        'All coastal barangays (Gargato, Miranda, Calapi, Tuguis) are reminded to keep 72-hour Go-Bags ready and monitor local advisories during monsoon rains.',
        'warning',
        'MDRRMO Hinigaran',
        now,
      ]
    );
    await db.runAsync(
      `INSERT INTO announcements (id, title, body, severity, author, created_at) VALUES (?, ?, ?, ?, ?, ?);`,
      [
        'ann_seed_2',
        'BuliganAI Offline Mode Verified',
        'Emergency hotlines, all 24 official barangay evacuation centers, and survival guides are cached locally on this device for zero-signal access.',
        'info',
        'Municipality of Hinigaran',
        now - 3600000,
      ]
    );
  }
}

export async function listAnnouncements(): Promise<Announcement[]> {
  const db = await getDatabase();
  await initAnnouncementsTable();
  return await db.getAllAsync<Announcement>(
    `SELECT * FROM announcements ORDER BY created_at DESC LIMIT 10;`
  );
}

export async function addAnnouncement(
  title: string,
  body: string,
  severity: 'info' | 'warning' | 'critical' = 'warning',
  author: string = 'MDRRMO Admin'
): Promise<Announcement> {
  const db = await getDatabase();
  await initAnnouncementsTable();
  const id = `ann_${Date.now()}`;
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO announcements (id, title, body, severity, author, created_at) VALUES (?, ?, ?, ?, ?, ?);`,
    [id, title, body, severity, author, now]
  );
  return { id, title, body, severity, author, created_at: now };
}

export async function upsertAnnouncements(items: Announcement[]): Promise<void> {
  if (items.length === 0) return;
  const db = await getDatabase();
  await initAnnouncementsTable();
  for (const item of items) {
    await db.runAsync(
      `INSERT OR REPLACE INTO announcements (id, title, body, severity, author, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [item.id, item.title, item.body, item.severity, item.author, item.created_at]
    );
  }
}
