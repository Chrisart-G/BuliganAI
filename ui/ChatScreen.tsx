import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Platform,
} from 'react-native';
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
import { buildMultiFacetHinigaranContext } from '../memory/multiFacetRag';
import {
  findFirstInstalledModel,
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
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ onBack }) => {
  const { language } = useSettings();
  const { currentUser } = useAuth();
  const defaultThreadId = `thread_${currentUser?.id || 'guest'}`;

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(defaultThreadId);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);

  const [selectedHazard, setSelectedHazard] = useState<HazardType>('all');
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');
  const [tokensPerSecond, setTokensPerSecond] = useState<number | null>(null);
  const [activeModelName, setActiveModelName] = useState('Offline AI Brain');
  const [modelModalVisible, setModelModalVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const getWelcomeMessage = (): DisplayMessage => ({
    id: 'welcome',
    role: 'assistant',
    content:
      language === 'hil'
        ? 'Maayong adlaw! Ako si BuliganAI, ang imo offline emergency assistant para sa Hinigaran. Pwede ka kapamangkot parte sa bagyo, baha, linog, sunog, landslide, emergency hotlines, ukon evacuation centers.'
        : language === 'tl'
        ? 'Magandang araw! Ako si BuliganAI, ang iyong offline emergency assistant para sa Hinigaran, Negros Occidental. Maaari kang magtanong tungkol sa bagyo, baha, lindol, sunog, first aid, evacuation centers, o emergency hotlines.'
        : 'Hello! I am BuliganAI, your offline emergency assistant for Hinigaran, Negros Occidental. Ask me about typhoons, floods, earthquakes, fires, first aid, evacuation centers, or emergency hotlines.',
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

  // Auto-load first activated/installed GGUF model on startup (Standalone APK)
  useEffect(() => {
    const autoLoad = async () => {
      if (!llmEngine.isNativeAvailable() || llmEngine.getState().isModelLoaded) return;
      try {
        const installed = await findFirstInstalledModel();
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
    autoLoad();
  }, []);

  // Exact Android/iOS keyboard height listener so keyboard NEVER covers input box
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
    if (streamingToken.trim()) {
      const partialMsg: DisplayMessage = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: `${streamingToken.trim()} [Stopped]`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, partialMsg]);
      persistMessage(partialMsg);
    }
    setStreamingToken('');
    setIsGenerating(false);
  };

  const handleSend = async () => {
    const query = inputText.trim();
    if (!query || isGenerating) return;

    const userMsg: DisplayMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    persistMessage(userMsg);
    setInputText('');
    setStreamingToken('');
    setIsGenerating(true);

    try {
      // Step 1: Always enforce AI Safety Guardrails first
      const safety = evaluateSafetyGuardrails(query, language, 'citizen');
      if (safety.decision !== 'allow') {
        const blockedMsg: DisplayMessage = {
          id: `assistant_${Date.now()}`,
          role: 'assistant',
          content: safety.refusalMessage || 'Blocked by AI Safety Guardrails.',
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, blockedMsg]);
        persistMessage(blockedMsg);
        return;
      }

      // Step 2: Smart Multi-Model Router — try activated GGUF models in best-fit order
      if (llmEngine.isNativeAvailable()) {
        const activatedIds = await getActivatedModelIds();
        const rankedModels = rankActivatedModelsForQuery(activatedIds, language, query);
        const ragContext = await buildMultiFacetHinigaranContext(query, selectedHazard);
        const langDirective = getLanguageDirective(language);

        for (const candidate of rankedModels) {
          try {
            const downloaded = await isModelDownloaded(candidate.filename);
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
              persistMessage(aiMsg);
              return;
            }
          } catch (llmErr) {
            logger.warn(`Model ${candidate.name} failed, trying next activated model or offline RAG`, llmErr);
            setStreamingToken('');
          }
        }
      }

      // Step 3: Verified Offline RAG Fallback
      const result = await generateOfflineScenarioResponse(query, selectedHazard, language);
      const fallbackMsg: DisplayMessage = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: result.answer,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      persistMessage(fallbackMsg);
    } finally {
      setStreamingToken('');
      setIsGenerating(false);
    }
  };

  return (
    <SafeScreen>
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {onBack ? (
              <TouchableOpacity
                style={styles.backButton}
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Back to Dashboard"
              >
                <Text style={styles.backButtonText}>←</Text>
              </TouchableOpacity>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>BuliganAI</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                Hinigaran • 100% Offline
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.historyBtn}
              onPress={() => setHistoryModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Open chat history"
            >
              <Text style={styles.historyBtnText}>💬</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modelBadge}
              onPress={() => setModelModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Open model configuration"
            >
              <Text style={styles.modelBadgeText} numberOfLines={1}>
                {tokensPerSecond ? `${tokensPerSecond} tok/s` : activeModelName}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Hazard Quick Selectors */}
        <HazardSelector selectedHazard={selectedHazard} onSelectHazard={setSelectedHazard} />

        {/* Message Stream with Auto-Scroll & Scroll-to-Bottom Button */}
        <StreamingMessageList
          messages={messages}
          streamingToken={streamingToken}
          isGenerating={isGenerating}
        />

        {/* Speed Dial Contacts (hidden while typing so keyboard never covers input) */}
        {keyboardHeight === 0 && <EmergencyQuickDial />}

        {/* Input Bar with explicit keyboard height lift + Stop Generation Button */}
        <View style={[styles.inputContainer, keyboardHeight > 0 && { marginBottom: keyboardHeight }]}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder={
              language === 'hil'
                ? 'Pamangkot parte sa emerhensya...'
                : language === 'tl'
                ? 'Magtanong tungkol sa emerhensya...'
                : 'Ask about emergencies or Hinigaran...'
            }
            placeholderTextColor="#64748B"
            returnKeyType="send"
            onSubmitEditing={handleSend}
            accessibilityLabel="Message input field"
          />
          {isGenerating ? (
            <TouchableOpacity
              style={styles.stopButton}
              onPress={handleStopGeneration}
              accessibilityRole="button"
              accessibilityLabel="Stop AI generation"
            >
              <Text style={styles.sendButtonText}>⏹ Stop</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              disabled={!inputText.trim()}
              onPress={handleSend}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <Text style={styles.sendButtonText}>Send</Text>
            </TouchableOpacity>
          )}
        </View>

        <ModelManagerModal
          visible={modelModalVisible}
          activeModel={activeModelName}
          onModelLoaded={(name) => setActiveModelName(name)}
          onModelUnloaded={() => {
            setActiveModelName('Offline AI Brain');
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
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    gap: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '500',
  },
  historyBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyBtnText: {
    fontSize: 15,
  },
  modelBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    maxWidth: 120,
  },
  modelBadgeText: {
    color: '#A5B4FC',
    fontSize: 11,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sendButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 18,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#334155',
    opacity: 0.6,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
