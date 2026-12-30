import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HazardSelector, HazardType } from './HazardSelector';
import { EmergencyQuickDial } from './EmergencyQuickDial';
import { StreamingMessageList, DisplayMessage } from './StreamingMessageList';
import { ModelManagerModal } from './ModelManagerModal';
import { ChatHistoryModal } from './ChatHistoryModal';
import { SafeScreen } from './SafeScreen';
import { generateOfflineScenarioResponse } from '../engine/offlineResponder';
import { evaluateSafetyGuardrails } from '../engine/aiSafetyGuard';
import { llmEngine } from '../engine/llmEngine';
import { HINIGARAN_SYSTEM_PROMPT, getLanguageDirective } from '../engine/promptTemplates';
import { VoiceEngineMode, speakOfflineText, stopSpeaking, voiceEngine } from '../engine/voiceEngine';
import { buildMultiFacetHinigaranContext } from '../memory/multiFacetRag';
import {
  findFirstActivatedInstalledModel,
  getActivatedModelIds,
  getModelLocalPath,
  isModelDownloaded,
  rankActivatedModelsForQuery,
} from '../core/modelManager';
import {
  ChatThread,
  createChatThread,
  deleteChatThread,
  listChatThreads,
} from '../memory/sessionRepository';
import {
  addMessage,
  clearMessagesByThread,
  getMessagesByThread,
} from '../memory/messageRepository';
import { useSettings } from '../core/SettingsContext';
import { useAuth } from '../core/AuthContext';
import { logger } from '../core/logger';

interface ChatScreenProps {
  onBack?: () => void;
  initialHazard?: HazardType;
  autoStartVoice?: boolean;
  initialPrompt?: string;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  onBack,
  initialHazard = 'all',
  autoStartVoice = false,
  initialPrompt,
}) => {
  const { language, theme, autoSpeakVoice } = useSettings();
  const { currentUser } = useAuth();
  const defaultThreadId = `thread_${currentUser?.id || 'guest'}`;

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(defaultThreadId);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);

  const [selectedHazard, setSelectedHazard] = useState<HazardType>(initialHazard);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');
  const [tokensPerSecond, setTokensPerSecond] = useState<number | null>(null);
  const [activeModelName, setActiveModelName] = useState('Offline AI');
  const [modelModalVisible, setModelModalVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Offline Voice Chat State
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState<VoiceEngineMode>('unavailable');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const autoVoiceTriggeredRef = useRef(false);
  const initialPromptTriggeredRef = useRef(false);

  const getWelcomeMessage = (): DisplayMessage => ({
    id: 'welcome',
    role: 'assistant',
    content:
      language === 'hil'
        ? 'Maayong adlaw! Ako si BuliganAI, ang imo offline emergency assistant para sa Hinigaran. Pwede ka mag-type ukon magpindot sang mic para magpamangkot parte sa bagyo, baha, linog, sunog, landslide, evacuation centers, ukon hotlines.'
        : language === 'tl'
        ? 'Magandang araw! Ako si BuliganAI, ang iyong offline emergency assistant para sa Hinigaran, Negros Occidental. Maaari kang mag-type o pumindot ng mic para magtanong tungkol sa bagyo, baha, lindol, sunog, first aid, evacuation centers, o emergency hotlines.'
        : 'Hello! I am BuliganAI, your offline emergency assistant for Hinigaran, Negros Occidental. Type a message or tap the microphone to ask about typhoons, floods, earthquakes, fires, first aid, evacuation centers, or emergency hotlines.',
    timestamp: Date.now(),
  });

  const [messages, setMessages] = useState<DisplayMessage[]>([getWelcomeMessage()]);

  const refreshThreadsAndMessages = async (targetThreadId: string) => {
    try {
      let allThreads = await listChatThreads();
      if (!allThreads.some((t) => t.id === targetThreadId)) {
        await createChatThread(
          targetThreadId,
          `${currentUser?.fullName || 'Citizen'} Chat`,
          'general'
        );
        allThreads = await listChatThreads();
      }
      setThreads(allThreads);

      const saved = await getMessagesByThread(targetThreadId);
      if (saved.length > 0) {
        setMessages(
          saved.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.created_at,
          }))
        );
      } else {
        setMessages([getWelcomeMessage()]);
      }
    } catch (err) {
      logger.warn('Could not load chat history from SQLite', err);
    }
  };

  useEffect(() => {
    refreshThreadsAndMessages(activeThreadId);
  }, [activeThreadId, language]);

  // Fixed startup auto-load: ONLY loads an ACTIVATED & valid downloaded model
  useEffect(() => {
    const autoLoad = async () => {
      if (!llmEngine.isNativeAvailable() || llmEngine.getState().isModelLoaded) return;
      try {
        const installed = await findFirstActivatedInstalledModel();
        if (installed) {
          const ok = await llmEngine.loadModel(
            installed.localPath,
            installed.model.architecture,
            2048,
            installed.model.id
          );
          if (ok) {
            setActiveModelName(installed.model.name);
          }
        }
      } catch (err) {
        logger.warn('Startup auto-load skipped (will route on demand):', err);
      }
    };
    void autoLoad();
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      void voiceEngine.release();
      stopSpeaking();
    };
  }, []);

  const persistMessage = async (msg: DisplayMessage) => {
    try {
      await addMessage(msg.id, activeThreadId, msg.role, msg.content, 0);
    } catch (err) {
      logger.warn('Failed to persist message to SQLite', err);
    }
  };

  const handleCreateNewChat = async () => {
    const newId = `thread_${Date.now()}`;
    const title = `Chat ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    await createChatThread(newId, title, selectedHazard);
    setActiveThreadId(newId);
    setHistoryModalVisible(false);
  };

  const handleDeleteThread = async (threadIdToDelete: string) => {
    await deleteChatThread(threadIdToDelete);
    const remaining = await listChatThreads();
    if (remaining.length > 0) {
      setActiveThreadId(remaining[0].id);
      setThreads(remaining);
    } else {
      await refreshThreadsAndMessages(defaultThreadId);
      setActiveThreadId(defaultThreadId);
    }
  };

  const handleClearCurrentChat = async () => {
    await clearMessagesByThread(activeThreadId);
    setMessages([getWelcomeMessage()]);
    setHistoryModalVisible(false);
  };

  const handleStopGeneration = async () => {
    await llmEngine.stopGeneration();
    stopSpeaking();
    if (streamingToken.trim()) {
      const partialMsg: DisplayMessage = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: `${streamingToken.trim()} [Stopped]`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, partialMsg]);
      void persistMessage(partialMsg);
    }
    setStreamingToken('');
    setIsGenerating(false);
  };

  const submitQuery = async (rawQuery: string, fromVoice: boolean = false) => {
    const query = rawQuery.trim();
    if (!query || isGenerating) return;

    const userMsg: DisplayMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    void persistMessage(userMsg);
    setInputText('');
    setVoiceTranscript('');
    setStreamingToken('');
    setIsGenerating(true);

    try {
      const safety = evaluateSafetyGuardrails(query, language, 'citizen');
      if (safety.decision !== 'allow') {
        const blockedMsg: DisplayMessage = {
          id: `assistant_${Date.now()}`,
          role: 'assistant',
          content: safety.refusalMessage || 'Blocked by AI Safety Guardrails.',
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, blockedMsg]);
        void persistMessage(blockedMsg);
        if (fromVoice && autoSpeakVoice) speakOfflineText(blockedMsg.content, language);
        return;
      }

      if (llmEngine.isNativeAvailable()) {
        const activatedIds = await getActivatedModelIds();
        const rankedModels = rankActivatedModelsForQuery(activatedIds, language, query);
        const ragContext = await buildMultiFacetHinigaranContext(query, selectedHazard);
        const langDirective = getLanguageDirective(language);

        for (const candidate of rankedModels) {
          try {
            const downloaded = await isModelDownloaded(candidate.filename, candidate.minBytes);
            if (!downloaded) continue;

            if (llmEngine.getState().activeModelId !== candidate.id) {
              const loaded = await llmEngine.loadModel(
                getModelLocalPath(candidate.filename),
                candidate.architecture,
                2048,
                candidate.id
              );
              if (!loaded) continue;
              setActiveModelName(candidate.name);
            }

            let liveBuffer = '';
            const llmResult = await llmEngine.generateResponse(
              [
                { role: 'system', content: `${HINIGARAN_SYSTEM_PROMPT}\n\n${langDirective}` },
                ...messages
                  .filter((m) => m.id !== 'welcome')
                  .slice(-2)
                  .map((m) => ({ role: m.role, content: m.content })),
                { role: 'user', content: query },
              ],
              ragContext,
              { temperature: 0.35, maxTokens: 320 },
              (token) => {
                liveBuffer += token;
                setStreamingToken(liveBuffer);
              }
            );

            if (llmResult.text && llmResult.text.length > 0) {
              setTokensPerSecond(llmResult.tokensPerSecond);
              const aiMsg: DisplayMessage = {
                id: `assistant_${Date.now()}`,
                role: 'assistant',
                content: llmResult.text,
                timestamp: Date.now(),
              };
              setMessages((prev) => [...prev, aiMsg]);
              void persistMessage(aiMsg);
              if (fromVoice && autoSpeakVoice) speakOfflineText(aiMsg.content, language);
              return;
            }
          } catch (llmErr) {
            logger.warn(
              `Model ${candidate.name} failed, trying next activated model or offline RAG`,
              llmErr
            );
            setStreamingToken('');
          }
        }
      }

      const result = await generateOfflineScenarioResponse(query, selectedHazard, language);
      const fallbackMsg: DisplayMessage = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: result.answer,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      void persistMessage(fallbackMsg);
      if (fromVoice && autoSpeakVoice) speakOfflineText(fallbackMsg.content, language);
    } finally {
      setStreamingToken('');
      setIsGenerating(false);
    }
  };

  const handleToggleMic = async () => {
    if (isListening) {
      const captured = await voiceEngine.stopListening({
        onFinalResult: (finalText) => {
          setIsListening(false);
          setVoiceTranscript('');
          if (finalText.trim()) {
            void submitQuery(finalText, true);
          }
        },
        onEnd: () => {
          setIsListening(false);
        },
      });
      setIsListening(false);
      if (captured && captured.trim()) {
        setVoiceTranscript('');
        void submitQuery(captured, true);
      }
      return;
    }

    stopSpeaking();
    setVoiceTranscript('');
    setIsListening(true);

    const mode = await voiceEngine.startListening(language, {
      onModeChange: (m) => setVoiceMode(m),
      onPartialResult: (partial) => {
        setVoiceTranscript(partial);
        setInputText(partial);
      },
      onFinalResult: (finalText) => {
        setIsListening(false);
        setVoiceTranscript('');
        if (finalText.trim()) {
          void submitQuery(finalText, true);
        }
      },
      onError: (msg) => {
        setIsListening(false);
        setVoiceTranscript('');
        Alert.alert('Voice Input', msg);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });

    if (mode === 'unavailable') {
      setIsListening(false);
    }
  };

  // Optional auto-launch from Dashboard Bento cards
  useEffect(() => {
    if (autoStartVoice && !autoVoiceTriggeredRef.current) {
      autoVoiceTriggeredRef.current = true;
      const timer = setTimeout(() => void handleToggleMic(), 300);
      return () => clearTimeout(timer);
    }
  }, [autoStartVoice]);

  useEffect(() => {
    if (initialPrompt && !initialPromptTriggeredRef.current) {
      initialPromptTriggeredRef.current = true;
      const timer = setTimeout(() => void submitQuery(initialPrompt, false), 250);
      return () => clearTimeout(timer);
    }
  }, [initialPrompt]);

  return (
    <SafeScreen>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        {/* Minimalist Modern Header */}
        <View style={[styles.header, { borderBottomColor: theme.border }]}>
          <Pressable
            style={[
              styles.circleBtn,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={onBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back to Dashboard"
          >
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
              BuliganAI
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSubtle }]} numberOfLines={1}>
              Hinigaran • {tokensPerSecond ? `${tokensPerSecond} tok/s` : '100% Offline'}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <Pressable
              style={[
                styles.circleBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={() => setHistoryModalVisible(true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Open chat history"
            >
              <Ionicons name="chatbubbles-outline" size={18} color={theme.text} />
            </Pressable>
            <Pressable
              style={[
                styles.modelPill,
                { backgroundColor: theme.bentoVoiceBg, borderColor: theme.border },
              ]}
              onPress={() => setModelModalVisible(true)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Open model & voice manager"
            >
              <Ionicons name="hardware-chip-outline" size={14} color={theme.bentoVoiceText} />
              <Text
                style={[styles.modelPillText, { color: theme.bentoVoiceText }]}
                numberOfLines={1}
              >
                {activeModelName.split(' ')[0]}
              </Text>
            </Pressable>
          </View>
        </View>

        <HazardSelector selectedHazard={selectedHazard} onSelectHazard={setSelectedHazard} />

        <StreamingMessageList
          messages={messages}
          streamingToken={streamingToken}
          isGenerating={isGenerating}
        />

        {/* Quick Dial hidden while keyboard is open */}
        {keyboardHeight === 0 && (
          <View style={styles.dialWrap}>
            <EmergencyQuickDial />
          </View>
        )}

        {/* Live Voice Recording Banner */}
        {isListening && (
          <View
            style={[
              styles.listeningBanner,
              { backgroundColor: theme.dangerBg, borderColor: theme.danger },
            ]}
          >
            <Ionicons name="radio" size={16} color={theme.danger} />
            <Text style={[styles.listeningText, { color: theme.danger }]} numberOfLines={2}>
              {voiceTranscript
                ? `"${voiceTranscript}"`
                : `Listening (${voiceMode === 'whisper' ? 'Offline Whisper' : 'Device STT'})... Tap mic to send`}
            </Text>
          </View>
        )}

        {/* Modern Pill Composer (Arobix + PulseAI style) */}
        <View
          style={[
            styles.composerOuter,
            { backgroundColor: theme.bg },
            keyboardHeight > 0 && { marginBottom: keyboardHeight },
          ]}
        >
          <View
            style={[
              styles.composerPill,
              { backgroundColor: theme.inputBg, borderColor: theme.border },
            ]}
          >
            <TextInput
              style={[styles.input, { color: theme.text }]}
              value={inputText}
              onChangeText={setInputText}
              placeholder={
                language === 'hil'
                  ? 'Pamangkot ukon pindot mic...'
                  : language === 'tl'
                  ? 'Magtanong o pindutin ang mic...'
                  : 'Ask anything or tap mic...'
              }
              placeholderTextColor={theme.textSubtle}
              returnKeyType="send"
              onSubmitEditing={() => void submitQuery(inputText, false)}
              accessibilityLabel="Message input field"
            />

            <Pressable
              style={[
                styles.micButton,
                {
                  backgroundColor: isListening ? theme.danger : theme.bentoVoiceBg,
                },
              ]}
              onPress={() => void handleToggleMic()}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={isListening ? 'Stop voice recording and send' : 'Start voice input'}
            >
              <Ionicons
                name={isListening ? 'stop' : 'mic'}
                size={19}
                color={isListening ? '#FFFFFF' : theme.bentoVoiceText}
              />
            </Pressable>

            {isGenerating ? (
              <Pressable
                style={[styles.sendCircle, { backgroundColor: theme.danger }]}
                onPress={handleStopGeneration}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Stop AI generation"
              >
                <Ionicons name="stop" size={18} color="#FFFFFF" />
              </Pressable>
            ) : (
              <Pressable
                style={[
                  styles.sendCircle,
                  {
                    backgroundColor: inputText.trim() ? theme.primary : theme.surfaceMuted,
                  },
                ]}
                disabled={!inputText.trim()}
                onPress={() => void submitQuery(inputText, false)}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                <Ionicons
                  name="paper-plane"
                  size={17}
                  color={inputText.trim() ? theme.onPrimary : theme.textSubtle}
                />
              </Pressable>
            )}
          </View>
        </View>

        <ModelManagerModal
          visible={modelModalVisible}
          activeModel={activeModelName}
          onModelLoaded={(name) => setActiveModelName(name)}
          onModelUnloaded={() => {
            setActiveModelName('Offline AI');
            setTokensPerSecond(null);
          }}
          onClose={() => setModelModalVisible(false)}
        />

        <ChatHistoryModal
          visible={historyModalVisible}
          threads={threads}
          activeThreadId={activeThreadId}
          onSelectThread={(id) => setActiveThreadId(id)}
          onCreateNewChat={handleCreateNewChat}
          onDeleteThread={handleDeleteThread}
          onClearCurrentChat={handleClearCurrentChat}
          onClose={() => setHistoryModalVisible(false)}
        />
      </View>
    </SafeScreen>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 96,
  },
  modelPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  dialWrap: {
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  listeningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  listeningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  composerOuter: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 10,
  },
  composerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  micButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
