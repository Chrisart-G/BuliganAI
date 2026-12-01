import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';

interface ModelManagerModalProps {
  visible: boolean;
  activeModel: string;
  onClose: () => void;
}

export const ModelManagerModal: React.FC<ModelManagerModalProps> = ({
  visible,
  activeModel,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.content}>
          <Text style={styles.title}>Offline Model Manager</Text>
          <Text style={styles.subtitle}>Target Edge Architecture: Gemma 3n E2B / Q4_K_M</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Active Model File</Text>
            <Text style={styles.modelName}>{activeModel || 'gemma-3n-e2b-q4_k_m.gguf'}</Text>
            <Text style={styles.status}>Status: Ready (On-Device Storage)</Text>
          </View>

          <TouchableOpacity
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Close Model Manager"
            onPress={onClose}
          >
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  modelName: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  status: {
    color: '#34D399',
    fontSize: 12,
    marginTop: 6,
  },
  closeButton: {
    backgroundColor: '#DC2626',
    marginTop: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
