import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { llmEngine } from '../engine/llmEngine';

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
  const isNativeAvailable = llmEngine.isNativeAvailable();
  const engineState = llmEngine.getState();

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.content}>
          <Text style={styles.title}>Offline AI Engine Status</Text>
          <Text style={styles.subtitle}>Target Edge Model: Gemma 3n E2B (Q4_K_M .gguf)</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Current Runtime Mode</Text>
            <Text style={styles.modelName}>
              {engineState.isModelLoaded
                ? `🟢 Native llama.rn Active (${activeModel})`
                : isNativeAvailable
                ? '🟡 Native llama.rn Ready (Import .gguf file to activate)'
                : '🟠 Expo Go Mode (Offline RAG Fallback)'}
            </Text>
            <Text style={styles.status}>
              {engineState.isModelLoaded
                ? `Context: ${engineState.contextLength} tokens • Speed: ${engineState.tokensPerSecond} tok/s`
                : 'Note: Expo Go cannot run C++ llama.rn. Build a Standalone APK (npm run build:apk) to run full on-device Gemma 3n E2B inference.'}
            </Text>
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
    fontWeight: '700',
    marginTop: 6,
  },
  status: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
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
