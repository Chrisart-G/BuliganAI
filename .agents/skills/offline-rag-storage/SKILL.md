---
name: offline-rag-storage
description: Local SQLite database schema, FTS5 BM25 search, disaster knowledge chunking, and local context injection for BuliganAI in React Native / Expo.
---

# Offline RAG & Storage Skill (`offline-rag-storage`)

This skill defines standards for local data persistence and zero-network Retrieval-Augmented Generation (RAG) for BuliganAI, serving the Municipality of Hinigaran, Negros Occidental.

## Database Architecture (SQLite / FTS5)

Use `expo-sqlite` (or `op-sqlite`) with SQLite FTS5 (Full-Text Search) enabled.

### 1. Schema Specifications

- **`chat_threads`**:
  - `id` (TEXT PRIMARY KEY)
  - `title` (TEXT)
  - `hazard_category` (TEXT - e.g., 'typhoon', 'flood', 'earthquake', 'fire', 'landslide', 'general')
  - `created_at` (INTEGER / TIMESTAMP)
  - `updated_at` (INTEGER / TIMESTAMP)

- **`chat_messages`**:
  - `id` (TEXT PRIMARY KEY)
  - `thread_id` (TEXT REFERENCES chat_threads(id))
  - `role` (TEXT - 'system', 'user', 'assistant')
  - `content` (TEXT)
  - `tokens_used` (INTEGER)
  - `created_at` (INTEGER / TIMESTAMP)

- **`emergency_knowledge_base`**:
  - `id` (TEXT PRIMARY KEY)
  - `category` (TEXT - 'evacuation_center', 'emergency_contact', 'hazard_protocol', 'advisory')
  - `barangay` (TEXT)
  - `title` (TEXT)
  - `content` (TEXT)
  - `metadata_json` (TEXT)
  - `updated_at` (INTEGER)

- **`knowledge_fts` (FTS5 Virtual Table)**:
  - Indexed columns: `title`, `content`, `category`, `barangay`
  - Utilizes BM25 ranking for fast keyword scoring:
    ```sql
    SELECT rowid, bm25(knowledge_fts) as rank
    FROM knowledge_fts
    WHERE knowledge_fts MATCH ?
    ORDER BY rank ASC
    LIMIT 3;
    ```

## Offline RAG Retrieval Pipeline

1. **Query Preprocessing**:
   - Extract keywords from user query and current active hazard mode (e.g. "evacuation center barangay tagda").
   - Sanitize terms for FTS5 syntax safety.

2. **FTS5 BM25 Match**:
   - Query `knowledge_fts` to retrieve top-3 most relevant emergency records (contacts, evacuation centers, safety steps).

3. **Context Injection**:
   - Format retrieved chunks into concise system context:
     ```
     [HINIGARAN LOCAL EMERGENCY DATA]
     - MDRRMO Hinigaran: 09XX-XXX-XXXX
     - Evacuation Center (Brgy. Tagda): Tagda Elementary School Gym
     [END DATA]
     ```
   - Keep injected context under 250 tokens to preserve the model's small context window.

4. **Cache & Offline Advisory Updates**:
   - Store local disaster advisories. When internet is detected, allow background synchronization to refresh SQLite records; when offline, gracefully serve cached advisories.

## Checklist Before Completing Storage Tasks
- [ ] SQLite tables initialize with foreign keys and indexes.
- [ ] FTS5 virtual table builds and answers search queries accurately.
- [ ] Context snippet injection adheres to token budget constraints.
- [ ] Queries are parameterized to prevent SQL injection.
- [ ] Hinigaran emergency datasets (MDRRMO, BFP, PNP, barangay evacuation centers) are seeded properly.
