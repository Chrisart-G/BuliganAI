import { getDatabase } from './database';
import { logger } from './logger';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface AdminSession {
  accessToken: string;
  refreshToken?: string;
  email: string;
  expiresAt: number;
}

const REQUEST_TIMEOUT_MS = 8000;
const ADMIN_SESSION_KEY = 'supabase_admin_session';

export function getSupabaseConfig(): SupabaseConfig | null {
  const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const rawKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!rawUrl || !rawKey || rawUrl.includes('YOUR_PROJECT_ID') || rawKey.includes('YOUR_SUPABASE')) {
    return null;
  }

  return {
    url: rawUrl.replace(/\/+$/, ''),
    anonKey: rawKey,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildHeaders(config: SupabaseConfig, accessToken?: string, extra?: Record<string, string>) {
  return {
    apikey: config.anonKey,
    Authorization: `Bearer ${accessToken || config.anonKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function ensureSessionTable() {
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_session (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
  return db;
}

export async function getStoredAdminSession(): Promise<AdminSession | null> {
  try {
    const db = await ensureSessionTable();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_session WHERE key = ?;',
      [ADMIN_SESSION_KEY]
    );
    if (!row?.value) return null;
    const parsed = JSON.parse(row.value) as AdminSession;
    if (!parsed.accessToken || parsed.expiresAt <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function persistAdminSession(session: AdminSession | null): Promise<void> {
  try {
    const db = await ensureSessionTable();
    if (!session) {
      await db.runAsync('DELETE FROM app_session WHERE key = ?;', [ADMIN_SESSION_KEY]);
    } else {
      await db.runAsync(
        'INSERT OR REPLACE INTO app_session (key, value) VALUES (?, ?);',
        [ADMIN_SESSION_KEY, JSON.stringify(session)]
      );
    }
  } catch (err) {
    logger.warn('Failed to persist Supabase admin session', err);
  }
}

export async function supabaseAdminSignIn(
  email: string,
  password: string
): Promise<{ session: AdminSession | null; error?: string }> {
  const config = getSupabaseConfig();
  if (!config) {
    return {
      session: null,
      error: 'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env.',
    };
  }

  try {
    const res = await fetchWithTimeout(`${config.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify({ email: email.trim(), password }),
    });

    const text = await res.text();
    const data = text ? JSON.parse(text) : {};

    if (!res.ok || !data.access_token) {
      return {
        session: null,
        error: data.error_description || data.msg || 'Invalid admin email or password.',
      };
    }

    const session: AdminSession = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      email: data.user?.email || email.trim(),
      expiresAt: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000,
    };

    await persistAdminSession(session);
    return { session };
  } catch (err) {
    return {
      session: null,
      error: (err as Error)?.message || 'Unable to reach Supabase Auth server (offline?).',
    };
  }
}

export async function supabaseAdminSignOut(accessToken?: string): Promise<void> {
  const config = getSupabaseConfig();
  if (config && accessToken) {
    try {
      await fetchWithTimeout(`${config.url}/auth/v1/logout`, {
        method: 'POST',
        headers: buildHeaders(config, accessToken),
      });
    } catch {
      // Clear local session even when offline
    }
  }
  await persistAdminSession(null);
}

export async function supabaseSelect<T>(
  table: string,
  queryString: string = '',
  accessToken?: string
): Promise<T[]> {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error('Supabase not configured');
  }

  const suffix = queryString ? `?${queryString.replace(/^\?/, '')}` : '';
  const res = await fetchWithTimeout(`${config.url}/rest/v1/${table}${suffix}`, {
    method: 'GET',
    headers: buildHeaders(config, accessToken),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase SELECT ${table} failed (${res.status}): ${errText}`);
  }

  const text = await res.text();
  return text ? (JSON.parse(text) as T[]) : [];
}

export async function supabaseInsert(
  table: string,
  payload: Record<string, unknown>,
  accessToken?: string
): Promise<void> {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error('Supabase not configured');
  }

  const res = await fetchWithTimeout(`${config.url}/rest/v1/${table}`, {
    method: 'POST',
    headers: buildHeaders(config, accessToken, { Prefer: 'return=minimal' }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase INSERT ${table} failed (${res.status}): ${errText}`);
  }
}

export async function supabaseUpsert(
  table: string,
  payload: Record<string, unknown>,
  accessToken?: string
): Promise<void> {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error('Supabase not configured');
  }

  const res = await fetchWithTimeout(`${config.url}/rest/v1/${table}`, {
    method: 'POST',
    headers: buildHeaders(config, accessToken, {
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase UPSERT ${table} failed (${res.status}): ${errText}`);
  }
}

export async function supabaseRpc(
  fnName: string,
  params: Record<string, unknown>,
  accessToken?: string
): Promise<unknown> {
  const config = getSupabaseConfig();
  if (!config) {
    throw new Error('Supabase not configured');
  }

  const res = await fetchWithTimeout(`${config.url}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: buildHeaders(config, accessToken),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase RPC ${fnName} failed (${res.status}): ${errText}`);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
