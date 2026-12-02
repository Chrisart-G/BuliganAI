import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { llmEngine } from '../engine/llmEngine';
import {
  CURATED_MODELS,
  CuratedGGUFModel,
  isModelDownloaded,
  downloadModelGGUF,
  deleteModelGGUF,
  getModelLocalPath,
} from '../core/modelManager';
import { formatBytes } from '../core/deviceStats';

interface ModelManagerModalProps {
  visible: boolean;
  activeModel: string;
  onModelLoaded?: (modelName: string) => void;
  onModelUnloaded?: () => void;
  onClose: () => void;
}

export const ModelManagerModal: React.FC<ModelManagerModalProps> = ({
  visible,
  activeModel,
  onModelLoaded,
  onModelUnloaded,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const isNativeAvailable = llmEngine.isNativeAvailable();
  const [downloadedMap, setDownloadedMap] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [downloadBytesLabel, setDownloadBytesLabel] = useState('');
  const [loadingModelId, setLoadingModelId] = useState<string | null>(null);

  const refreshDownloadedStatus = async () => {
    const map: Record<string, boolean> = {};
    for (const m of CURATED_MODELS) {
      map[m.id] = await isModelDownloaded(m.filename);
    }
    setDownloadedMap(map);
  };

  useEffect(() => {
    if (visible) {
      refreshDownloadedStatus();
    }
  }, [visible]);

  const handleDownload = async (model: CuratedGGUFModel) => {
    setDownloadingId(model.id);
    setDownloadPercent(0);
    setDownloadBytesLabel('Connecting...');
    try {
      const localUri = await downloadModelGGUF(model, (percent, written, total) => {
        setDownloadPercent(percent);
        setDownloadBytesLabel(`${formatBytes(written)} / ${formatBytes(total)}`);
      });
      await refreshDownloadedStatus();
      Alert.alert('Download Complete', `${model.name} is saved offline on your phone!`);

      // Auto-load into llama.rn if native engine is available
      if (isNativeAvailable) {
        await handleLoadIntoRam(model, localUri);
      }
    } catch (err: unknown) {
      Alert.alert(
        'Download Failed',
        (err as Error).message || 'Check your Wi-Fi connection and available storage.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleLoadIntoRam = async (model: CuratedGGUFModel, customPath?: string) => {
    if (!isNativeAvailable) {
      Alert.alert(
        'Standalone APK Required',
        'Expo Go cannot run native C++ llama.rn. Install your Standalone APK (npm run build:apk) to load this GGUF brain into RAM.'
      );
      return;
    }

    setLoadingModelId(model.id);
    try {
      const path = customPath || getModelLocalPath(model.filename);
      const ok = await llmEngine.loadModel(path, model.architecture, 2048);
      if (ok) {
        if (onModelLoaded) onModelLoaded(model.name);
        Alert.alert('AI Brain Active!', `${model.name} is now loaded in RAM and running 100% offline.`);
      }
    } catch (err: unknown) {
      Alert.alert('Load Error', (err as Error).message || 'Failed to initialize GGUF model.');
    } finally {
      setLoadingModelId(null);
    }
  };

  const handleDelete = (model: CuratedGGUFModel) => {
    Alert.alert('Delete Model?', `Remove ${model.name} (${model.sizeLabel}) from phone storage?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteModelGGUF(model.filename);
          await refreshDownloadedStatus();
        },
      },
    ]);
  };

  const handleDisableModel = async () => {
    await llmEngine.releaseModel();
    if (onModelUnloaded) onModelUnloaded();
    Alert.alert('Model Disabled', 'Active GGUF model unloaded from RAM. Offline RAG mode is active.');
  };

  const engineState = llmEngine.getState();

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 14 }]}>
          <Text style={styles.title}>Offline AI Brain Manager</Text>
          <Text style={styles.subtitle}>
            Download a GGUF model once over Wi-Fi, then run 100% offline forever.
          </Text>

          {/* Runtime Status Banner */}
          <View style={styles.statusCard}>
            <Text style={styles.cardTitle}>ENGINE STATUS</Text>
            <Text style={styles.modelName}>
              {engineState.isModelLoaded
                ? `🟢 Native llama.rn Active (${activeModel})`
                : isNativeAvailable
                ? '🟡 Native llama.rn Ready — Download & Load a model below'
                : '🟠 Expo Go Mode (Build Standalone APK to activate llama.rn)'}
            </Text>
            {engineState.isModelLoaded && (
              <TouchableOpacity style={styles.disableBtn} onPress={handleDisableModel}>
                <Text style={styles.disableBtnText}>🔌 Disable / Unload Model (Free RAM)</Text>
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {CURATED_MODELS.map((model) => {
              const isDownloaded = downloadedMap[model.id];
              const isDownloading = downloadingId === model.id;
              const isLoading = loadingModelId === model.id;

              return (
                <View key={model.id} style={styles.modelCard}>
                  <View style={styles.modelHeader}>
                    <Text style={styles.itemTitle}>{model.name}</Text>
                    <Text style={styles.ramPill}>{model.recommendedRam}</Text>
                  </View>
                  <Text style={styles.itemSize}>
                    Size: {model.sizeLabel} • Format: GGUF ({model.architecture.toUpperCase()})
                  </Text>
                  <Text style={styles.itemDesc}>{model.description}</Text>

                  {isDownloading ? (
                    <View style={styles.progressBox}>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${downloadPercent}%` }]} />
                      </View>
                      <Text style={styles.progressText}>
                        Downloading {downloadPercent}% ({downloadBytesLabel})
                      </Text>
                    </View>
                  ) : isDownloaded ? (
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.loadBtn}
                        onPress={() => handleLoadIntoRam(model)}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <Text style={styles.btnText}>⚡ Load AI Brain</Text>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => handleDelete(model)}
                      >
                        <Text style={styles.deleteText}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.downloadBtn}
                      onPress={() => handleDownload(model)}
                      disabled={downloadingId !== null}
                    >
                      <Text style={styles.btnText}>⬇️ Download Once ({model.sizeLabel})</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </ScrollView>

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
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: '#334155',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  statusCard: {
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
  },
  cardTitle: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modelName: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  disableBtn: {
    marginTop: 10,
    backgroundColor: '#450A0A',
    borderWidth: 1,
    borderColor: '#DC2626',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  disableBtnText: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    maxHeight: 340,
  },
  modelCard: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  ramPill: {
    color: '#34D399',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  itemSize: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  itemDesc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  progressBox: {
    marginTop: 10,
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#0F172A',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
  },
  progressText: {
    color: '#E2E8F0',
    fontSize: 11,
    marginTop: 4,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  downloadBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  loadBtn: {
    flex: 1,
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#DC2626',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  deleteText: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 12,
  },
  closeButton: {
    backgroundColor: '#334155',
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
