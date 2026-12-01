import React from 'react';
import { View, Text, TouchableOpacity, Linking, StyleSheet, Alert } from 'react-native';
import { HINIGARAN_EMERGENCY_CONTACTS } from '../memory/hinigaranEmergencyData';

export const EmergencyQuickDial: React.FC = () => {
  const handleCall = (phone: string, agency: string) => {
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    const url = `tel:${cleanPhone}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (!supported) {
          Alert.alert('Notice', `Unable to open dialer. Hotline: ${phone}`);
        } else {
          Linking.openURL(url);
        }
      })
      .catch(() => {
        Alert.alert('Error', `Call failed for ${agency}: ${phone}`);
      });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>HINIGARAN EMERGENCY SPEED DIAL</Text>
      <View style={styles.buttonRow}>
        {HINIGARAN_EMERGENCY_CONTACTS.slice(0, 3).map((c) => (
          <TouchableOpacity
            key={c.agency}
            style={styles.dialButton}
            accessibilityRole="button"
            accessibilityLabel={`Call ${c.agency} at ${c.phone}`}
            onPress={() => handleCall(c.phone, c.agency)}
          >
            <Text style={styles.agencyName} numberOfLines={1}>
              {c.agency.includes('Disaster') ? 'MDRRMO' : c.agency.includes('Fire') ? 'BFP FIRE' : 'PNP POLICE'}
            </Text>
            <Text style={styles.phoneNumber}>{c.phone}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E293B',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  header: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dialButton: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#475569',
    alignItems: 'center',
  },
  agencyName: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  phoneNumber: {
    color: '#38BDF8',
    fontSize: 10,
    marginTop: 2,
  },
});
