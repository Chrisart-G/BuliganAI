import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AdminSession, isSupabaseConfigured, supabaseAdminSignIn } from '../core/supabaseClient';
import { useSettings } from '../core/SettingsContext';

interface AdminLoginModalProps {
  visible: boolean;
  onClose: () => void;
  onAdminAuthenticated: (session?: AdminSession | null) => void;
}

// Local blackout fallback PIN used only when completely offline with no Supabase session
const OFFLINE_FALLBACK_PIN = '2026';

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  visible,
  onClose,
  onAdminAuthenticated,
}) => {
  const { theme } = useSettings();
  const [mode, setMode] = useState<'cloud' | 'offline'>(
    isSupabaseConfigured() ? 'cloud' : 'offline'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [offlinePin, setOfflinePin] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCloudLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Incomplete', 'Enter your MDRRMO admin email and password.');
      return;
    }
    setLoading(true);
    try {
      const { session, error } = await supabaseAdminSignIn(email, password);
      if (session) {
        setEmail('');
        setPassword('');
        onAdminAuthenticated(session);
      } else {
        Alert.alert('Authentication Failed', error || 'Could not sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOfflineLogin = () => {
    if (offlinePin.trim() === OFFLINE_FALLBACK_PIN) {
      setOfflinePin('');
      onAdminAuthenticated(null);
    } else {
      Alert.alert('Access Denied', 'Invalid offline MDRRMO Admin PIN.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.overlayBg }]}>
        <View
          style={[styles.box, { backgroundColor: theme.surface, borderColor: theme.danger }]}
        >
          <View style={styles.badgeRow}>
            <Ionicons name="lock-closed" size={14} color={theme.danger} />
            <Text style={[styles.badge, { color: theme.danger }]}>RESTRICTED ACCESS</Text>
          </View>
          <Text style={[styles.title, { color: theme.text }]}>MDRRMO Admin Portal</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Authorized personnel only. All sync and advisory actions require HITL confirmation.
          </Text>

          <View style={[styles.tabRow, { backgroundColor: theme.surfaceMuted }]}>
            <Pressable
              style={[
                styles.tabBtn,
                mode === 'cloud' && { backgroundColor: theme.surface },
              ]}
              onPress={() => setMode('cloud')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: mode === 'cloud' ? theme.text : theme.textSubtle },
                ]}
              >
                Supabase Auth
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.tabBtn,
                mode === 'offline' && { backgroundColor: theme.surface },
              ]}
              onPress={() => setMode('offline')}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: mode === 'offline' ? theme.text : theme.textSubtle },
                ]}
              >
                Offline PIN
              </Text>
            </Pressable>
          </View>

          {mode === 'cloud' ? (
            <>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="MDRRMO Admin Email"
                placeholderTextColor={theme.textSubtle}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
                placeholder="Password"
                placeholderTextColor={theme.textSubtle}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </>
          ) : (
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceMuted,
                  borderColor: theme.border,
                  color: theme.text,
                  letterSpacing: 4,
                },
              ]}
              placeholder="Enter Admin PIN"
              placeholderTextColor={theme.textSubtle}
              keyboardType="numeric"
              secureTextEntry
              maxLength={6}
              value={offlinePin}
              onChangeText={setOfflinePin}
            />
          )}

          <View style={styles.row}>
            <Pressable
              style={[styles.cancelBtn, { backgroundColor: theme.surfaceMuted }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelText, { color: theme.textMuted }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.loginBtn, { backgroundColor: theme.danger }]}
              disabled={loading}
              onPress={() => (mode === 'cloud' ? void handleCloudLogin() : handleOfflineLogin())}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.loginText}>Verify & Enter</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  box: {
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badge: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 6,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 17,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    marginBottom: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontWeight: '700',
  },
  loginBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
