import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../core/AuthContext';
import { useSettings } from '../core/SettingsContext';
import { AdminSession } from '../core/supabaseClient';
import { SafeScreen } from './SafeScreen';
import { AdminLoginModal } from './AdminLoginModal';

interface LoginScreenProps {
  onNavigateToSignUp: () => void;
  onLoginSuccess: () => void;
  onAdminLoginSuccess?: (session?: AdminSession | null) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToSignUp,
  onLoginSuccess,
  onAdminLoginSuccess,
}) => {
  const { login, isLoading } = useAuth();
  const { theme } = useSettings();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [secretTapCount, setSecretTapCount] = useState(0);
  const [adminModalVisible, setAdminModalVisible] = useState(false);

  const handleSecretTitleTap = () => {
    const next = secretTapCount + 1;
    if (next >= 5) {
      setSecretTapCount(0);
      setAdminModalVisible(true);
    } else {
      setSecretTapCount(next);
    }
  };

  const handleLogin = async () => {
    if (!phone.trim() || pin.length < 4) {
      Alert.alert('Incomplete Form', 'Please enter your phone number and 4-digit PIN.');
      return;
    }

    const res = await login(phone.trim(), pin.trim());
    if (res.success) {
      onLoginSuccess();
    } else {
      Alert.alert('Login Failed', res.error || 'Invalid credentials');
    }
  };

  return (
    <SafeScreen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Editorial Hero Header */}
          <View style={styles.heroBox}>
            <Pressable
              style={[styles.logoMark, { backgroundColor: theme.bentoVoiceBg }]}
              onPress={handleSecretTitleTap}
              accessibilityLabel="BuliganAI logo"
            >
              <Ionicons name="shield-checkmark" size={32} color={theme.bentoVoiceText} />
            </Pressable>

            <View
              style={[
                styles.offlinePill,
                { backgroundColor: theme.bentoEvacBg, borderColor: theme.border },
              ]}
            >
              <Ionicons name="cloud-offline-outline" size={13} color={theme.bentoEvacText} />
              <Text style={[styles.offlinePillText, { color: theme.bentoEvacText }]}>
                100% Offline-Resilient
              </Text>
            </View>

            <Pressable onPress={handleSecretTitleTap}>
              <Text style={[styles.title, { color: theme.text }]}>BuliganAI</Text>
            </Pressable>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Your local emergency & disaster assistant for the Municipality of Hinigaran, Negros
              Occidental.
            </Text>
          </View>

          {/* Clean Modern Soft Surface Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.cardHeader, { color: theme.text }]}>Citizen Sign In</Text>

            <Text style={[styles.label, { color: theme.textSubtle }]}>Mobile Phone Number</Text>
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
                accessibilityLabel="Mobile Phone Number input"
              />
            </View>

            <Text style={[styles.label, { color: theme.textSubtle }]}>4-Digit Emergency PIN</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={18} color={theme.textSubtle} />
              <TextInput
                style={[styles.input, { color: theme.text, letterSpacing: 6 }]}
                placeholder="••••"
                placeholderTextColor={theme.textSubtle}
                keyboardType="numeric"
                secureTextEntry
                maxLength={4}
                value={pin}
                onChangeText={setPin}
                accessibilityLabel="4-Digit PIN input"
              />
            </View>

            {/* Visual 4-Dot PIN Indicator */}
            <View style={styles.pinDotsRow}>
              {[0, 1, 2, 3].map((idx) => (
                <View
                  key={idx}
                  style={[
                    styles.pinDot,
                    {
                      backgroundColor:
                        idx < pin.length ? theme.accentPurple : theme.surfaceMuted,
                      borderColor: idx < pin.length ? theme.accentPurple : theme.border,
                    },
                  ]}
                />
              ))}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: theme.primary, opacity: pressed ? 0.88 : 1 },
              ]}
              onPress={handleLogin}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Log In"
            >
              {isLoading ? (
                <ActivityIndicator color={theme.onPrimary} />
              ) : (
                <>
                  <Text style={[styles.primaryButtonText, { color: theme.onPrimary }]}>
                    Log In (Offline Ready)
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color={theme.onPrimary} />
                </>
              )}
            </Pressable>

            <Pressable
              style={styles.switchButton}
              onPress={onNavigateToSignUp}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Switch to Sign Up"
            >
              <Text style={[styles.switchText, { color: theme.textMuted }]}>
                Wala pa account?{' '}
                <Text style={[styles.switchHighlight, { color: theme.accentPurple }]}>
                  Register diri
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <AdminLoginModal
        visible={adminModalVisible}
        onClose={() => setAdminModalVisible(false)}
        onAdminAuthenticated={(session) => {
          setAdminModalVisible(false);
          if (onAdminLoginSuccess) onAdminLoginSuccess(session);
        }}
      />
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  heroBox: {
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  offlinePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  card: {
    borderRadius: 28,
    padding: 22,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  cardHeader: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 12,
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
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  pinDotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  pinDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  primaryButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    height: 52,
    marginTop: 22,
  },
  primaryButtonText: {
    fontWeight: '800',
    fontSize: 15,
  },
  switchButton: {
    marginTop: 18,
    alignItems: 'center',
  },
  switchText: {
    fontSize: 13,
    fontWeight: '500',
  },
  switchHighlight: {
    fontWeight: '800',
  },
});
