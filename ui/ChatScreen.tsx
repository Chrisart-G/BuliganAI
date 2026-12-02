import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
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
import { useSettings } from '../core/SettingsContext';

interface ChatScreenProps {
  onBack?: () => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ onBack }) => {
  const { language } = useSettings();
  const [selectedHazard, setSelectedHazard] = useState<HazardType>('all');
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingToken, setStreamingToken] = useState('');
  const [tokensPerSecond, setTokensPerSecond] = useState<number | null>(null);
  const [activeModelName, setActiveModelName] = useState('Offline AI Brain');
  const [modelModalVisible, setModelModalVisible] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Auto-load any previously downloaded GGUF model on startup (Standalone APK)
  useEffect(() => {
    const autoLoad = async () => {
      if (!llmEngine.isNativeAvailable() || llmEngine.getState().isModelLoaded) return;
      const installed = await findFirstInstalledModel();
      if (installed) {
        const ok = await llmEngine.loadModel(
          installed.localPath,
          installed.model.architecture,
          1024
        );
        if (ok) {
          setActiveModelName(installed.model.name);
        }
      }
    };
    autoLoad();
  }, []);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const [messages, setMessages] = useState<DisplayMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Maayong adlaw! Ako si BuliganAI, ang imo offline disaster emergency assistant para sa Hinigaran. Pwede ka kapamangkot parte sa bagyo, baha, linog, sunog, landslide, emergency hotlines, ukon evacuation centers sa imo barangay.',
      timestamp: Date.now(),
    },
  ]);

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
    setInputText('');
    setStreamingToken('');
    setIsGenerating(true);

    try {
      // 1. Always enforce AI Safety Guardrails first
      const safety = evaluateSafetyGuardrails(query, language, 'citizen');
      if (safety.decision !== 'allow') {
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant_${Date.now()}`,
            role: 'assistant',
            content: safety.refusalMessage || 'Blocked by AI Safety Guardrails.',
            timestamp: Date.now(),
          },
        ]);
        return;
      }

      // 2. If native llama.rn GGUF model is loaded (Standalone APK), stream live tokens with Multi-Facet Hinigaran RAG
      if (llmEngine.getState().isModelLoaded) {
        const ragContext = await buildMultiFacetHinigaranContext(query, selectedHazard);
        const langDirective =
          language === 'hil'
            ? 'Respond in Hiligaynon (Ilonggo).'
            : 'Respond in clear English.';

        let liveBuffer = '';
        const llmResult = await llmEngine.generateResponse(
          [
            { role: 'system', content: `${HINIGARAN_SYSTEM_PROMPT}\n${langDirective}` },
            ...messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: query },
          ],
          ragContext,
          { temperature: 0.4, maxTokens: 256 },
          (token) => {
            liveBuffer += token;
            setStreamingToken(liveBuffer);
          }
        );

        setTokensPerSecond(llmResult.tokensPerSecond);
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant_${Date.now()}`,
            role: 'assistant',
            content: llmResult.text,
            timestamp: Date.now(),
          },
        ]);
        return;
      }

      // 3. Graceful Expo Go / Pre-Model Offline RAG Fallback
      const result = await generateOfflineScenarioResponse(query, selectedHazard, language);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant_${Date.now()}`,
          role: 'assistant',
          content: result.answer,
          timestamp: Date.now(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant_${Date.now()}`,
          role: 'assistant',
          content:
            'Pasensya, may teknikal nga problema sa pagkuha sang impormasyon. Para sa emerhensya, tawgi gilayon ang MDRRMO Hinigaran sa 0920-918-2838.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setStreamingToken('');
      setIsGenerating(false);
    }
  };

  return (
    <SafeScreen>
      <KeyboardAvoidingView
        style={styles.container}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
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
        {!isKeyboardVisible && <EmergencyQuickDial />}

        {/* Input Bar */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Pamangkot parte sa emerhensya..."
            placeholderTextColor="#64748B"
            returnKeyType="send"
            onSubmitEditing={handleSend}
            accessibilityLabel="Message input field"
          />
          <TouchableOpacity
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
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
      </KeyboardAvoidingView>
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
