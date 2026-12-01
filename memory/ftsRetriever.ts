import { getDatabase } from '../core/database';

export interface RetrievedEmergencyChunk {
  title: string;
  category: string;
  barangay: string;
  content: string;
  rank: number;
}

export function sanitizeFtsQuery(query: string): string {
  // Strip special FTS5 operators like quotes, asterisks, AND, OR to prevent syntax crashes
  const cleaned = query
    .replace(/[^\w\s]/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .join(' OR ');

  return cleaned || '';
}

export async function searchEmergencyKnowledge(
  query: string,
  limit: number = 3
): Promise<RetrievedEmergencyChunk[]> {
  const sanitized = sanitizeFtsQuery(query);
  if (!sanitized) {
    return [];
  }

  const db = await getDatabase();
  const sql = `
    SELECT 
      emergency_knowledge.title,
      emergency_knowledge.category,
      emergency_knowledge.barangay,
      emergency_knowledge.content,
      bm25(knowledge_fts) as rank
    FROM knowledge_fts
    JOIN emergency_knowledge ON emergency_knowledge.rowid = knowledge_fts.rowid
    WHERE knowledge_fts MATCH ?
    ORDER BY rank ASC
    LIMIT ?;
  `;

  try {
    const results = await db.getAllAsync<RetrievedEmergencyChunk>(sql, [sanitized, limit]);
    return results;
  } catch (error) {
    console.error('FTS search error:', error);
    return [];
  }
}

export function buildInjectedRAGContext(chunks: RetrievedEmergencyChunk[]): string {
  if (chunks.length === 0) return '';

  const formatted = chunks
    .map(
      (c, idx) =>
        `[#${idx + 1} ${c.category.toUpperCase()} - ${c.barangay}]: ${c.title} -> ${c.content}`
    )
    .join('\n');

  return `=== HINIGARAN EMERGENCY REFERENCE DATA (OFFLINE CACHED) ===\n${formatted}\n=== END EMERGENCY DATA ===`;
}
