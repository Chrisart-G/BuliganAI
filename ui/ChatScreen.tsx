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
import { useSettings } from '../core/SettingsContext';

interface ChatScreenProps {
  onBack?: () => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ onBack }) => {
  const { language } = useSettings();
  const [selectedHazard, setSelectedHazard] = useState<HazardType>('all');
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [modelModalVisible, setModelModalVisible] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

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
    setIsGenerating(true);

    try {
      const result = await generateOfflineScenarioResponse(query, selectedHazard, language);
      const assistantMsg: DisplayMessage = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: result.answer,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const errorMsg: DisplayMessage = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content:
          'Pasensya, may teknikal nga problema sa pagkuha sang impormasyon. Para sa emerhensya, tawgi gilayon ang MDRRMO Hinigaran sa 0920-918-2838.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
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
            <Text style={styles.modelBadgeText}>Gemma 3n E2B</Text>
          </TouchableOpacity>
        </View>

        {/* Hazard Quick Selectors */}
        <HazardSelector selectedHazard={selectedHazard} onSelectHazard={setSelectedHazard} />

        {/* Message Stream */}
        <StreamingMessageList messages={messages} isGenerating={isGenerating} />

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
          activeModel="gemma-3n-e2b-q4_k_m.gguf"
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
