import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useAuth } from '../core/AuthContext';
import { useSettings } from '../core/SettingsContext';
import { EmergencyQuickDial } from './EmergencyQuickDial';
import { SafeScreen } from './SafeScreen';
import { Announcement, listAnnouncements } from '../memory/announcementRepository';
import { HINIGARAN_EVACUATION_CENTERS } from '../memory/hinigaranEmergencyData';

interface DashboardScreenProps {
  onOpenChat: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onOpenChat,
  onOpenSettings,
  onLogout,
}) => {
  const { currentUser } = useAuth();
  const { language } = useSettings();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    listAnnouncements()
      .then(setAnnouncements)
      .catch(() => setAnnouncements([]));
  }, []);

  const userEvacCenter =
    HINIGARAN_EVACUATION_CENTERS.find(
      (ec) => ec.barangay.toLowerCase() === (currentUser?.barangay || '').toLowerCase()
    ) || HINIGARAN_EVACUATION_CENTERS[0];

  return (
    <SafeScreen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>
              {language === 'hil'
                ? 'Maayong Adlaw,'
                : language === 'tl'
                ? 'Magandang Araw,'
                : 'Welcome back,'}
            </Text>
            <Text style={styles.userName}>{currentUser?.fullName || 'Hinigaran Resident'}</Text>
            <Text style={styles.userBarangay}>
              📍 Brgy. {currentUser?.barangay || 'Poblacion 1'}
              {currentUser?.purok ? ` • ${currentUser.purok}` : ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={onOpenSettings}
              accessibilityRole="button"
              accessibilityLabel="Open Settings"
            >
              <Text style={styles.settingsText}>⚙️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sync Status Banner */}
        <View
          style={[
            styles.syncBanner,
            currentUser?.syncStatus === 'synced' ? styles.syncBannerOk : styles.syncBannerPending,
          ]}
        >
          <Text style={styles.syncIcon}>{currentUser?.syncStatus === 'synced' ? '🟢' : '🟡'}</Text>
          <View style={styles.syncTextBox}>
            <Text style={styles.syncTitle}>
              {currentUser?.syncStatus === 'synced'
                ? 'Central Server Synchronized'
                : 'Offline Profile Stored Locally'}
            </Text>
            <Text style={styles.syncDesc}>
              {currentUser?.syncStatus === 'synced'
                ? 'Registered with MDRRMO Hinigaran database.'
                : 'Queued to sync automatically once internet is available.'}
            </Text>
          </View>
        </View>

        {/* Primary Action Button: Launch Offline AI Assistant */}
        <TouchableOpacity
          style={styles.aiButton}
          onPress={onOpenChat}
          accessibilityRole="button"
          accessibilityLabel="Open BuliganAI Assistant"
        >
          <View style={styles.aiButtonHeader}>
            <Text style={styles.aiIcon}>🤖</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.aiTitle}>Launch BuliganAI Assistant</Text>
              <Text style={styles.aiSubtitle}>100% On-Device Qwen2.5 / Gemma 3n Inference</Text>
            </View>
          </View>
          <Text style={styles.aiPrompt}>
            {language === 'hil'
              ? 'Pamangkot parte sa Bagyo, Baha, Linog, Sunog, First Aid, ukon Evacuation Centers sa imo barangay.'
              : language === 'tl'
              ? 'Magtanong tungkol sa Bagyo, Baha, Lindol, Sunog, First Aid, o Evacuation Centers sa iyong barangay.'
              : 'Ask about Typhoons, Floods, Earthquakes, Fires, First Aid, or Evacuation Centers in your barangay.'}
          </Text>
        </TouchableOpacity>

        {/* Municipal Announcements Section (Admin Posts Here) */}
        <Text style={styles.sectionHeader}>📢 HINIGARAN ANNOUNCEMENTS & ADVISORIES</Text>
        {announcements.map((ann) => (
          <View
            key={ann.id}
            style={[
              styles.annCard,
              ann.severity === 'critical'
                ? styles.annCritical
                : ann.severity === 'warning'
                ? styles.annWarning
                : styles.annInfo,
            ]}
          >
            <Text style={styles.annTitle}>{ann.title}</Text>
            <Text style={styles.annBody}>{ann.body}</Text>
            <Text style={styles.annMeta}>
              {ann.author} • {new Date(ann.created_at).toLocaleDateString()}
            </Text>
          </View>
        ))}

        {/* Local Emergency Hotlines Component */}
        <View style={styles.section}>
          <EmergencyQuickDial />
        </View>

        {/* Hinigaran Disaster Preparedness Tips */}
        <Text style={styles.sectionHeader}>HINIGARAN DISASTER PREPAREDNESS GUIDE</Text>
        <View style={styles.grid}>
          <View style={styles.card}>
            <Text style={styles.cardIcon}>🏫</Text>
            <Text style={styles.cardTitle}>Your Evacuation Center</Text>
            <Text style={styles.cardDesc}>
              {userEvacCenter.facilityName} ({userEvacCenter.locationDetails})
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardIcon}>🎒</Text>
            <Text style={styles.cardTitle}>72-Hour Go-Bag</Text>
            <Text style={styles.cardDesc}>
              3 days water, canned food, flashlight, whistle, meds, waterproof IDs.
            </Text>
          </View>
        </View>

        <View style={[styles.grid, { marginTop: 10 }]}>
          <View style={styles.card}>
            <Text style={styles.cardIcon}>🌊</Text>
            <Text style={styles.cardTitle}>Coastal Surge Alert</Text>
            <Text style={styles.cardDesc}>
              Gargato, Miranda, Bocana, Calapi & Tuguis: evacuate inland early during typhoons.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardIcon}>💧</Text>
            <Text style={styles.cardTitle}>Safe Water Offline</Text>
            <Text style={styles.cardDesc}>
              Boil drinking water 1–3 mins or use 2 drops unscented bleach per liter (wait 30m).
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  greeting: {
    color: '#94A3B8',
    fontSize: 13,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  userBarangay: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  settingsBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsText: {
    fontSize: 14,
  },
  logoutBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '700',
  },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  syncBannerOk: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#10B981',
  },
  syncBannerPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: '#F59E0B',
  },
  syncIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  syncTextBox: {
    flex: 1,
  },
  syncTitle: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  syncDesc: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  aiButton: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#2563EB',
    marginBottom: 16,
  },
  aiButtonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  aiIcon: {
    fontSize: 28,
    marginRight: 10,
  },
  aiTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  aiSubtitle: {
    color: '#60A5FA',
    fontSize: 11,
    fontWeight: '600',
  },
  aiPrompt: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  annCard: {
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    marginBottom: 10,
  },
  annCritical: {
    borderLeftColor: '#EF4444',
  },
  annWarning: {
    borderLeftColor: '#F59E0B',
  },
  annInfo: {
    borderLeftColor: '#38BDF8',
  },
  annTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
  },
  annBody: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  annMeta: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 6,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardIcon: {
    fontSize: 20,
    marginBottom: 6,
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
  cardDesc: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
});
