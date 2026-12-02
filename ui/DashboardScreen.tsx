import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useAuth } from '../core/AuthContext';
import { useSettings } from '../core/SettingsContext';
import { EmergencyQuickDial } from './EmergencyQuickDial';
import { SafeScreen } from './SafeScreen';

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

  return (
    <SafeScreen>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>
              {language === 'hil' ? 'Maayong Adlaw,' : 'Welcome back,'}
            </Text>
            <Text style={styles.userName}>{currentUser?.fullName || 'Hinigaran Resident'}</Text>
            <Text style={styles.userBarangay}>📍 Brgy. {currentUser?.barangay || 'Poblacion 1'}</Text>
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
          <Text style={styles.syncIcon}>
            {currentUser?.syncStatus === 'synced' ? '🟢' : '🟡'}
          </Text>
          <View style={styles.syncTextBox}>
            <Text style={styles.syncTitle}>
              {currentUser?.syncStatus === 'synced'
                ? 'Central Server Synchronized'
                : 'Offline Profile Stored Locally'}
            </Text>
            <Text style={styles.syncDesc}>
              {currentUser?.syncStatus === 'synced'
                ? 'Data registered with MDRRMO Hinigaran database.'
                : 'Queued to sync automatically once internet becomes available.'}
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
            <View>
              <Text style={styles.aiTitle}>Launch BuliganAI Assistant</Text>
              <Text style={styles.aiSubtitle}>100% On-Device Gemma 3n E2B Inference</Text>
            </View>
          </View>
          <Text style={styles.aiPrompt}>
            Pamangkot parte sa Bagyo, Baha, Linog, Sunog, ukon Evacuation Centers sa imo barangay.
          </Text>
        </TouchableOpacity>

        {/* Local Emergency Hotlines Component */}
        <View style={styles.section}>
          <EmergencyQuickDial />
        </View>

        {/* Quick Evacuation & Preparation Cards */}
        <Text style={styles.sectionHeader}>DISASTER PREPAREDNESS SUMMARY</Text>
        <View style={styles.grid}>
          <View style={styles.card}>
            <Text style={styles.cardIcon}>🎒</Text>
            <Text style={styles.cardTitle}>72-Hour Go-Bag</Text>
            <Text style={styles.cardDesc}>Water, ready-to-eat food, flashlight, whistle, first-aid kit.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardIcon}>🏫</Text>
            <Text style={styles.cardTitle}>Nearest Evacuation</Text>
            <Text style={styles.cardDesc}>
              {currentUser?.barangay === 'Tagda'
                ? 'Tagda Elementary Covered Court'
                : currentUser?.barangay === 'Gargato'
                ? 'Gargato Coastal Evac Center'
                : 'Hinigaran Civic Center Gym'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  container: {
    padding: 16,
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
