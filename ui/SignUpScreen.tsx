import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../core/AuthContext';
import { useSettings } from '../core/SettingsContext';
import { BarangayHinigaran } from '../core/userTypes';
import { SafeScreen } from './SafeScreen';
import { BarangayPickerModal } from './BarangayPickerModal';

interface SignUpScreenProps {
  onNavigateToLogin: () => void;
  onSignUpSuccess: () => void;
}

export const SignUpScreen: React.FC<SignUpScreenProps> = ({
  onNavigateToLogin,
  onSignUpSuccess,
}) => {
  const { signUp, isLoading } = useAuth();
  const { theme } = useSettings();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [purok, setPurok] = useState('');
  const [selectedBarangay, setSelectedBarangay] =
    useState<BarangayHinigaran>('Barangay I (Pob.)');
  const [pickerVisible, setPickerVisible] = useState(false);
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
        'Your profile is saved locally in BuliganAI SQLite and queued to sync automatically with MDRRMO Hinigaran once internet is available.'
      );
      onSignUpSuccess();
    } else {
      Alert.alert('Registration Error', res.error || 'Failed to create profile.');
    }
  };

  return (
    <SafeScreen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            style={[
              styles.backCircle,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={onNavigateToLogin}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Back to Login"
          >
            <Ionicons name="chevron-back" size={22} color={theme.text} />
          </Pressable>

          <View style={styles.headerBox}>
            <Text style={[styles.title, { color: theme.text }]}>Create Citizen Profile</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Stored 100% locally on your phone. Zero internet required to register.
            </Text>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.label, { color: theme.textSubtle }]}>Full Name</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              ]}
            >
              <Ionicons name="person-outline" size={18} color={theme.textSubtle} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Juan Dela Cruz"
                placeholderTextColor={theme.textSubtle}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <Text style={[styles.label, { color: theme.textSubtle }]}>
              Mobile Phone Number (Primary ID)
            </Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              ]}
            >
              <Ionicons name="call-outline" size={18} color={theme.textSubtle} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="09XX-XXX-XXXX"
                placeholderTextColor={theme.textSubtle}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>

            <Text style={[styles.label, { color: theme.textSubtle }]}>
              Barangay in Hinigaran (24 Official Barangays)
            </Text>
            <Pressable
              style={[
                styles.pickerBtn,
                { backgroundColor: theme.bentoVoiceBg, borderColor: theme.border },
              ]}
              onPress={() => setPickerVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Choose Barangay in Hinigaran"
            >
              <View style={styles.pickerLeft}>
                <Ionicons name="location" size={18} color={theme.bentoVoiceText} />
                <Text style={[styles.pickerText, { color: theme.bentoVoiceText }]}>
                  Brgy. {selectedBarangay}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={theme.bentoVoiceText} />
            </Pressable>

            <Text style={[styles.label, { color: theme.textSubtle }]}>Purok / Sitio (Optional)</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              ]}
            >
              <Ionicons name="home-outline" size={18} color={theme.textSubtle} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Purok Pag-asa"
                placeholderTextColor={theme.textSubtle}
                value={purok}
                onChangeText={setPurok}
              />
            </View>

            <View style={styles.pinRow}>
              <View style={styles.pinCol}>
                <Text style={[styles.label, { color: theme.textSubtle }]}>4-Digit PIN</Text>
                <View
                  style={[
                    styles.inputWrap,
                    { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                  ]}
                >
                  <TextInput
                    style={[styles.input, { color: theme.text, letterSpacing: 4 }]}
                    placeholder="••••"
                    placeholderTextColor={theme.textSubtle}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                    value={pin}
                    onChangeText={setPin}
                  />
                </View>
              </View>
              <View style={styles.pinCol}>
                <Text style={[styles.label, { color: theme.textSubtle }]}>Confirm PIN</Text>
                <View
                  style={[
                    styles.inputWrap,
                    { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                  ]}
                >
                  <TextInput
                    style={[styles.input, { color: theme.text, letterSpacing: 4 }]}
                    placeholder="••••"
                    placeholderTextColor={theme.textSubtle}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                    value={confirmPin}
                    onChangeText={setConfirmPin}
                  />
                </View>
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}
              onPress={handleRegister}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Complete Offline Registration"
            >
              {isLoading ? (
                <ActivityIndicator color={theme.onPrimary} />
              ) : (
                <Text style={[styles.buttonText, { color: theme.onPrimary }]}>
                  Complete Offline Registration
                </Text>
              )}
            </Pressable>

            <Pressable style={styles.switchButton} onPress={onNavigateToLogin} hitSlop={8}>
              <Text style={[styles.switchText, { color: theme.textMuted }]}>
                May account na?{' '}
                <Text style={[styles.switchHighlight, { color: theme.accentPurple }]}>
                  Log in diri
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BarangayPickerModal
        visible={pickerVisible}
        selected={selectedBarangay}
        onSelect={setSelectedBarangay}
        onClose={() => setPickerVisible(false)}
      />
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    padding: 20,
    paddingBottom: 32,
  },
  backCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerBox: {
    marginBottom: 18,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 5,
    lineHeight: 19,
  },
  card: {
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 12,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pinRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pinCol: {
    flex: 1,
  },
  button: {
    borderRadius: 999,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  buttonText: {
    fontWeight: '800',
    fontSize: 15,
  },
  switchButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 13,
  },
  switchHighlight: {
    fontWeight: '800',
  },
});
