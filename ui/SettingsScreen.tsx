import React, { useState } from 'react';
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
import { useSettings } from '../core/SettingsContext';
import { useAuth } from '../core/AuthContext';
import { HINIGARAN_BARANGAYS, BarangayHinigaran } from '../core/userTypes';

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const { language, setLanguage } = useSettings();
  const { currentUser, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [barangay, setBarangay] = useState<BarangayHinigaran>(
    currentUser?.barangay || 'Poblacion 1'
  );
  const [purok, setPurok] = useState(currentUser?.purok || '');
  const [newPin, setNewPin] = useState('');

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
      Alert.alert('Profile Updated', 'Your details were saved locally and queued for sync.');
    } else {
      Alert.alert('Update Error', res.error || 'Could not update profile.');
    }
  };

  return (
    <SafeScreen>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back to Dashboard"
        >
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {language === 'hil' ? 'Mga Setting' : language === 'tl' ? 'Mga Setting' : 'App Settings'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Language Selector (English / Hiligaynon / Tagalog) */}
        <Text style={styles.sectionLabel}>LANGUAGE / PINULONGAN / WIKA</Text>
        <View style={styles.card}>
          <Text style={styles.cardDesc}>
            Choose the language BuliganAI uses for UI and offline AI responses.
          </Text>
          <View style={styles.langRow}>
            <TouchableOpacity
              style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
              onPress={() => setLanguage('en')}
            >
              <Text style={[styles.langBtnText, language === 'en' && styles.langBtnTextActive]}>
                🇺🇸 English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, language === 'hil' && styles.langBtnActive]}
              onPress={() => setLanguage('hil')}
            >
              <Text style={[styles.langBtnText, language === 'hil' && styles.langBtnTextActive]}>
                🇵🇭 Hiligaynon
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, language === 'tl' && styles.langBtnActive]}
              onPress={() => setLanguage('tl')}
            >
              <Text style={[styles.langBtnText, language === 'tl' && styles.langBtnTextActive]}>
                🇵🇭 Tagalog
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Edit Account Profile */}
        <Text style={styles.sectionLabel}>EDIT ACCOUNT PROFILE</Text>
        <View style={styles.card}>
          <Text style={styles.inputLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
            placeholderTextColor="#64748B"
          />

          <Text style={styles.inputLabel}>Barangay in Hinigaran</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.barangayScroll}>
            {HINIGARAN_BARANGAYS.map((b) => (
              <TouchableOpacity
                key={b}
                style={[styles.bChip, barangay === b && styles.bChipActive]}
                onPress={() => setBarangay(b)}
              >
                <Text style={[styles.bChipText, barangay === b && styles.bChipTextActive]}>{b}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.inputLabel}>Purok / Sitio</Text>
          <TextInput
            style={styles.input}
            value={purok}
            onChangeText={setPurok}
            placeholder="Purok / Address"
            placeholderTextColor="#64748B"
          />

          <Text style={styles.inputLabel}>New 4-Digit PIN (Optional — leave blank to keep current)</Text>
          <TextInput
            style={styles.input}
            value={newPin}
            onChangeText={setNewPin}
            placeholder="••••"
            placeholderTextColor="#64748B"
            keyboardType="numeric"
            secureTextEntry
            maxLength={4}
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile}>
            <Text style={styles.saveBtnText}>💾 Save Account Changes</Text>
          </TouchableOpacity>
        </View>

        {/* AI Safety & Governance */}
        <Text style={styles.sectionLabel}>AI SAFETY & GOVERNANCE</Text>
        <View style={styles.card}>
          <Text style={styles.bullet}>🛡️ Guardrails: Active (Blocks harmful & injection inputs)</Text>
          <Text style={styles.bullet}>🎯 Alignment: Hinigaran Disaster & Civic Safety Scope</Text>
          <Text style={styles.bullet}>🔒 Access Control: Role-based (Citizen vs MDRRMO Admin)</Text>
          <Text style={styles.bullet}>👤 Human-in-the-Loop (HITL): Required for high-risk alerts</Text>
        </View>
      </ScrollView>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnText: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 8,
  },
  cardDesc: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 19,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  langBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  langBtnText: {
    color: '#94A3B8',
    fontWeight: '700',
    fontSize: 12,
  },
  langBtnTextActive: {
    color: '#FFFFFF',
  },
  inputLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#334155',
    fontSize: 14,
  },
  barangayScroll: {
    marginVertical: 4,
  },
  bChip: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  bChipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#38BDF8',
  },
  bChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  bChipTextActive: {
    color: '#FFFFFF',
  },
  saveBtn: {
    backgroundColor: '#16A34A',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  bullet: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 22,
  },
});
