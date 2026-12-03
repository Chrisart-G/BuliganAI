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
  RECOMMENDED_BUNDLE_IDS,
  CuratedGGUFModel,
  isModelDownloaded,
  downloadModelGGUF,
  deleteModelGGUF,
  getModelLocalPath,
  getActivatedModelIds,
  setActivatedModelIds,
  toggleActivatedModelId,
} from '../core/modelManager';
import { formatBytes } from '../core/deviceStats';

interface ModelManagerModalProps {
  visible: boolean;
  activeModel: string;
  onModelLoaded?: (modelName: string) => void;
  onModelUnloaded?: () => void;
  onActivatedModelsChanged?: (activatedIds: string[]) => void;
  onClose: () => void;
}

export const ModelManagerModal: React.FC<ModelManagerModalProps> = ({
  visible,
  activeModel,
  onModelLoaded,
  onModelUnloaded,
  onActivatedModelsChanged,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const isNativeAvailable = llmEngine.isNativeAvailable();
  const [downloadedMap, setDownloadedMap] = useState<Record<string, boolean>>({});
  const [activatedIds, setActivatedIds] = useState<string[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [bundleDownloading, setBundleDownloading] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [downloadBytesLabel, setDownloadBytesLabel] = useState('');
  const [activatingModelId, setActivatingModelId] = useState<string | null>(null);

  const refreshStatus = async () => {
    const map: Record<string, boolean> = {};
    for (const m of CURATED_MODELS) {
      map[m.id] = await isModelDownloaded(m.filename);
    }
    setDownloadedMap(map);

    // Filter out any activated IDs whose files were deleted
    const savedActivated = await getActivatedModelIds();
    const validActivated = savedActivated.filter((id) => map[id]);
    if (validActivated.length !== savedActivated.length) {
      await setActivatedModelIds(validActivated);
    }
    setActivatedIds(validActivated);
    if (onActivatedModelsChanged) {
      onActivatedModelsChanged(validActivated);
    }
  };

  useEffect(() => {
    if (visible) {
      refreshStatus();
    }
  }, [visible]);

  const handleDownload = async (model: CuratedGGUFModel, silent = false) => {
    setDownloadingId(model.id);
    setDownloadPercent(0);
    setDownloadBytesLabel('Connecting...');
    try {
      await downloadModelGGUF(model, (percent, written, total) => {
        setDownloadPercent(percent);
        setDownloadBytesLabel(`${formatBytes(written)} / ${formatBytes(total)}`);
      });
      await refreshStatus();

      // Auto-activate right after download
      const next = await toggleActivatedModelId(model.id);
      const ensured = next.includes(model.id) ? next : [...next, model.id];
      await setActivatedModelIds(ensured);
      setActivatedIds(ensured);
      if (onActivatedModelsChanged) onActivatedModelsChanged(ensured);

      if (!silent) {
        Alert.alert(
          'Downloaded & Activated!',
          `${model.name} is saved offline and activated. BuliganAI will automatically use it when answering your questions.`
        );
      }
    } catch (err: unknown) {
      if (!silent) {
        Alert.alert(
          'Download Failed',
          (err as Error).message || 'Check your Wi-Fi connection and available storage.'
        );
      }
      throw err;
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadRecommendedBundle = async () => {
    if (downloadingId || bundleDownloading) return;
    const bundleModels = CURATED_MODELS.filter((m) => RECOMMENDED_BUNDLE_IDS.includes(m.id));
    const missing = bundleModels.filter((m) => !downloadedMap[m.id]);

    if (missing.length === 0) {
      // Just activate all bundle models
      const merged = Array.from(new Set([...activatedIds, ...RECOMMENDED_BUNDLE_IDS]));
      await setActivatedModelIds(merged);
      setActivatedIds(merged);
      if (onActivatedModelsChanged) onActivatedModelsChanged(merged);
      Alert.alert(
        'Bundle Activated!',
        'Sailor2 1B (PH/Hiligaynon) + Gemma 3 1B (English) are both activated. BuliganAI will automatically pick the best model for each question.'
      );
      return;
    }

    setBundleDownloading(true);
    try {
      for (const m of missing) {
        await handleDownload(m, true);
      }
      Alert.alert(
        'Recommended Bundle Ready!',
        'Sailor2 1B (PH/Hiligaynon) + Gemma 3 1B (English) are downloaded and activated. Smart Routing is now ON!'
      );
    } catch (err: unknown) {
      Alert.alert(
        'Bundle Download Interrupted',
        (err as Error).message || 'Check your Wi-Fi connection and storage space.'
      );
    } finally {
      setBundleDownloading(false);
    }
  };

  const handleToggleActivate = async (model: CuratedGGUFModel) => {
    const isCurrentlyActivated = activatedIds.includes(model.id);
    setActivatingModelId(model.id);
    try {
      const next = await toggleActivatedModelId(model.id);
      setActivatedIds(next);
      if (onActivatedModelsChanged) onActivatedModelsChanged(next);

      if (isCurrentlyActivated) {
        // If we deactivated the currently loaded RAM model, release it to free RAM
        if (llmEngine.getState().activeModelId === model.id) {
          await llmEngine.releaseModel();
          if (onModelUnloaded) onModelUnloaded();
        }
      } else {
        // Warm-load if native engine is available and no model is loaded yet
        if (isNativeAvailable && !llmEngine.getState().isModelLoaded) {
          try {
            const path = getModelLocalPath(model.filename);
            const ok = await llmEngine.loadModel(path, model.architecture, 2048, model.id);
            if (ok && onModelLoaded) {
              onModelLoaded(model.name);
            }
          } catch (loadErr) {
            // Still keep it activated; Smart Router will retry or fall back gracefully
            Alert.alert(
              'Activated (Standby)',
              `${model.name} is activated, but could not warm-load right now: ${
                (loadErr as Error).message || 'Low RAM or incompatible device'
              }. If you have another model activated, BuliganAI will automatically fall back to it.`
            );
          }
        }
      }
    } finally {
      setActivatingModelId(null);
    }
  };

  const handleDelete = (model: CuratedGGUFModel) => {
    Alert.alert('Delete Model?', `Remove ${model.name} (${model.sizeLabel}) from phone storage?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (llmEngine.getState().activeModelId === model.id) {
            await llmEngine.releaseModel();
            if (onModelUnloaded) onModelUnloaded();
          }
          const next = activatedIds.filter((id) => id !== model.id);
          await setActivatedModelIds(next);
          setActivatedIds(next);
          if (onActivatedModelsChanged) onActivatedModelsChanged(next);

          await deleteModelGGUF(model.filename);
          await refreshStatus();
        },
      },
    ]);
  };

  const handleDisableAll = async () => {
    await llmEngine.releaseModel();
    await setActivatedModelIds([]);
    setActivatedIds([]);
    if (onActivatedModelsChanged) onActivatedModelsChanged([]);
    if (onModelUnloaded) onModelUnloaded();
    Alert.alert(
      'All Models Deactivated',
      'RAM freed. BuliganAI will use the instant Offline RAG knowledge base.'
    );
  };

  const engineState = llmEngine.getState();
  const activeCount = activatedIds.length;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 14 }]}>
          <Text style={styles.title}>Offline AI Brain Manager</Text>
          <Text style={styles.subtitle}>
            Activate one or more downloaded models. When multiple models are activated, BuliganAI
            automatically picks the best one for your language & question.
          </Text>

          {/* Runtime Status Banner */}
          <View style={styles.statusCard}>
            <Text style={styles.cardTitle}>ENGINE & ROUTER STATUS</Text>
            <Text style={styles.modelName}>
              {activeCount > 1
                ? `🟢 Smart Router Active (${activeCount} models activated)`
                : activeCount === 1
                ? `🟢 1 Model Activated (${
                    CURATED_MODELS.find((m) => m.id === activatedIds[0])?.name || activeModel
                  })`
                : isNativeAvailable
                ? '🟡 Native llama.rn Ready — Download & Activate a model below'
                : '🟠 Expo Go Mode (Build Standalone APK to run llama.rn)'}
            </Text>
            {engineState.isModelLoaded && (
              <Text style={styles.ramLoadedText}>
                In RAM now: {activeModel} (n_ctx: {engineState.contextLength})
              </Text>
            )}
            {(activeCount > 0 || engineState.isModelLoaded) && (
              <TouchableOpacity style={styles.disableBtn} onPress={handleDisableAll}>
                <Text style={styles.disableBtnText}>🔌 Deactivate All & Free RAM</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 1-Tap Recommended Bilingual Bundle */}
          <TouchableOpacity
            style={[
              styles.bundleBtn,
              (downloadingId !== null || bundleDownloading) && styles.disabledBtn,
            ]}
            onPress={handleDownloadRecommendedBundle}
            disabled={downloadingId !== null || bundleDownloading}
          >
            <Text style={styles.bundleTitle}>
              ⚡ 1-Tap Bilingual Bundle (Sailor2 1B + Gemma 3 1B)
            </Text>
            <Text style={styles.bundleSub}>
              ~1.55 GB total • Best PH/Hiligaynon + Fast English with automatic Smart Routing
            </Text>
          </TouchableOpacity>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {CURATED_MODELS.map((model) => {
              const isDownloaded = downloadedMap[model.id];
              const isActivated = activatedIds.includes(model.id);
              const isDownloading = downloadingId === model.id;
              const isActivating = activatingModelId === model.id;

              return (
                <View
                  key={model.id}
                  style={[styles.modelCard, isActivated && styles.modelCardActive]}
                >
                  <View style={styles.modelHeader}>
                    <Text style={styles.itemTitle}>{model.name}</Text>
                    <Text style={styles.ramPill}>{model.recommendedRam}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.itemSize}>
                      {model.sizeLabel} • GGUF ({model.architecture.toUpperCase()})
                    </Text>
                    {model.badge && <Text style={styles.badgePill}>{model.badge}</Text>}
                  </View>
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
                        style={[styles.activateBtn, isActivated && styles.activatedBtn]}
                        onPress={() => handleToggleActivate(model)}
                        disabled={isActivating}
                      >
                        {isActivating ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <Text style={styles.btnText}>
                            {isActivated ? '✅ Activated (Tap to Turn Off)' : '⚡ Activate Model'}
                          </Text>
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
                      style={[
                        styles.downloadBtn,
                        (downloadingId !== null || bundleDownloading) && styles.disabledBtn,
                      ]}
                      onPress={() => handleDownload(model)}
                      disabled={downloadingId !== null || bundleDownloading}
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
    maxHeight: '88%',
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
    marginBottom: 10,
    lineHeight: 17,
  },
  statusCard: {
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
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
  ramLoadedText: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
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
  bundleBtn: {
    backgroundColor: '#1E3A8A',
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  bundleTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  bundleSub: {
    color: '#BFDBFE',
    fontSize: 11,
    marginTop: 2,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  list: {
    maxHeight: 330,
  },
  modelCard: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 10,
  },
  modelCardActive: {
    borderColor: '#22C55E',
    backgroundColor: '#132A24',
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  itemSize: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
  },
  badgePill: {
    color: '#FDE047',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(234, 179, 8, 0.16)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  itemDesc: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 5,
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
  activateBtn: {
    flex: 1,
    backgroundColor: '#0284C7',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  activatedBtn: {
    backgroundColor: '#16A34A',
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
