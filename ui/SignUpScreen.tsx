import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuth } from '../core/AuthContext';
import { HINIGARAN_BARANGAYS, BarangayHinigaran } from '../core/userTypes';
import { SafeScreen } from './SafeScreen';

interface SignUpScreenProps {
  onNavigateToLogin: () => void;
  onSignUpSuccess: () => void;
}

export const SignUpScreen: React.FC<SignUpScreenProps> = ({
  onNavigateToLogin,
  onSignUpSuccess,
}) => {
  const { signUp, isLoading } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [purok, setPurok] = useState('');
  const [selectedBarangay, setSelectedBarangay] = useState<BarangayHinigaran>('Poblacion 1');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const handleRegister = async () => {
    if (!fullName.trim() || !phone.trim() || pin.length < 4) {
      Alert.alert('Incomplete Form', 'Please fill in your name, contact phone, and 4-digit PIN.');
      return;
    }

    if (pin !== confirmPin) {
      Alert.alert('PIN Mismatch', 'The 4-digit PINs do not match.');
      return;
    }

    const res = await signUp(fullName.trim(), phone.trim(), selectedBarangay, pin, purok.trim());
    if (res.success) {
      Alert.alert(
        'Offline Profile Created!',
        'Your profile is saved locally in BuliganAI SQLite. It will automatically queue for central sync when an internet connection becomes available.'
      );
      onSignUpSuccess();
    } else {
      Alert.alert('Registration Error', res.error || 'Failed to create profile.');
    }
  };

  return (
    <SafeScreen>
      <KeyboardAvoidingView
        style={styles.scroll}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={onNavigateToLogin}
            accessibilityRole="button"
            accessibilityLabel="Back to Login"
          >
            <Text style={styles.backButtonText}>← Back to Login</Text>
          </TouchableOpacity>

          <View style={styles.headerBox}>
            <Text style={styles.title}>Citizen Registration</Text>
            <Text style={styles.subtitle}>
              Save your emergency info locally on this device. Zero internet needed.
            </Text>
          </View>

      <View style={styles.card}>
        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Juan Dela Cruz"
          placeholderTextColor="#64748B"
          value={fullName}
          onChangeText={setFullName}
        />

        <Text style={styles.label}>Mobile Phone Number (Primary ID)</Text>
        <TextInput
          style={styles.input}
          placeholder="09XX-XXX-XXXX"
          placeholderTextColor="#64748B"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={styles.label}>Select Your Barangay in Hinigaran</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.barangayScroll}>
          {HINIGARAN_BARANGAYS.map((b) => (
            <TouchableOpacity
              key={b}
              style={[styles.bChip, selectedBarangay === b && styles.bChipActive]}
              onPress={() => setSelectedBarangay(b)}
            >
              <Text style={[styles.bChipText, selectedBarangay === b && styles.bChipTextActive]}>
                {b}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Purok / Sitio (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Purok Pag-asa"
          placeholderTextColor="#64748B"
          value={purok}
          onChangeText={setPurok}
        />

        <View style={styles.pinRow}>
          <View style={styles.pinCol}>
            <Text style={styles.label}>4-Digit PIN</Text>
            <TextInput
              style={styles.input}
              placeholder="••••"
              placeholderTextColor="#64748B"
              keyboardType="numeric"
              secureTextEntry
              maxLength={4}
              value={pin}
              onChangeText={setPin}
            />
          </View>
          <View style={styles.pinCol}>
            <Text style={styles.label}>Confirm PIN</Text>
            <TextInput
              style={styles.input}
              placeholder="••••"
              placeholderTextColor="#64748B"
              keyboardType="numeric"
              secureTextEntry
              maxLength={4}
              value={confirmPin}
              onChangeText={setConfirmPin}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={handleRegister}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Complete Offline Registration</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.switchButton} onPress={onNavigateToLogin}>
          <Text style={styles.switchText}>
            May account na? <Text style={styles.switchHighlight}>Log in diri</Text>
          </Text>
        </TouchableOpacity>
      </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  container: {
    padding: 20,
    paddingBottom: 32,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 14,
  },
  backButtonText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
  },
  headerBox: {
    marginBottom: 20,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  label: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 14,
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
    paddingHorizontal: 12,
    paddingVertical: 8,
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
  pinRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pinCol: {
    flex: 1,
  },
  button: {
    backgroundColor: '#16A34A',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  switchButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  switchText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  switchHighlight: {
    color: '#38BDF8',
    fontWeight: '700',
  },
});
