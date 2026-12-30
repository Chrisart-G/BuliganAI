import React from 'react';
import { View, Text, Pressable, Linking, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HINIGARAN_EMERGENCY_CONTACTS } from '../memory/hinigaranEmergencyData';
import { useSettings } from '../core/SettingsContext';

export const EmergencyQuickDial: React.FC = () => {
  const { theme } = useSettings();

  const handleCall = (phone: string, agency: string) => {
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    const url = `tel:${cleanPhone}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (!supported) {
          Alert.alert('Emergency Hotline', `Unable to open dialer. Call: ${phone}`);
        } else {
          Linking.openURL(url);
        }
      })
      .catch(() => {
        Alert.alert('Error', `Call failed for ${agency}: ${phone}`);
      });
  };

  const getMeta = (agency: string) => {
    if (agency.includes('Disaster')) {
      return { short: 'MDRRMO', icon: 'shield-checkmark-outline' as const, tint: theme.danger };
    }
    if (agency.includes('Fire')) {
      return { short: 'BFP Fire', icon: 'flame-outline' as const, tint: '#EA580C' };
    }
    if (agency.includes('Police')) {
      return { short: 'PNP', icon: 'people-outline' as const, tint: theme.info };
    }
    return { short: 'RHU', icon: 'medkit-outline' as const, tint: theme.success };
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Ionicons name="call" size={13} color={theme.danger} />
        <Text style={[styles.header, { color: theme.textSubtle }]}>
          HINIGARAN 24/7 SPEED DIAL
        </Text>
      </View>
      <View style={styles.buttonRow}>
        {HINIGARAN_EMERGENCY_CONTACTS.map((c) => {
          const meta = getMeta(c.agency);
          return (
            <Pressable
              key={c.agency}
              style={({ pressed }) => [
                styles.dialButton,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Call ${meta.short} at ${c.phone}`}
              onPress={() => handleCall(c.phone, c.agency)}
            >
              <Ionicons name={meta.icon} size={16} color={meta.tint} />
              <Text style={[styles.agencyName, { color: theme.text }]} numberOfLines={1}>
                {meta.short}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderRadius: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },
  header: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dialButton: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 48,
  },
  agencyName: {
    fontSize: 11,
    fontWeight: '700',
  },
});
