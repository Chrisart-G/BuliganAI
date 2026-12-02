import { getDatabase } from '../core/database';

export interface ChatMessage {
  id: string;
  thread_id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  tokens_used?: number;
  created_at: number;
}

export async function addMessage(
  id: string,
  threadId: string,
  role: 'system' | 'user' | 'assistant',
  content: string,
  tokensUsed: number = 0
): Promise<ChatMessage> {
  const db = await getDatabase();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO chat_messages (id, thread_id, role, content, tokens_used, created_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [id, threadId, role, content, tokensUsed, now]
  );

  // Update thread's updated_at
  await db.runAsync(`UPDATE chat_threads SET updated_at = ? WHERE id = ?;`, [now, threadId]);

  return { id, thread_id: threadId, role, content, tokens_used: tokensUsed, created_at: now };
}

export async function getMessagesByThread(threadId: string): Promise<ChatMessage[]> {
  const db = await getDatabase();
  return await db.getAllAsync<ChatMessage>(
    `SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC;`,
    [threadId]
  );
}

export async function clearMessagesByThread(threadId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM chat_messages WHERE thread_id = ?;`, [threadId]);
}
