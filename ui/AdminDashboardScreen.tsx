import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeScreen } from './SafeScreen';
import { getPendingSyncUsers } from '../core/userAuth';
import { UserProfile } from '../core/userTypes';
import {
  AdminSession,
  isSupabaseConfigured,
  supabaseAdminSignOut,
} from '../core/supabaseClient';
import {
  logAdminHitlAudit,
  publishAnnouncementWithSync,
  syncAllOfflineFirst,
} from '../core/syncService';
import { useSettings } from '../core/SettingsContext';

interface AdminDashboardScreenProps {
  adminSession?: AdminSession | null;
  onLogout: () => void;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  adminSession,
  onLogout,
}) => {
  const { theme } = useSettings();
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [hitlApprovedCount, setHitlApprovedCount] = useState(0);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [severity, setSeverity] = useState<'info' | 'warning' | 'critical'>('warning');
  const [syncing, setSyncing] = useState(false);

  const loadPending = async () => {
    try {
      const users = await getPendingSyncUsers();
      setPendingUsers(users);
    } catch {
      setPendingUsers([]);
    }
  };

  useEffect(() => {
    void loadPending();
  }, []);

  const handleExitAdmin = async () => {
    if (adminSession?.accessToken) {
      await supabaseAdminSignOut(adminSession.accessToken);
    }
    onLogout();
  };

  const handleHitlSyncApprove = () => {
    Alert.alert(
      'Human-in-the-Loop (HITL) Confirmation',
      `Sync ${pendingUsers.length} pending citizen record(s) and refresh advisories with Supabase Central DB?`,
      [
        { text: 'Reject', style: 'cancel' },
        {
          text: 'Approve & Sync',
          onPress: async () => {
            setSyncing(true);
            try {
              const summary = await syncAllOfflineFirst(adminSession?.accessToken);
              if (adminSession?.accessToken && summary.online) {
                await logAdminHitlAudit(
                  adminSession.email,
                  'hitl_sync',
                  `Synced ${summary.syncedCitizens} citizens; pulled ${summary.pulledAnnouncements} advisories`,
                  adminSession.accessToken
                );
              }
              setHitlApprovedCount((c) => c + 1);
              await loadPending();
              Alert.alert(
                summary.online ? 'Cloud Sync Complete' : 'Offline Mode',
                summary.online
                  ? `Synced ${summary.syncedCitizens} citizens, ${summary.pulledAnnouncements} advisories, ${summary.pulledCenters} evacuation centers.`
                  : summary.error || 'Supabase not reachable/configured. Records remain queued locally.'
              );
            } finally {
              setSyncing(false);
            }
          },
        },
      ]
    );
  };

  const handlePostAnnouncement = () => {
    if (!annTitle.trim() || !annBody.trim()) {
      Alert.alert('Incomplete', 'Please enter both an advisory title and message.');
      return;
    }
    Alert.alert(
      'HITL Advisory Confirmation',
      `Publish "${annTitle.trim()}" (${severity.toUpperCase()})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve & Publish',
          onPress: async () => {
            const res = await publishAnnouncementWithSync(
              annTitle.trim(),
              annBody.trim(),
              severity,
              adminSession?.email || 'MDRRMO Admin',
              adminSession
            );
            setAnnTitle('');
            setAnnBody('');
            setHitlApprovedCount((c) => c + 1);
            Alert.alert(
              res.syncedToCloud ? 'Published Globally!' : 'Saved Locally',
              res.syncedToCloud
                ? 'Advisory is live in Supabase and cached on this device.'
                : res.error ||
                    'Saved locally. Sign in with Supabase Auth while online to broadcast to all phones.'
            );
          },
        },
      ]
    );
  };

  return (
    <SafeScreen>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.badge, { color: theme.danger }]}>MDRRMO ADMIN PORTAL</Text>
          <Text style={[styles.title, { color: theme.text }]}>Command Center</Text>
          <Text style={[styles.sessionText, { color: theme.textSubtle }]}>
            {adminSession ? `Cloud Auth: ${adminSession.email}` : 'Offline Blackout Session'}
          </Text>
        </View>
        <Pressable
          style={[
            styles.logoutBtn,
            { backgroundColor: theme.dangerBg, borderColor: theme.danger },
          ]}
          onPress={() => void handleExitAdmin()}
        >
          <Text style={[styles.logoutText, { color: theme.danger }]}>Exit</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Metrics Bento Row */}
        <View style={styles.grid}>
          <View style={[styles.statCard, { backgroundColor: theme.bentoChatBg }]}>
            <Text style={[styles.statNumber, { color: theme.bentoChatText }]}>
              {pendingUsers.length}
            </Text>
            <Text style={[styles.statLabel, { color: theme.bentoChatText }]}>Pending Sync</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.bentoVoiceBg }]}>
            <Text style={[styles.statNumber, { color: theme.bentoVoiceText }]}>
              {hitlApprovedCount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.bentoVoiceText }]}>HITL Actions</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.bentoEvacBg }]}>
            <Ionicons
              name={isSupabaseConfigured() ? 'cloud-done' : 'cloud-offline'}
              size={26}
              color={theme.bentoEvacText}
            />
            <Text style={[styles.statLabel, { color: theme.bentoEvacText }]}>
              {isSupabaseConfigured() ? 'Supabase On' : 'Local Only'}
            </Text>
          </View>
        </View>

        {/* Central SQL Sync Queue */}
        <Text style={[styles.sectionTitle, { color: theme.textSubtle }]}>
          OFFLINE CITIZEN SYNC QUEUE
        </Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          {pendingUsers.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.success }]}>
              All local citizen records are synced with the central database.
            </Text>
          ) : (
            pendingUsers.map((u) => (
              <View
                key={u.id}
                style={[styles.userRow, { borderBottomColor: theme.border }]}
              >
                <View>
                  <Text style={[styles.userName, { color: theme.text }]}>{u.fullName}</Text>
                  <Text style={[styles.userMeta, { color: theme.textSubtle }]}>
                    {u.phoneNumber} • Brgy. {u.barangay}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.pendingPill,
                    { backgroundColor: theme.warningBg, color: theme.warning },
                  ]}
                >
                  PENDING
                </Text>
              </View>
            ))
          )}

          <Pressable
            style={[styles.hitlBtn, { backgroundColor: theme.primary }]}
            disabled={syncing}
            onPress={handleHitlSyncApprove}
          >
            {syncing ? (
              <ActivityIndicator color={theme.onPrimary} size="small" />
            ) : (
              <Text style={[styles.hitlBtnText, { color: theme.onPrimary }]}>
                HITL Approve & Sync to Supabase
              </Text>
            )}
          </Pressable>
        </View>

        {/* Publish Municipal Advisory */}
        <Text style={[styles.sectionTitle, { color: theme.textSubtle }]}>
          POST MUNICIPAL ADVISORY (HITL)
        </Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={styles.sevRow}>
            {(['info', 'warning', 'critical'] as const).map((lvl) => {
              const active = severity === lvl;
              const activeBg =
                lvl === 'critical'
                  ? theme.danger
                  : lvl === 'warning'
                  ? theme.warning
                  : theme.info;
              return (
                <Pressable
                  key={lvl}
                  style={[
                    styles.sevChip,
                    {
                      backgroundColor: active ? activeBg : theme.surfaceMuted,
                      borderColor: active ? activeBg : theme.border,
                    },
                  ]}
                  onPress={() => setSeverity(lvl)}
                >
                  <Text
                    style={[
                      styles.sevText,
                      { color: active ? '#FFFFFF' : theme.textMuted },
                    ]}
                  >
                    {lvl.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            placeholder="Advisory Title (e.g., Typhoon Signal #2)"
            placeholderTextColor={theme.textSubtle}
            value={annTitle}
            onChangeText={setAnnTitle}
          />
          <TextInput
            style={[
              styles.input,
              {
                minHeight: 78,
                textAlignVertical: 'top',
                paddingTop: 12,
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            placeholder="Write official MDRRMO advisory message..."
            placeholderTextColor={theme.textSubtle}
            multiline
            value={annBody}
            onChangeText={setAnnBody}
          />
          <Pressable
            style={[styles.hitlBtn, { backgroundColor: theme.accentPurple }]}
            onPress={handlePostAnnouncement}
          >
            <Text style={[styles.hitlBtnText, { color: '#FFFFFF' }]}>
              HITL Approve & Broadcast Advisory
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  badge: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
  },
  sessionText: {
    fontSize: 11,
    marginTop: 2,
  },
  logoutBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '800',
  },
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 84,
  },
  statNumber: {
    fontSize: 26,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 6,
  },
  card: {
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '600',
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
  },
  userMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  pendingPill: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sevRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  sevChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
  sevText: {
    fontSize: 11,
    fontWeight: '800',
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    marginBottom: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  hitlBtn: {
    height: 46,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  hitlBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
});
