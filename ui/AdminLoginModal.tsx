import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert,
} from 'react-native';

interface AdminLoginModalProps {
  visible: boolean;
  onClose: () => void;
  onAdminAuthenticated: () => void;
}

// Offline MDRRMO Admin credentials (for thesis/local demo; replace with salted hash in prod)
const ADMIN_ID = 'admin';
const ADMIN_PIN = '2026';

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  visible,
  onClose,
  onAdminAuthenticated,
}) => {
  const [adminId, setAdminId] = useState('');
  const [adminPin, setAdminPin] = useState('');

  const handleSubmit = () => {
    if (adminId.trim().toLowerCase() === ADMIN_ID && adminPin.trim() === ADMIN_PIN) {
      setAdminId('');
      setAdminPin('');
      onAdminAuthenticated();
    } else {
      Alert.alert('Access Denied', 'Invalid MDRRMO Admin ID or PIN.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.badge}>🔒 RESTRICTED ACCESS</Text>
          <Text style={styles.title}>MDRRMO Admin Login</Text>
          <Text style={styles.subtitle}>
            Authorized personnel only. All admin actions require Human-in-the-Loop (HITL)
            confirmation.
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Admin ID (default: admin)"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            value={adminId}
            onChangeText={setAdminId}
          />
          <TextInput
            style={styles.input}
            placeholder="Admin PIN (default: 2026)"
            placeholderTextColor="#64748B"
            keyboardType="numeric"
            secureTextEntry
            maxLength={6}
            value={adminPin}
            onChangeText={setAdminPin}
          />

          <View style={styles.row}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.loginBtn} onPress={handleSubmit}>
              <Text style={styles.loginText}>Verify & Enter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  box: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  badge: {
    color: '#F87171',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  input: {
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  cancelText: {
    color: '#94A3B8',
    fontWeight: '700',
  },
  loginBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  loginText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
