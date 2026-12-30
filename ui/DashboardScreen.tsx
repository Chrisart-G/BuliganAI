import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../core/AuthContext';
import { useSettings } from '../core/SettingsContext';
import { isSupabaseConfigured } from '../core/supabaseClient';
import { syncAllOfflineFirst } from '../core/syncService';
import { EmergencyQuickDial } from './EmergencyQuickDial';
import { SafeScreen } from './SafeScreen';
import { HazardType } from './HazardSelector';
import { Announcement, listAnnouncements } from '../memory/announcementRepository';
import { HINIGARAN_EVACUATION_CENTERS } from '../memory/hinigaranEmergencyData';

interface DashboardScreenProps {
  onOpenChat: (opts?: {
    initialHazard?: HazardType;
    autoStartVoice?: boolean;
    initialPrompt?: string;
  }) => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onOpenChat,
  onOpenSettings,
  onLogout,
}) => {
  const { currentUser } = useAuth();
  const { language, theme } = useSettings();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);

  const loadLocalAdvisories = useCallback(async () => {
    try {
      const items = await listAnnouncements();
      setAnnouncements(items);
    } catch {
      setAnnouncements([]);
    }
  }, []);

  useEffect(() => {
    void loadLocalAdvisories();
  }, [loadLocalAdvisories]);

  const handleManualSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await syncAllOfflineFirst();
      await loadLocalAdvisories();
      if (!isSupabaseConfigured()) {
        setSyncNote('Offline mode (Supabase not configured)');
      } else if (res.online) {
        setSyncNote(`Synced ${res.pulledAnnouncements} advisories`);
      } else {
        setSyncNote('No connection — showing cached data');
      }
    } finally {
      setSyncing(false);
    }
  };

  const userBarangay = currentUser?.barangay || 'Barangay I (Pob.)';
  const userEvacCenter =
    HINIGARAN_EVACUATION_CENTERS.find(
      (ec) => ec.barangay.toLowerCase() === userBarangay.toLowerCase()
    ) || HINIGARAN_EVACUATION_CENTERS[3];

  const firstName = (currentUser?.fullName || 'Resident').split(' ')[0];

  const greetingText =
    language === 'hil'
      ? `Maayong adlaw, ${firstName}`
      : language === 'tl'
      ? `Magandang araw, ${firstName}`
      : `Hi, ${firstName}!`;

  const subGreeting =
    language === 'hil'
      ? 'Paano ako makabulig sa imo subong?'
      : language === 'tl'
      ? 'Paano ako makatutulong sa iyo ngayon?'
      : 'How can BuliganAI keep you safe today?';

  return (
    <SafeScreen>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting Header (Arobix + PulseAI style) */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.brandBadge, { backgroundColor: theme.bentoVoiceBg }]}>
              <Ionicons name="shield-checkmark" size={20} color={theme.bentoVoiceText} />
            </View>
            <View
              style={[
                styles.locationChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Ionicons name="location-outline" size={13} color={theme.accentPurple} />
              <Text style={[styles.locationChipText, { color: theme.text }]} numberOfLines={1}>
                Brgy. {userBarangay}
              </Text>
            </View>
          </View>

          <View style={styles.topActions}>
            <Pressable
              style={[
                styles.iconCircle,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={onOpenSettings}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open Settings"
            >
              <Ionicons name="settings-outline" size={20} color={theme.text} />
            </Pressable>
            <Pressable
              style={[
                styles.iconCircle,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={onLogout}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Log Out"
            >
              <Ionicons name="log-out-outline" size={20} color={theme.danger} />
            </Pressable>
          </View>
        </View>

        <View style={styles.greetingBlock}>
          <Text style={[styles.greetingTitle, { color: theme.text }]}>{greetingText}</Text>
          <Text style={[styles.greetingSub, { color: theme.textMuted }]}>{subGreeting}</Text>
        </View>

        {/* Quick Action Pill Row (Arobix style) */}
        <View style={styles.quickPillRow}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryPillCta,
              { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
            ]}
            onPress={() => onOpenChat({ initialHazard: 'all' })}
            accessibilityRole="button"
            accessibilityLabel="Start new emergency chat"
          >
            <Ionicons name="chatbubble-ellipses" size={17} color={theme.onPrimary} />
            <Text style={[styles.primaryPillText, { color: theme.onPrimary }]}>
              Start New Chat
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.syncIconPill,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={handleManualSync}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Sync advisories with MDRRMO central database"
          >
            {syncing ? (
              <ActivityIndicator size="small" color={theme.accentPurple} />
            ) : (
              <Ionicons
                name={isSupabaseConfigured() ? 'sync-outline' : 'cloud-offline-outline'}
                size={19}
                color={theme.text}
              />
            )}
          </Pressable>
        </View>

        {syncNote && (
          <Text style={[styles.syncNoteText, { color: theme.textSubtle }]}>{syncNote}</Text>
        )}

        {/* Asymmetric Bento Hero Row (PulseAI style) */}
        <View style={styles.heroBentoRow}>
          {/* Left Tall Card: Speak to BuliganAI */}
          <Pressable
            style={({ pressed }) => [
              styles.voiceHeroCard,
              { backgroundColor: theme.bentoVoiceBg, opacity: pressed ? 0.9 : 1 },
            ]}
            onPress={() => onOpenChat({ autoStartVoice: true })}
            accessibilityRole="button"
            accessibilityLabel="Talk to BuliganAI using offline voice"
          >
            <View style={styles.heroIconCircle}>
              <Ionicons name="mic" size={24} color={theme.bentoVoiceText} />
            </View>
            <View>
              <Text style={[styles.voiceHeroTitle, { color: theme.bentoVoiceText }]}>
                Talk with BuliganAI
              </Text>
              <Text style={[styles.voiceHeroSub, { color: theme.bentoVoiceText }]}>
                Hands-free offline voice chat
              </Text>
            </View>
          </Pressable>

          {/* Right Stacked Column */}
          <View style={styles.heroRightCol}>
            <Pressable
              style={({ pressed }) => [
                styles.heroSmallCard,
                { backgroundColor: theme.bentoChatBg, opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={() => onOpenChat({ initialHazard: 'all' })}
              accessibilityRole="button"
              accessibilityLabel="Open emergency chat assistant"
            >
              <View style={styles.heroSmallIcon}>
                <Ionicons name="sparkles" size={18} color={theme.bentoChatText} />
              </View>
              <Text style={[styles.heroSmallTitle, { color: theme.bentoChatText }]}>
                First Aid & Guide
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.heroSmallCard,
                { backgroundColor: theme.bentoSosBg, opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
              accessibilityRole="button"
              accessibilityLabel="Jump to SOS emergency speed dial"
            >
              <View style={[styles.heroSmallIcon, { backgroundColor: 'rgba(239,68,68,0.22)' }]}>
                <Ionicons name="call" size={18} color="#FCA5A5" />
              </View>
              <Text style={[styles.heroSmallTitle, { color: theme.bentoSosText }]}>
                SOS Hotlines
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 2x2 Pastel Bento Hazard Grid (Arobix style) */}
        <Text style={[styles.sectionTitle, { color: theme.textSubtle }]}>
          QUICK HAZARD GUIDES
        </Text>
        <View style={styles.bentoGridRow}>
          <Pressable
            style={[styles.bentoTile, { backgroundColor: theme.bentoTyphoonBg }]}
            onPress={() => onOpenChat({ initialHazard: 'typhoon' })}
            accessibilityRole="button"
            accessibilityLabel="Typhoon and flood guide"
          >
            <View style={styles.tileIconBox}>
              <Ionicons name="thunderstorm" size={20} color={theme.bentoTyphoonText} />
            </View>
            <Text style={[styles.tileTitle, { color: theme.bentoTyphoonText }]}>
              Typhoon & Flood
            </Text>
            <Text style={[styles.tileDesc, { color: theme.bentoTyphoonText }]}>
              Bagyo, storm surge & safe evacuation
            </Text>
          </Pressable>

          <Pressable
            style={[styles.bentoTile, { backgroundColor: theme.bentoQuakeBg }]}
            onPress={() => onOpenChat({ initialHazard: 'earthquake' })}
            accessibilityRole="button"
            accessibilityLabel="Earthquake and landslide guide"
          >
            <View style={styles.tileIconBox}>
              <Ionicons name="pulse" size={20} color={theme.bentoQuakeText} />
            </View>
            <Text style={[styles.tileTitle, { color: theme.bentoQuakeText }]}>
              Quake & Landslide
            </Text>
            <Text style={[styles.tileDesc, { color: theme.bentoQuakeText }]}>
              Drop, cover, hold & debris safety
            </Text>
          </Pressable>
        </View>

        <View style={[styles.bentoGridRow, { marginTop: 12 }]}>
          <Pressable
            style={[styles.bentoTile, { backgroundColor: theme.bentoFireBg }]}
            onPress={() => onOpenChat({ initialHazard: 'fire' })}
            accessibilityRole="button"
            accessibilityLabel="Fire and burn first aid guide"
          >
            <View style={styles.tileIconBox}>
              <Ionicons name="flame" size={20} color={theme.bentoFireText} />
            </View>
            <Text style={[styles.tileTitle, { color: theme.bentoFireText }]}>
              Fire & First Aid
            </Text>
            <Text style={[styles.tileDesc, { color: theme.bentoFireText }]}>
              Burns, smoke escape & bleeding
            </Text>
          </Pressable>

          <Pressable
            style={[styles.bentoTile, { backgroundColor: theme.bentoEvacBg }]}
            onPress={() =>
              onOpenChat({
                initialHazard: 'all',
                initialPrompt: `Where is the evacuation center in ${userBarangay}?`,
              })
            }
            accessibilityRole="button"
            accessibilityLabel="My barangay evacuation center"
          >
            <View style={styles.tileIconBox}>
              <Ionicons name="home" size={20} color={theme.bentoEvacText} />
            </View>
            <Text style={[styles.tileTitle, { color: theme.bentoEvacText }]}>
              My Evac Center
            </Text>
            <Text style={[styles.tileDesc, { color: theme.bentoEvacText }]} numberOfLines={2}>
              {userEvacCenter.facilityName}
            </Text>
          </Pressable>
        </View>

        {/* Official Advisories Pill List (PulseAI Recent style) */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.textSubtle, marginTop: 0 }]}>
            HINIGARAN ADVISORIES
          </Text>
          <Pressable onPress={handleManualSync} hitSlop={8}>
            <Text style={[styles.sectionAction, { color: theme.accentPurple }]}>
              {syncing ? 'Syncing...' : 'Refresh'}
            </Text>
          </Pressable>
        </View>

        {announcements.slice(0, 4).map((ann) => {
          const isCritical = ann.severity === 'critical';
          const isWarning = ann.severity === 'warning';
          const badgeBg = isCritical
            ? theme.dangerBg
            : isWarning
            ? theme.warningBg
            : theme.infoBg;
          const badgeColor = isCritical
            ? theme.danger
            : isWarning
            ? theme.warning
            : theme.info;
          const iconName: keyof typeof Ionicons.glyphMap = isCritical
            ? 'alert-circle'
            : isWarning
            ? 'warning'
            : 'information-circle';

          return (
            <View
              key={ann.id}
              style={[
                styles.advisoryPill,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={[styles.advisoryIconCircle, { backgroundColor: badgeBg }]}>
                <Ionicons name={iconName} size={18} color={badgeColor} />
              </View>
              <View style={styles.advisoryBody}>
                <Text style={[styles.advisoryTitle, { color: theme.text }]} numberOfLines={1}>
                  {ann.title}
                </Text>
                <Text style={[styles.advisoryDesc, { color: theme.textMuted }]} numberOfLines={2}>
                  {ann.body}
                </Text>
                <Text style={[styles.advisoryMeta, { color: theme.textSubtle }]}>
                  {ann.author} • {new Date(ann.created_at).toLocaleDateString()}
                </Text>
              </View>
            </View>
          );
        })}

        {/* 24/7 Speed Dial Hotlines */}
        <View style={styles.dialSection}>
          <EmergencyQuickDial />
        </View>
      </ScrollView>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingBottom: 30,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 180,
  },
  locationChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingBlock: {
    marginBottom: 16,
  },
  greetingTitle: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  greetingSub: {
    fontSize: 14,
    marginTop: 3,
  },
  quickPillRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  primaryPillCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 999,
  },
  primaryPillText: {
    fontSize: 14,
    fontWeight: '800',
  },
  syncIconPill: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncNoteText: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 10,
    marginLeft: 4,
  },
  heroBentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
    marginBottom: 20,
  },
  voiceHeroCard: {
    flex: 1.05,
    borderRadius: 24,
    padding: 16,
    minHeight: 168,
    justifyContent: 'space-between',
  },
  heroIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceHeroTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  voiceHeroSub: {
    fontSize: 12,
    opacity: 0.8,
    marginTop: 3,
  },
  heroRightCol: {
    flex: 1,
    gap: 12,
  },
  heroSmallCard: {
    flex: 1,
    borderRadius: 22,
    padding: 14,
    justifyContent: 'space-between',
    minHeight: 78,
  },
  heroSmallIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSmallTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '700',
  },
  bentoGridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  bentoTile: {
    flex: 1,
    borderRadius: 22,
    padding: 14,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  tileIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  tileDesc: {
    fontSize: 11,
    opacity: 0.8,
    marginTop: 2,
    lineHeight: 15,
  },
  advisoryPill: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 13,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    marginBottom: 10,
  },
  advisoryIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  advisoryBody: {
    flex: 1,
  },
  advisoryTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  advisoryDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  advisoryMeta: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 5,
  },
  dialSection: {
    marginTop: 14,
  },
});
