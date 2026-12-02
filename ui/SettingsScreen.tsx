import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeScreen } from './SafeScreen';
import { useSettings } from '../core/SettingsContext';

interface SettingsScreenProps {
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const { language, setLanguage } = useSettings();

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
          {language === 'hil' ? 'Mga Setting' : 'App Settings'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Language Selector */}
        <Text style={styles.sectionLabel}>
          {language === 'hil' ? 'PINULONGAN / LANGUAGE' : 'LANGUAGE / PINULONGAN'}
        </Text>
        <View style={styles.card}>
          <Text style={styles.cardDesc}>
            {language === 'hil'
              ? 'Pilia ang pinulongan nga gamiton ni BuliganAI bisan offline.'
              : 'Choose the language BuliganAI uses for UI and offline AI responses.'}
          </Text>
          <View style={styles.langRow}>
            <TouchableOpacity
              style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
              onPress={() => setLanguage('en')}
              accessibilityRole="button"
            >
              <Text style={[styles.langBtnText, language === 'en' && styles.langBtnTextActive]}>
                🇺🇸 English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langBtn, language === 'hil' && styles.langBtnActive]}
              onPress={() => setLanguage('hil')}
              accessibilityRole="button"
            >
              <Text style={[styles.langBtnText, language === 'hil' && styles.langBtnTextActive]}>
                🇵🇭 Hiligaynon
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* AI Safety & Governance */}
        <Text style={styles.sectionLabel}>AI SAFETY & GOVERNANCE</Text>
        <View style={styles.card}>
          <Text style={styles.bullet}>🛡️ Guardrails: Active (Blocks harmful & injection inputs)</Text>
          <Text style={styles.bullet}>🎯 Alignment: Hinigaran Disaster & Civic Safety Scope</Text>
          <Text style={styles.bullet}>🔒 Access Control: Role-based (Citizen vs MDRRMO Admin)</Text>
          <Text style={styles.bullet}>👤 Human-in-the-Loop (HITL): Required for high-risk alerts</Text>
        </View>

        {/* Offline Sync Info */}
        <Text style={styles.sectionLabel}>OFFLINE-FIRST SQL SYNC</Text>
        <View style={styles.card}>
          <Text style={styles.cardDesc}>
            All user registrations and chat logs are stored safely in on-device SQLite first. When
            internet connectivity is restored, pending records sync automatically to the central
            MDRRMO SQL database.
          </Text>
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
    gap: 10,
    marginTop: 14,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 12,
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
    fontSize: 14,
  },
  langBtnTextActive: {
    color: '#FFFFFF',
  },
  bullet: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 22,
  },
});
