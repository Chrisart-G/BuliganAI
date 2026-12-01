import { getDatabase } from '../core/database';

export interface ChatThread {
  id: string;
  title: string;
  hazard_category: string;
  created_at: number;
  updated_at: number;
}

export async function createChatThread(
  id: string,
  title: string,
  hazardCategory: string = 'general'
): Promise<ChatThread> {
  const db = await getDatabase();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO chat_threads (id, title, hazard_category, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?);`,
    [id, title, hazardCategory, now, now]
  );
  return { id, title, hazard_category: hazardCategory, created_at: now, updated_at: now };
}

export async function listChatThreads(): Promise<ChatThread[]> {
  const db = await getDatabase();
  return await db.getAllAsync<ChatThread>(
    `SELECT * FROM chat_threads ORDER BY updated_at DESC;`
  );
}

export async function deleteChatThread(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM chat_threads WHERE id = ?;`, [id]);
}
