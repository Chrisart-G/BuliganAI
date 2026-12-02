import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth } from '../core/AuthContext';
import { SafeScreen } from './SafeScreen';
import { AdminLoginModal } from './AdminLoginModal';

interface LoginScreenProps {
  onNavigateToSignUp: () => void;
  onLoginSuccess: () => void;
  onAdminLoginSuccess?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onNavigateToSignUp,
  onLoginSuccess,
  onAdminLoginSuccess,
}) => {
  const { login, isLoading } = useAuth();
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
          <View style={styles.headerBox}>
            <Text style={styles.badge}>OFFLINE-FIRST DISASTER ASSISTANT</Text>
            <TouchableOpacity activeOpacity={0.9} onPress={handleSecretTitleTap}>
              <Text style={styles.title}>BuliganAI</Text>
            </TouchableOpacity>
            <Text style={styles.subtitle}>Municipality of Hinigaran • Negros Occidental</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardHeader}>Citizen Login</Text>

            <Text style={styles.label}>Mobile Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="09XX-XXX-XXXX"
              placeholderTextColor="#64748B"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              accessibilityLabel="Mobile Phone Number input"
            />

            <Text style={styles.label}>4-Digit Emergency PIN</Text>
            <TextInput
              style={styles.input}
              placeholder="••••"
              placeholderTextColor="#64748B"
              keyboardType="numeric"
              secureTextEntry
              maxLength={4}
              value={pin}
              onChangeText={setPin}
              accessibilityLabel="4-Digit PIN input"
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleLogin}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Log In"
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Log In (Works Offline)</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchButton}
              onPress={onNavigateToSignUp}
              accessibilityRole="button"
              accessibilityLabel="Switch to Sign Up"
            >
              <Text style={styles.switchText}>
                Wala pa account? <Text style={styles.switchHighlight}>Register diri</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <AdminLoginModal
        visible={adminModalVisible}
        onClose={() => setAdminModalVisible(false)}
        onAdminAuthenticated={() => {
          setAdminModalVisible(false);
          if (onAdminLoginSuccess) onAdminLoginSuccess();
        }}
      />
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  headerBox: {
    alignItems: 'center',
    marginBottom: 24,
  },
  badge: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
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
  button: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 20,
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
