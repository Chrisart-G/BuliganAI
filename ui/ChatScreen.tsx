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
import { SafeScreen } from './SafeScreen';
import { generateOfflineScenarioResponse } from '../engine/offlineResponder';
import { evaluateSafetyGuardrails } from '../engine/aiSafetyGuard';
import { llmEngine } from '../engine/llmEngine';
import { HINIGARAN_SYSTEM_PROMPT } from '../engine/promptTemplates';
import { buildMultiFacetHinigaranContext } from '../memory/multiFacetRag';
import { findFirstInstalledModel } from '../core/modelManager';
import { createChatThread, listChatThreads } from '../memory/sessionRepository';
import { addMessage, getMessagesByThread } from '../memory/messageRepository';
import { useSettings } from '../core/SettingsContext';
import { useAuth } from '../core/AuthContext';
import { logger } from '../core/logger';

interface ChatScreenProps {
  onBack?: () => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ onBack }) => {
  const { language } = useSettings();
  const { currentUser } = useAuth();
  const threadId = `thread_${currentUser?.id || 'guest'}`;

  const [selectedHazard, setSelectedHazard] = useState<HazardType>('all');
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');
  const [tokensPerSecond, setTokensPerSecond] = useState<number | null>(null);
  const [activeModelName, setActiveModelName] = useState('Offline AI Brain');
  const [modelModalVisible, setModelModalVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const welcomeMessage: DisplayMessage = {
    id: 'welcome',
    role: 'assistant',
    content:
      language === 'hil'
        ? 'Maayong adlaw! Ako si BuliganAI, ang imo offline emergency assistant para sa Hinigaran. Pwede ka kapamangkot parte sa bagyo, baha, linog, sunog, landslide, emergency hotlines, ukon evacuation centers.'
        : 'Hello! I am BuliganAI, your offline emergency assistant for Hinigaran, Negros Occidental. Ask me about typhoons, floods, earthquakes, fires, first aid, evacuation centers, or emergency hotlines.',
    timestamp: Date.now(),
  };

  const [messages, setMessages] = useState<DisplayMessage[]>([welcomeMessage]);

  // 1. Load saved local SQLite chat history for this user
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const threads = await listChatThreads();
        if (!threads.some((t) => t.id === threadId)) {
          await createChatThread(threadId, `${currentUser?.fullName || 'Citizen'} Chat`, 'general');
        }
        const saved = await getMessagesByThread(threadId);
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
          setMessages([welcomeMessage]);
        }
      } catch (err) {
        logger.warn('Could not load chat history from SQLite', err);
      }
    };
    loadHistory();
  }, [threadId, language]);

  // 2. Auto-load any previously downloaded GGUF model on startup (Standalone APK)
  useEffect(() => {
    const autoLoad = async () => {
      if (!llmEngine.isNativeAvailable() || llmEngine.getState().isModelLoaded) return;
      const installed = await findFirstInstalledModel();
      if (installed) {
        const ok = await llmEngine.loadModel(
          installed.localPath,
          installed.model.architecture,
          2048
        );
        if (ok) {
          setActiveModelName(installed.model.name);
        }
      }
    };
    autoLoad();
  }, []);

  // 3. Exact Android/iOS keyboard height listener so keyboard NEVER covers input box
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
      await addMessage(msg.id, threadId, msg.role, msg.content, 0);
    } catch (err) {
      logger.warn('Failed to persist message to SQLite', err);
    }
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

      // Step 2: If native llama.rn GGUF model is loaded, stream live tokens with Multi-Facet Hinigaran RAG
      if (llmEngine.getState().isModelLoaded) {
        try {
          const ragContext = await buildMultiFacetHinigaranContext(query, selectedHazard);
          const langDirective =
            language === 'hil'
              ? 'STRICT LANGUAGE RULE: Respond ONLY in Hiligaynon (Ilonggo) spoken in Negros Occidental (use words like "indi", "kag", "sang", "gid", "pwede"). Do NOT use Tagalog.'
              : 'STRICT LANGUAGE RULE: Respond ONLY in clear, natural English. Do NOT use Tagalog, Filipino, or Hiligaynon.';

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
          logger.error('llama.rn generation error, falling back to verified offline RAG', llmErr);
          // Gracefully fall through to verified offline responder instead of showing a dead error!
        }
      }

      // Step 3: Verified Offline RAG Fallback (Expo Go or if llama.rn fails)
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
            <View>
              <Text style={styles.title}>BuliganAI</Text>
              <Text style={styles.subtitle}>Hinigaran Disaster Assistant • 100% Offline</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.modelBadge}
            onPress={() => setModelModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Open model configuration"
          >
            <Text style={styles.modelBadgeText}>
              {tokensPerSecond ? `${tokensPerSecond} tok/s` : activeModelName}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Hazard Quick Selectors */}
        <HazardSelector selectedHazard={selectedHazard} onSelectHazard={setSelectedHazard} />

        {/* Message Stream */}
        <StreamingMessageList
          messages={messages}
          streamingToken={streamingToken}
          isGenerating={isGenerating}
        />

        {/* Speed Dial Contacts (hidden while typing so keyboard never covers input) */}
        {keyboardHeight === 0 && <EmergencyQuickDial />}

        {/* Input Bar with explicit keyboard height lift */}
        <View style={[styles.inputContainer, keyboardHeight > 0 && { marginBottom: keyboardHeight }]}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder={
              language === 'hil'
                ? 'Pamangkot parte sa emerhensya...'
                : 'Ask about emergencies or Hinigaran...'
            }
            placeholderTextColor="#64748B"
            returnKeyType="send"
            onSubmitEditing={handleSend}
            accessibilityLabel="Message input field"
          />
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || isGenerating) && styles.sendButtonDisabled]}
            disabled={!inputText.trim() || isGenerating}
            onPress={handleSend}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>

        <ModelManagerModal
          visible={modelModalVisible}
          activeModel={activeModelName}
          onModelLoaded={(name) => setActiveModelName(name)}
          onClose={() => setModelModalVisible(false)}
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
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
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  modelBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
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
