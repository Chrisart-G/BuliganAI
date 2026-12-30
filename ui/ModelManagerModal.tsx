import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { llmEngine } from '../engine/llmEngine';
import { isWhisperNativeAvailable, triggerOfflineSpeechPackDownload } from '../engine/voiceEngine';
import {
  CURATED_MODELS,
  RECOMMENDED_BUNDLE_IDS,
  WHISPER_VOICE_MODEL,
  CuratedGGUFModel,
  isModelDownloaded,
  isWhisperModelDownloaded,
  downloadWhisperModel,
  deleteWhisperModel,
  downloadModelGGUF,
  deleteModelGGUF,
  getModelLocalPath,
  getActivatedModelIds,
  setActivatedModelIds,
  toggleActivatedModelId,
} from '../core/modelManager';
import { formatBytes } from '../core/deviceStats';
import { useSettings } from '../core/SettingsContext';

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
  const { theme, language } = useSettings();
  const isNativeAvailable = llmEngine.isNativeAvailable();
  const isWhisperNative = isWhisperNativeAvailable();

  const [downloadedMap, setDownloadedMap] = useState<Record<string, boolean>>({});
  const [activatedIds, setActivatedIds] = useState<string[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [bundleDownloading, setBundleDownloading] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [downloadBytesLabel, setDownloadBytesLabel] = useState('');
  const [activatingModelId, setActivatingModelId] = useState<string | null>(null);

  // Whisper Offline Voice Pack State
  const [whisperReady, setWhisperReady] = useState(false);
  const [whisperDownloading, setWhisperDownloading] = useState(false);
  const [whisperPercent, setWhisperPercent] = useState(0);
  const [whisperBytesLabel, setWhisperBytesLabel] = useState('');

  const refreshStatus = async () => {
    const map: Record<string, boolean> = {};
    for (const m of CURATED_MODELS) {
      map[m.id] = await isModelDownloaded(m.filename, m.minBytes);
    }
    setDownloadedMap(map);

    const savedActivated = await getActivatedModelIds();
    const validActivated = savedActivated.filter((id) => map[id]);
    if (validActivated.length !== savedActivated.length) {
      await setActivatedModelIds(validActivated);
    }
    setActivatedIds(validActivated);
    if (onActivatedModelsChanged) onActivatedModelsChanged(validActivated);

    setWhisperReady(await isWhisperModelDownloaded());
  };

  useEffect(() => {
    if (visible) {
      void refreshStatus();
    }
  }, [visible]);

  const handleDownloadWhisper = async () => {
    setWhisperDownloading(true);
    setWhisperPercent(0);
    setWhisperBytesLabel('Connecting...');
    try {
      await downloadWhisperModel((pct, written, total) => {
        setWhisperPercent(pct);
        setWhisperBytesLabel(`${formatBytes(written)} / ${formatBytes(total)}`);
      });
      setWhisperReady(true);
      Alert.alert(
        'Offline Voice Ready!',
        'Whisper Tiny (~32 MB) is saved on your phone. Voice chat now works 100% offline on any Android device.'
      );
    } catch (err) {
      Alert.alert('Voice Download Failed', (err as Error).message || 'Check Wi-Fi connection.');
    } finally {
      setWhisperDownloading(false);
    }
  };

  const handleDeleteWhisper = () => {
    Alert.alert('Delete Voice Pack?', 'Remove Whisper Tiny (~32 MB) from device storage?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteWhisperModel();
          setWhisperReady(false);
        },
      },
    ]);
  };

  const handleAndroidSpeechPack = async () => {
    const res = await triggerOfflineSpeechPackDownload(language);
    if (res) {
      Alert.alert('Android Offline Speech Pack', res.message || `Status: ${res.status}`);
    } else {
      Alert.alert(
        'Not Available',
        'Android 13+ native offline speech pack download is only available in a standalone APK.'
      );
    }
  };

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

      const next = await toggleActivatedModelId(model.id);
      const ensured = next.includes(model.id) ? next : [...next, model.id];
      await setActivatedModelIds(ensured);
      setActivatedIds(ensured);
      if (onActivatedModelsChanged) onActivatedModelsChanged(ensured);

      if (!silent) {
        Alert.alert(
          'Downloaded & Activated!',
          `${model.name} is saved offline and activated. BuliganAI will automatically route queries to it.`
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
      const merged = Array.from(new Set([...activatedIds, ...RECOMMENDED_BUNDLE_IDS]));
      await setActivatedModelIds(merged);
      setActivatedIds(merged);
      if (onActivatedModelsChanged) onActivatedModelsChanged(merged);
      Alert.alert(
        'Bundle Activated!',
        'Sailor2 1B (PH/Hiligaynon) + Gemma 3 1B (English) are both active with Smart Routing.'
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
        'Sailor2 1B + Gemma 3 1B are downloaded and activated. Smart Routing is ON!'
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
        if (llmEngine.getState().activeModelId === model.id) {
          await llmEngine.releaseModel();
          if (onModelUnloaded) onModelUnloaded();
        }
      } else if (isNativeAvailable && !llmEngine.getState().isModelLoaded) {
        try {
          const path = getModelLocalPath(model.filename);
          const ok = await llmEngine.loadModel(path, model.architecture, 2048, model.id);
          if (ok && onModelLoaded) onModelLoaded(model.name);
        } catch (loadErr) {
          Alert.alert(
            'Activated (Standby)',
            `${model.name} is activated, but could not warm-load right now: ${
              (loadErr as Error).message || 'Low RAM or incompatible device'
            }.`
          );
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
    Alert.alert('All Models Deactivated', 'RAM freed. Using instant Offline RAG knowledge base.');
  };

  const engineState = llmEngine.getState();
  const activeCount = activatedIds.length;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.overlayBg }]}>
        <View
          style={[
            styles.content,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.text }]}>AI & Voice Manager</Text>
              <Text style={[styles.subtitle, { color: theme.textMuted }]}>
                Download once over Wi-Fi. Runs 100% offline with zero signal.
              </Text>
            </View>
            <Pressable
              style={[styles.closeCircle, { backgroundColor: theme.surfaceMuted }]}
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close manager"
            >
              <Ionicons name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Offline Voice Brain (Whisper Tiny ~32 MB) */}
            <View
              style={[
                styles.voiceCard,
                { backgroundColor: theme.bentoVoiceBg, borderColor: theme.border },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Ionicons name="mic" size={18} color={theme.bentoVoiceText} />
                <Text style={[styles.voiceTitle, { color: theme.bentoVoiceText }]}>
                  {WHISPER_VOICE_MODEL.name}
                </Text>
                <Text style={[styles.sizeTag, { color: theme.bentoVoiceText }]}>
                  {WHISPER_VOICE_MODEL.sizeLabel}
                </Text>
              </View>
              <Text style={[styles.voiceDesc, { color: theme.bentoVoiceText }]}>
                {WHISPER_VOICE_MODEL.description}
              </Text>
              {!isWhisperNative && (
                <Text style={[styles.nativeHint, { color: theme.warning }]}>
                  Expo Go detected: Build Standalone APK to run native Whisper C++ engine.
                </Text>
              )}

              {whisperDownloading ? (
                <View style={styles.progressBox}>
                  <View style={[styles.progressTrack, { backgroundColor: 'rgba(0,0,0,0.12)' }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${whisperPercent}%`, backgroundColor: theme.accentPurple },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressText, { color: theme.bentoVoiceText }]}>
                    Downloading {whisperPercent}% ({whisperBytesLabel})
                  </Text>
                </View>
              ) : whisperReady ? (
                <View style={styles.actionRow}>
                  <View style={[styles.readyPill, { backgroundColor: theme.bentoEvacBg }]}>
                    <Ionicons name="checkmark-circle" size={16} color={theme.bentoEvacText} />
                    <Text style={[styles.readyText, { color: theme.bentoEvacText }]}>
                      Offline Voice Ready
                    </Text>
                  </View>
                  <Pressable
                    style={[styles.deleteBtn, { borderColor: theme.danger }]}
                    onPress={handleDeleteWhisper}
                  >
                    <Text style={[styles.deleteText, { color: theme.danger }]}>Delete</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.actionRow}>
                  <Pressable
                    style={[styles.primarySmallBtn, { backgroundColor: theme.primary }]}
                    onPress={() => void handleDownloadWhisper()}
                  >
                    <Ionicons name="cloud-download-outline" size={16} color={theme.onPrimary} />
                    <Text style={[styles.primarySmallText, { color: theme.onPrimary }]}>
                      Download Voice ({WHISPER_VOICE_MODEL.sizeLabel})
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.osPackBtn, { borderColor: theme.bentoVoiceText }]}
                    onPress={() => void handleAndroidSpeechPack()}
                  >
                    <Text style={[styles.osPackText, { color: theme.bentoVoiceText }]}>
                      OS Pack
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* Runtime LLM Status */}
            <View
              style={[
                styles.statusCard,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionKicker, { color: theme.textSubtle }]}>
                LLM SMART ROUTER
              </Text>
              <Text style={[styles.statusHeadline, { color: theme.text }]}>
                {activeCount > 1
                  ? `Smart Router Active (${activeCount} models)`
                  : activeCount === 1
                  ? `1 Active: ${
                      CURATED_MODELS.find((m) => m.id === activatedIds[0])?.name || activeModel
                    }`
                  : isNativeAvailable
                  ? 'Native llama.rn ready — download & activate a model'
                  : 'Expo Go Mode — using instant Offline RAG fallback'}
              </Text>
              {engineState.isModelLoaded && (
                <Text style={[styles.ramLoadedText, { color: theme.textSubtle }]}>
                  Loaded in RAM: {activeModel} (n_ctx: {engineState.contextLength})
                </Text>
              )}
              {(activeCount > 0 || engineState.isModelLoaded) && (
                <Pressable
                  style={[
                    styles.disableBtn,
                    { backgroundColor: theme.dangerBg, borderColor: theme.danger },
                  ]}
                  onPress={() => void handleDisableAll()}
                >
                  <Text style={[styles.disableBtnText, { color: theme.danger }]}>
                    Deactivate All & Free RAM
                  </Text>
                </Pressable>
              )}
            </View>

            {/* 1-Tap Bilingual Bundle */}
            <Pressable
              style={[
                styles.bundleBtn,
                { backgroundColor: theme.bentoChatBg },
                (downloadingId !== null || bundleDownloading) && { opacity: 0.6 },
              ]}
              onPress={() => void handleDownloadRecommendedBundle()}
              disabled={downloadingId !== null || bundleDownloading}
            >
              <Ionicons name="flash" size={18} color={theme.bentoChatText} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bundleTitle, { color: theme.bentoChatText }]}>
                  1-Tap Bilingual Bundle (Sailor2 + Gemma 3)
                </Text>
                <Text style={[styles.bundleSub, { color: theme.bentoChatText }]}>
                  ~1.55 GB • Best PH/Hiligaynon + fast English auto-routing
                </Text>
              </View>
            </Pressable>

            {/* Curated GGUF Models */}
            {CURATED_MODELS.map((model) => {
              const isDownloaded = downloadedMap[model.id];
              const isActivated = activatedIds.includes(model.id);
              const isDownloading = downloadingId === model.id;
              const isActivating = activatingModelId === model.id;

              return (
                <View
                  key={model.id}
                  style={[
                    styles.modelCard,
                    {
                      backgroundColor: isActivated ? theme.bentoEvacBg : theme.bg,
                      borderColor: isActivated ? theme.success : theme.border,
                    },
                  ]}
                >
                  <View style={styles.modelHeader}>
                    <Text style={[styles.itemTitle, { color: theme.text }]}>{model.name}</Text>
                    <Text
                      style={[
                        styles.ramPill,
                        { backgroundColor: theme.surfaceMuted, color: theme.textMuted },
                      ]}
                    >
                      {model.recommendedRam}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={[styles.itemSize, { color: theme.accentPurple }]}>
                      {model.sizeLabel} • {model.architecture.toUpperCase()}
                    </Text>
                    {model.badge && (
                      <Text
                        style={[
                          styles.badgePill,
                          { backgroundColor: theme.warningBg, color: theme.warning },
                        ]}
                      >
                        {model.badge}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.itemDesc, { color: theme.textMuted }]}>
                    {model.description}
                  </Text>

                  {isDownloading ? (
                    <View style={styles.progressBox}>
                      <View style={[styles.progressTrack, { backgroundColor: theme.surfaceMuted }]}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${downloadPercent}%`, backgroundColor: theme.accentPurple },
                          ]}
                        />
                      </View>
                      <Text style={[styles.progressText, { color: theme.text }]}>
                        Downloading {downloadPercent}% ({downloadBytesLabel})
                      </Text>
                    </View>
                  ) : isDownloaded ? (
                    <View style={styles.actionRow}>
                      <Pressable
                        style={[
                          styles.primarySmallBtn,
                          {
                            backgroundColor: isActivated ? theme.success : theme.primary,
                          },
                        ]}
                        onPress={() => void handleToggleActivate(model)}
                        disabled={isActivating}
                      >
                        {isActivating ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <Text style={[styles.primarySmallText, { color: '#FFFFFF' }]}>
                            {isActivated ? 'Activated (Tap Off)' : 'Activate Model'}
                          </Text>
                        )}
                      </Pressable>
                      <Pressable
                        style={[styles.deleteBtn, { borderColor: theme.danger }]}
                        onPress={() => handleDelete(model)}
                      >
                        <Text style={[styles.deleteText, { color: theme.danger }]}>Delete</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      style={[
                        styles.downloadBtn,
                        { backgroundColor: theme.primary },
                        (downloadingId !== null || bundleDownloading) && { opacity: 0.5 },
                      ]}
                      onPress={() => void handleDownload(model)}
                      disabled={downloadingId !== null || bundleDownloading}
                    >
                      <Ionicons name="cloud-download-outline" size={16} color={theme.onPrimary} />
                      <Text style={[styles.primarySmallText, { color: theme.onPrimary }]}>
                        Download Once ({model.sizeLabel})
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  content: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '90%',
    borderWidth: 1,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollArea: {
    maxHeight: 500,
  },
  voiceCard: {
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  voiceTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  sizeTag: {
    fontSize: 11,
    fontWeight: '800',
  },
  voiceDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
    opacity: 0.88,
  },
  nativeHint: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  readyPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 999,
  },
  readyText: {
    fontSize: 13,
    fontWeight: '800',
  },
  osPackBtn: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  osPackText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCard: {
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  sectionKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusHeadline: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  ramLoadedText: {
    fontSize: 11,
    marginTop: 2,
  },
  disableBtn: {
    marginTop: 10,
    borderWidth: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  disableBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bundleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  bundleTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  bundleSub: {
    fontSize: 11,
    opacity: 0.85,
    marginTop: 1,
  },
  modelCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 10,
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  ramPill: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  itemSize: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgePill: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  itemDesc: {
    fontSize: 12,
    marginTop: 5,
    lineHeight: 17,
  },
  progressBox: {
    marginTop: 10,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 999,
    marginTop: 10,
  },
  primarySmallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 999,
  },
  primarySmallText: {
    fontWeight: '700',
    fontSize: 12,
  },
  deleteBtn: {
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  deleteText: {
    fontWeight: '700',
    fontSize: 12,
  },
});
