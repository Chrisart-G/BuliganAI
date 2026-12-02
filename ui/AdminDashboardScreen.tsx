import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeScreen } from './SafeScreen';
import { getPendingSyncUsers, markUserSynced } from '../core/userAuth';
import { UserProfile } from '../core/userTypes';
import { addAnnouncement } from '../memory/announcementRepository';

interface AdminDashboardScreenProps {
  onLogout: () => void;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({ onLogout }) => {
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [hitlApprovedCount, setHitlApprovedCount] = useState(0);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const loadPending = async () => {
    try {
      const users = await getPendingSyncUsers();
      setPendingUsers(users);
    } catch {
      setPendingUsers([]);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleHitlSyncApprove = () => {
    Alert.alert(
      '👤 Human-in-the-Loop (HITL) Confirmation',
      `Approve syncing ${pendingUsers.length} offline citizen record(s) to the central MDRRMO SQL database?`,
      [
        { text: 'Reject', style: 'cancel' },
        {
          text: 'Approve & Sync',
          onPress: async () => {
            for (const u of pendingUsers) {
              await markUserSynced(u.id);
            }
            setHitlApprovedCount((c) => c + 1);
            await loadPending();
            Alert.alert('Synced', 'Pending offline records marked as synced to central SQL.');
          },
        },
      ]
    );
  };

  const handlePostAnnouncement = () => {
    if (!annTitle.trim() || !annBody.trim()) {
      Alert.alert('Incomplete', 'Please enter both an announcement title and message.');
      return;
    }
    Alert.alert(
      '👤 HITL Advisory Confirmation',
      `Publish "${annTitle.trim()}" to the Citizen Dashboard?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve & Publish',
          onPress: async () => {
            await addAnnouncement(annTitle.trim(), annBody.trim(), 'warning', 'MDRRMO Admin');
            setAnnTitle('');
            setAnnBody('');
            setHitlApprovedCount((c) => c + 1);
            Alert.alert('Published', 'Announcement is now live on the Citizen Dashboard.');
          },
        },
      ]
    );
  };

  return (
    <SafeScreen>
      <View style={styles.header}>
        <View>
          <Text style={styles.badge}>🔒 MDRRMO ADMIN PORTAL</Text>
          <Text style={styles.title}>Admin Dashboard</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Exit Admin</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Metrics Row */}
        <View style={styles.grid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{pendingUsers.length}</Text>
            <Text style={styles.statLabel}>Pending SQL Sync</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{hitlApprovedCount}</Text>
            <Text style={styles.statLabel}>HITL Approvals</Text>
          </View>
        </View>

        {/* Central SQL Sync Queue */}
        <Text style={styles.sectionTitle}>OFFLINE CITIZEN SYNC QUEUE</Text>
        <View style={styles.card}>
          {pendingUsers.length === 0 ? (
            <Text style={styles.emptyText}>
              ✅ All registered citizens are synced with the central SQL database.
            </Text>
          ) : (
            pendingUsers.map((u) => (
              <View key={u.id} style={styles.userRow}>
                <View>
                  <Text style={styles.userName}>{u.fullName}</Text>
                  <Text style={styles.userMeta}>
                    {u.phoneNumber} • Brgy. {u.barangay}
                  </Text>
                </View>
                <Text style={styles.pendingPill}>PENDING</Text>
              </View>
            ))
          )}

          <TouchableOpacity
            style={[styles.hitlBtn, pendingUsers.length === 0 && styles.hitlBtnDisabled]}
            disabled={pendingUsers.length === 0}
            onPress={handleHitlSyncApprove}
          >
            <Text style={styles.hitlBtnText}>
              👤 HITL Approve & Sync to Central SQL
            </Text>
          </TouchableOpacity>
        </View>

        {/* Post Municipal Announcement (HITL) */}
        <Text style={styles.sectionTitle}>📢 POST MUNICIPAL ANNOUNCEMENT (HITL)</Text>
        <View style={styles.card}>
          <TextInput
            style={styles.input}
            placeholder="Advisory Title (e.g., Typhoon Signal #2)"
            placeholderTextColor="#64748B"
            value={annTitle}
            onChangeText={setAnnTitle}
          />
          <TextInput
            style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
            placeholder="Write official MDRRMO advisory message..."
            placeholderTextColor="#64748B"
            multiline
            value={annBody}
            onChangeText={setAnnBody}
          />
          <TouchableOpacity style={styles.hitlBtn} onPress={handlePostAnnouncement}>
            <Text style={styles.hitlBtnText}>📢 HITL Approve & Post Advisory</Text>
          </TouchableOpacity>
        </View>

        {/* AI Safety Governance Panel */}
        <Text style={styles.sectionTitle}>AI SAFETY & GUARDRAILS STATUS</Text>
        <View style={styles.card}>
          <Text style={styles.safetyItem}>🟢 Input/Output Guardrails: ENFORCED</Text>
          <Text style={styles.safetyItem}>🟢 Medical/Legal Boundary Alignment: ENFORCED</Text>
          <Text style={styles.safetyItem}>🟢 Role-Based Access Control (RBAC): ACTIVE</Text>
          <Text style={styles.safetyItem}>🟢 Human-in-the-Loop (HITL) Gate: REQUIRED</Text>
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
    borderBottomColor: '#1E293B',
  },
  badge: {
    color: '#F87171',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  logoutBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  logoutText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '700',
  },
  container: {
    padding: 16,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  statNumber: {
    color: '#38BDF8',
    fontSize: 28,
    fontWeight: '900',
  },
  statLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 6,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 14,
  },
  emptyText: {
    color: '#34D399',
    fontSize: 13,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  userName: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
  },
  userMeta: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  pendingPill: {
    color: '#FBBF24',
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  hitlBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 14,
  },
  hitlBtnDisabled: {
    backgroundColor: '#334155',
    opacity: 0.6,
  },
  hitlBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  safetyItem: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 24,
  },
  input: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
    fontSize: 13,
  },
});
