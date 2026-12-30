import {
  isSupabaseConfigured,
  getSupabaseConfig,
  AdminSession,
} from '../core/supabaseClient';
import {
  syncOfflineCitizensUp,
  pullCentralAnnouncements,
  publishAnnouncementWithSync,
  syncAllOfflineFirst,
} from '../core/syncService';
import * as userAuth from '../core/userAuth';
import * as announcementRepo from '../memory/announcementRepository';

describe('Supabase Offline-First Sync Service', () => {
  const origUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const origKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const origFetch = global.fetch;

  beforeEach(() => {
    jest.restoreAllMocks();
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  });

  afterAll(() => {
    if (origUrl) process.env.EXPO_PUBLIC_SUPABASE_URL = origUrl;
    else delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    if (origKey) process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = origKey;
    else delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    global.fetch = origFetch;
  });

  it('reports unconfigured when env vars are missing', () => {
    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseConfig()).toBeNull();
  });

  it('reports configured when URL and anon key are present', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon_key_123';
    expect(isSupabaseConfigured()).toBe(true);
    expect(getSupabaseConfig()).toEqual({
      url: 'https://demo.supabase.co',
      anonKey: 'anon_key_123',
    });
  });

  it('gracefully returns offline when unconfigured during citizen sync', async () => {
    const res = await syncOfflineCitizensUp();
    expect(res).toEqual({ online: false, synced: 0 });
  });

  it('syncs pending citizens via RPC and marks them synced on success', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon_key_123';

    jest.spyOn(userAuth, 'getPendingSyncUsers').mockResolvedValue([
      {
        id: 'usr_1',
        fullName: 'Juan Dela Cruz',
        phoneNumber: '09171234567',
        barangay: 'Gargato',
        purok: 'Purok 1',
        pinHash: 'hash_123',
        syncStatus: 'pending_sync',
        createdAt: 1700000000000,
      },
    ]);
    const markSpy = jest.spyOn(userAuth, 'markUserSynced').mockResolvedValue();

    global.fetch = jest.fn(async () =>
      ({
        ok: true,
        status: 204,
        text: async () => '',
      } as Response)
    );

    const res = await syncOfflineCitizensUp();
    expect(res.online).toBe(true);
    expect(res.synced).toBe(1);
    expect(markSpy).toHaveBeenCalledWith('usr_1');
  });

  it('handles network failure during citizen sync without throwing', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon_key_123';

    jest.spyOn(userAuth, 'getPendingSyncUsers').mockResolvedValue([
      {
        id: 'usr_2',
        fullName: 'Maria Santos',
        phoneNumber: '09181234567',
        barangay: 'Tagda',
        pinHash: 'hash_456',
        syncStatus: 'pending_sync',
        createdAt: 1700000000000,
      },
    ]);
    const markSpy = jest.spyOn(userAuth, 'markUserSynced').mockResolvedValue();

    global.fetch = jest.fn(async () => {
      throw new Error('Network request failed');
    });

    const res = await syncOfflineCitizensUp();
    expect(res.online).toBe(false);
    expect(res.synced).toBe(0);
    expect(markSpy).not.toHaveBeenCalled();
  });

  it('pulls active central announcements and upserts them into local SQLite', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon_key_123';

    const upsertSpy = jest.spyOn(announcementRepo, 'upsertAnnouncements').mockResolvedValue();
    global.fetch = jest.fn(async () =>
      ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify([
            {
              id: 'ann_cloud_1',
              title: 'Signal #2 Advisory',
              body: 'Preemptive evacuation for coastal barangays.',
              severity: 'critical',
              author: 'MDRRMO Hinigaran',
              created_at: 1700000001000,
            },
          ]),
      } as Response)
    );

    const res = await pullCentralAnnouncements();
    expect(res.online).toBe(true);
    expect(res.count).toBe(1);
    expect(upsertSpy).toHaveBeenCalledWith([
      {
        id: 'ann_cloud_1',
        title: 'Signal #2 Advisory',
        body: 'Preemptive evacuation for coastal barangays.',
        severity: 'critical',
        author: 'MDRRMO Hinigaran',
        created_at: 1700000001000,
      },
    ]);
  });

  it('saves announcement locally even when offline', async () => {
    const addSpy = jest.spyOn(announcementRepo, 'addAnnouncement').mockResolvedValue({
      id: 'ann_local_1',
      title: 'Test Advisory',
      body: 'Body text',
      severity: 'warning',
      author: 'MDRRMO Admin',
      created_at: 1700000002000,
    });

    const res = await publishAnnouncementWithSync(
      'Test Advisory',
      'Body text',
      'warning',
      'MDRRMO Admin'
    );
    expect(addSpy).toHaveBeenCalled();
    expect(res.announcement.id).toBe('ann_local_1');
    expect(res.syncedToCloud).toBe(false);
  });

  it('pushes announcement and HITL audit log to Supabase when admin session is active', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon_key_123';

    jest.spyOn(announcementRepo, 'addAnnouncement').mockResolvedValue({
      id: 'ann_local_2',
      title: 'Flood Alert',
      body: 'Move to higher ground.',
      severity: 'critical',
      author: 'MDRRMO Admin',
      created_at: 1700000003000,
    });

    const calls: string[] = [];
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return {
        ok: true,
        status: 201,
        text: async () => '',
      } as Response;
    });

    const session: AdminSession = {
      accessToken: 'jwt_admin_token',
      email: 'mdrrmo@hinigaran.gov.ph',
      expiresAt: Date.now() + 3600_000,
    };

    const res = await publishAnnouncementWithSync(
      'Flood Alert',
      'Move to higher ground.',
      'critical',
      'MDRRMO Admin',
      session
    );

    expect(res.syncedToCloud).toBe(true);
    expect(calls.some((u) => u.includes('/rest/v1/announcements'))).toBe(true);
    expect(calls.some((u) => u.includes('/rest/v1/admin_audit_logs'))).toBe(true);
  });

  it('returns safe offline summary from syncAllOfflineFirst when unconfigured', async () => {
    const summary = await syncAllOfflineFirst();
    expect(summary.online).toBe(false);
    expect(summary.syncedCitizens).toBe(0);
    expect(summary.pulledAnnouncements).toBe(0);
  });
});
