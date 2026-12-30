import { getDatabase } from './database';
import {
  AdminSession,
  isSupabaseConfigured,
  supabaseInsert,
  supabaseRpc,
  supabaseSelect,
  supabaseUpsert,
} from './supabaseClient';
import { getPendingSyncUsers, markUserSynced } from './userAuth';
import {
  Announcement,
  addAnnouncement,
  upsertAnnouncements,
} from '../memory/announcementRepository';
import { logger } from './logger';

interface CloudAnnouncementRow {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'critical';
  author: string;
  created_at: number;
}

interface CloudEvacuationCenterRow {
  id: string;
  barangay: string;
  facility_name: string;
  capacity_persons: number;
  status: string;
  location_details: string;
  has_standby_generator: boolean;
  contact_person: string;
}

interface CloudEmergencyContactRow {
  id: string;
  name: string;
  agency: string;
  phone: string;
  alt_phone?: string | null;
  role: string;
  location: string;
  available_24_7: boolean;
}

export interface SyncSummary {
  online: boolean;
  syncedCitizens: number;
  pulledAnnouncements: number;
  pulledCenters: number;
  pulledContacts: number;
  syncedAt: number;
  error?: string;
}

export async function syncOfflineCitizensUp(
  accessToken?: string
): Promise<{ online: boolean; synced: number; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { online: false, synced: 0 };
  }

  let pending;
  try {
    pending = await getPendingSyncUsers();
  } catch (err) {
    return { online: false, synced: 0, error: (err as Error)?.message };
  }

  if (pending.length === 0) {
    return { online: true, synced: 0 };
  }

  let synced = 0;
  let lastError: string | undefined;
  let reachedServer = false;

  for (const user of pending) {
    try {
      await supabaseRpc(
        'sync_citizen_profile',
        {
          p_id: user.id,
          p_full_name: user.fullName,
          p_phone_number: user.phoneNumber,
          p_barangay: user.barangay,
          p_purok: user.purok || '',
          p_pin_hash: user.pinHash,
          p_created_at: user.createdAt,
        },
        accessToken
      );
      reachedServer = true;
      await markUserSynced(user.id);
      synced += 1;
    } catch (err) {
      lastError = (err as Error)?.message || 'Failed to sync citizen record';
      logger.warn(`Citizen sync skipped for ${user.id}:`, lastError);
    }
  }

  return { online: reachedServer, synced, error: lastError };
}

export async function pullCentralAnnouncements(): Promise<{
  online: boolean;
  count: number;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { online: false, count: 0 };
  }

  try {
    const rows = await supabaseSelect<CloudAnnouncementRow>(
      'announcements',
      'select=id,title,body,severity,author,created_at&is_active=eq.true&order=created_at.desc&limit=20'
    );

    const normalized: Announcement[] = rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      severity: r.severity,
      author: r.author,
      created_at: Number(r.created_at) || Date.now(),
    }));

    if (normalized.length > 0) {
      await upsertAnnouncements(normalized);
    }

    return { online: true, count: normalized.length };
  } catch (err) {
    return { online: false, count: 0, error: (err as Error)?.message };
  }
}

export async function pullCentralEmergencyData(): Promise<{
  online: boolean;
  centers: number;
  contacts: number;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { online: false, centers: 0, contacts: 0 };
  }

  try {
    const [centers, contacts] = await Promise.all([
      supabaseSelect<CloudEvacuationCenterRow>(
        'evacuation_centers',
        'select=id,barangay,facility_name,capacity_persons,status,location_details,has_standby_generator,contact_person'
      ),
      supabaseSelect<CloudEmergencyContactRow>(
        'emergency_contacts',
        'select=id,name,agency,phone,alt_phone,role,location,available_24_7'
      ),
    ]);

    if (centers.length > 0 || contacts.length > 0) {
      const db = await getDatabase();
      const now = Date.now();

      for (const ec of centers) {
        const content = `Evacuation Center at Barangay ${ec.barangay}: ${ec.facility_name}. Status: ${ec.status}. Capacity: ${ec.capacity_persons} persons. Location: ${ec.location_details}. Generator on standby: ${ec.has_standby_generator ? 'Yes' : 'No'}. Focal contact: ${ec.contact_person}.`;
        await db.runAsync(
          `INSERT OR REPLACE INTO emergency_knowledge (id, category, barangay, title, content, metadata_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [ec.id, 'evacuation_center', ec.barangay, ec.facility_name, content, JSON.stringify(ec), now]
        );
      }

      for (const c of contacts) {
        const content = `${c.name} (${c.agency}). Contact: ${c.phone} / ${c.alt_phone || 'N/A'}. Location: ${c.location}. Service: ${c.role}. Available 24/7: ${c.available_24_7 ? 'Yes' : 'No'}.`;
        await db.runAsync(
          `INSERT OR REPLACE INTO emergency_knowledge (id, category, barangay, title, content, metadata_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [c.id, 'emergency_contact', 'Hinigaran General', c.name, content, JSON.stringify(c), now]
        );
      }

      await db.execAsync(`INSERT INTO knowledge_fts(knowledge_fts) VALUES('rebuild');`);
    }

    return { online: true, centers: centers.length, contacts: contacts.length };
  } catch (err) {
    return {
      online: false,
      centers: 0,
      contacts: 0,
      error: (err as Error)?.message,
    };
  }
}

export async function logAdminHitlAudit(
  adminEmail: string,
  actionType: string,
  summary: string,
  accessToken: string
): Promise<boolean> {
  if (!isSupabaseConfigured() || !accessToken) return false;
  try {
    await supabaseInsert(
      'admin_audit_logs',
      {
        admin_email: adminEmail,
        action_type: actionType,
        summary,
      },
      accessToken
    );
    return true;
  } catch (err) {
    logger.warn('Failed to write HITL audit log to Supabase', err);
    return false;
  }
}

export async function publishAnnouncementWithSync(
  title: string,
  body: string,
  severity: 'info' | 'warning' | 'critical' = 'warning',
  author: string = 'MDRRMO Admin',
  adminSession?: AdminSession | null
): Promise<{ announcement: Announcement; syncedToCloud: boolean; error?: string }> {
  // Always save offline first so the device displays it immediately
  const announcement = await addAnnouncement(title, body, severity, author);

  if (!isSupabaseConfigured() || !adminSession?.accessToken) {
    return { announcement, syncedToCloud: false };
  }

  try {
    await supabaseUpsert(
      'announcements',
      {
        id: announcement.id,
        title: announcement.title,
        body: announcement.body,
        severity: announcement.severity,
        author: announcement.author,
        barangay_scope: 'All Barangays',
        is_active: true,
        created_at: announcement.created_at,
      },
      adminSession.accessToken
    );

    await logAdminHitlAudit(
      adminSession.email,
      'publish_announcement',
      `Published ${severity.toUpperCase()} advisory: ${title}`,
      adminSession.accessToken
    );

    return { announcement, syncedToCloud: true };
  } catch (err) {
    return {
      announcement,
      syncedToCloud: false,
      error: (err as Error)?.message || 'Saved locally, could not reach Supabase.',
    };
  }
}

export async function syncAllOfflineFirst(adminAccessToken?: string): Promise<SyncSummary> {
  const syncedAt = Date.now();
  if (!isSupabaseConfigured()) {
    return {
      online: false,
      syncedCitizens: 0,
      pulledAnnouncements: 0,
      pulledCenters: 0,
      pulledContacts: 0,
      syncedAt,
    };
  }

  const [citizensRes, annRes, dataRes] = await Promise.all([
    syncOfflineCitizensUp(adminAccessToken),
    pullCentralAnnouncements(),
    pullCentralEmergencyData(),
  ]);

  const online = citizensRes.online || annRes.online || dataRes.online;
  const error = citizensRes.error || annRes.error || dataRes.error;

  return {
    online,
    syncedCitizens: citizensRes.synced,
    pulledAnnouncements: annRes.count,
    pulledCenters: dataRes.centers,
    pulledContacts: dataRes.contacts,
    syncedAt,
    error: online ? undefined : error,
  };
}
