import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeScreen } from './SafeScreen';
import { BarangayPickerModal } from './BarangayPickerModal';
import { useSettings } from '../core/SettingsContext';
import { useAuth } from '../core/AuthContext';
import { isSupabaseConfigured } from '../core/supabaseClient';
import { syncAllOfflineFirst } from '../core/syncService';
import { BarangayHinigaran } from '../core/userTypes';

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const {
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    theme,
    autoSpeakVoice,
    setAutoSpeakVoice,
  } = useSettings();
  const { currentUser, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [barangay, setBarangay] = useState<BarangayHinigaran>(
    currentUser?.barangay || 'Barangay I (Pob.)'
  );
  const [purok, setPurok] = useState(currentUser?.purok || '');
  const [newPin, setNewPin] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Invalid Name', 'Full name cannot be empty.');
      return;
    }
    if (newPin && newPin.length < 4) {
      Alert.alert('Invalid PIN', 'New PIN must be 4 digits.');
      return;
    }

    const res = await updateProfile({
      fullName: fullName.trim(),
      barangay,
      purok: purok.trim(),
      newPin: newPin.trim() || undefined,
    });

    if (res.success) {
      setNewPin('');
      Alert.alert('Profile Updated', 'Saved locally and queued for Supabase sync.');
    } else {
      Alert.alert('Update Error', res.error || 'Could not update profile.');
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await syncAllOfflineFirst();
      if (!isSupabaseConfigured()) {
        Alert.alert(
          'Offline Mode Active',
          'Supabase keys are not configured in .env yet. Your profile and data remain safely cached on-device.'
        );
      } else if (res.online) {
        Alert.alert(
          'Sync Complete!',
          `Citizens synced: ${res.syncedCitizens}\nAdvisories pulled: ${res.pulledAnnouncements}\nEvacuation centers updated: ${res.pulledCenters}`
        );
      } else {
        Alert.alert('Sync Offline', res.error || 'No internet connection. Using cached local data.');
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SafeScreen>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable
          style={[
            styles.backBtn,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back to Dashboard"
        >
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {language === 'hil' ? 'Mga Setting' : language === 'tl' ? 'Mga Setting' : 'Settings'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Appearance */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>APPEARANCE</Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {themeMode === 'dark' ? 'Dark Night Mode' : 'Light Bento Mode'}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSubtle }]}>
                Light mode is brighter outdoors; Dark saves battery at night.
              </Text>
            </View>
            <Switch
              value={themeMode === 'dark'}
              onValueChange={(val) => setThemeMode(val ? 'dark' : 'light')}
              trackColor={{ false: theme.surfaceMuted, true: theme.accentPurple }}
            />
          </View>
        </View>

        {/* Language */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>
          LANGUAGE / PINULONGAN / WIKA
        </Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={styles.langRow}>
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'hil', label: 'Hiligaynon' },
                { id: 'tl', label: 'Tagalog' },
              ] as const
            ).map((opt) => {
              const active = language === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  style={[
                    styles.langBtn,
                    {
                      backgroundColor: active ? theme.primary : theme.surfaceMuted,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setLanguage(opt.id)}
                >
                  <Text
                    style={[
                      styles.langBtnText,
                      { color: active ? theme.onPrimary : theme.textMuted },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Voice Accessibility */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>
          VOICE & ACCESSIBILITY
        </Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Auto-Speak Voice Replies
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSubtle }]}>
                Read emergency answers aloud automatically when asked via mic.
              </Text>
            </View>
            <Switch
              value={autoSpeakVoice}
              onValueChange={setAutoSpeakVoice}
              trackColor={{ false: theme.surfaceMuted, true: theme.accentPurple }}
            />
          </View>
        </View>

        {/* Supabase Central Sync */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>
          CENTRAL DATABASE SYNC (SUPABASE)
        </Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.rowSub, { color: theme.textMuted, marginBottom: 10 }]}>
            {isSupabaseConfigured()
              ? 'Connected to Supabase central SQL. Syncs when online; works 100% offline otherwise.'
              : 'Not configured yet. Add EXPO_PUBLIC_SUPABASE_URL & KEY to .env to enable cloud sync.'}
          </Text>
          <Pressable
            style={[styles.syncBtn, { backgroundColor: theme.bentoVoiceBg }]}
            onPress={() => void handleSyncNow()}
            disabled={syncing}
          >
            {syncing ? (
              <ActivityIndicator size="small" color={theme.bentoVoiceText} />
            ) : (
              <>
                <Ionicons name="sync-outline" size={16} color={theme.bentoVoiceText} />
                <Text style={[styles.syncBtnText, { color: theme.bentoVoiceText }]}>
                  Sync Now with MDRRMO Central DB
                </Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Account Profile */}
        <Text style={[styles.sectionLabel, { color: theme.textSubtle }]}>
          EDIT ACCOUNT PROFILE
        </Text>
        <View
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.inputLabel, { color: theme.textSubtle }]}>Full Name</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
            placeholderTextColor={theme.textSubtle}
          />

          <Text style={[styles.inputLabel, { color: theme.textSubtle }]}>
            Barangay in Hinigaran (24 Official Barangays)
          </Text>
          <Pressable
            style={[
              styles.pickerBtn,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}
            onPress={() => setPickerVisible(true)}
          >
            <Text style={[styles.pickerText, { color: theme.text }]}>Brgy. {barangay}</Text>
            <Ionicons name="chevron-down" size={18} color={theme.textSubtle} />
          </Pressable>

          <Text style={[styles.inputLabel, { color: theme.textSubtle }]}>Purok / Sitio</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            value={purok}
            onChangeText={setPurok}
            placeholder="Purok / Address"
            placeholderTextColor={theme.textSubtle}
          />

          <Text style={[styles.inputLabel, { color: theme.textSubtle }]}>
            New 4-Digit PIN (Optional)
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            value={newPin}
            onChangeText={setNewPin}
            placeholder="••••"
            placeholderTextColor={theme.textSubtle}
            keyboardType="numeric"
            secureTextEntry
            maxLength={4}
          />

          <Pressable
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            onPress={() => void handleSaveProfile()}
          >
            <Text style={[styles.saveBtnText, { color: theme.onPrimary }]}>
              Save Account Changes
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <BarangayPickerModal
        visible={pickerVisible}
        selected={barangay}
        onSelect={setBarangay}
        onClose={() => setPickerVisible(false)}
      />
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '900',
  },
  container: {
    padding: 16,
    paddingBottom: 34,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
  langBtnText: {
    fontWeight: '700',
    fontSize: 13,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 999,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
  },
  pickerText: {
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    borderRadius: 999,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
  },
  saveBtnText: {
    fontWeight: '800',
    fontSize: 14,
  },
});
