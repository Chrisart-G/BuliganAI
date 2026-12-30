import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../core/SettingsContext';
import { speakOfflineText, stopSpeaking } from '../engine/voiceEngine';

export interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

interface StreamingMessageListProps {
  messages: DisplayMessage[];
  streamingToken?: string;
  isGenerating?: boolean;
}

export const StreamingMessageList: React.FC<StreamingMessageListProps> = ({
  messages,
  streamingToken,
  isGenerating,
}) => {
  const { theme, language } = useSettings();
  const listRef = useRef<FlatList<DisplayMessage>>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const scrollToBottom = (animated: boolean = true) => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated });
    }, 50);
  };

  useEffect(() => {
    scrollToBottom(true);
  }, [messages.length, streamingToken, isGenerating]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const distanceFromBottom = contentSize.height - (layoutMeasurement.height + contentOffset.y);
    setShowScrollBottom(distanceFromBottom > 120);
  };

  const handleToggleSpeak = (msg: DisplayMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    speakOfflineText(msg.content, language, () => {
      setSpeakingId((curr) => (curr === msg.id ? null : curr));
    });
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: theme.bg }]}>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onScroll={handleScroll}
        scrollEventThrottle={100}
        onContentSizeChange={() => {
          if (!showScrollBottom) {
            listRef.current?.scrollToEnd({ animated: false });
          }
        }}
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          const isSystem = item.role === 'system';
          const isSpeaking = speakingId === item.id;

          if (isSystem) {
            return (
              <View
                style={[
                  styles.systemBubble,
                  { backgroundColor: theme.warningBg, borderColor: theme.warning },
                ]}
              >
                <Text style={[styles.systemText, { color: theme.warning }]} selectable>
                  {item.content}
                </Text>
              </View>
            );
          }

          return (
            <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
              {!isUser && (
                <View style={[styles.avatarBadge, { backgroundColor: theme.bentoVoiceBg }]}>
                  <Ionicons name="shield-checkmark" size={14} color={theme.bentoVoiceText} />
                </View>
              )}

              <View
                style={[
                  styles.bubble,
                  isUser
                    ? {
                        backgroundColor: theme.userBubbleBg,
                        borderBottomRightRadius: 6,
                      }
                    : {
                        backgroundColor: theme.assistantBubbleBg,
                        borderColor: theme.border,
                        borderWidth: 1,
                        borderBottomLeftRadius: 6,
                      },
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    { color: isUser ? theme.userBubbleText : theme.assistantBubbleText },
                  ]}
                  selectable
                >
                  {item.content}
                </Text>

                {!isUser && (
                  <View style={styles.msgFooter}>
                    <Pressable
                      style={[
                        styles.speakBtn,
                        {
                          backgroundColor: isSpeaking ? theme.accentPurple : theme.surfaceMuted,
                        },
                      ]}
                      onPress={() => handleToggleSpeak(item)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={isSpeaking ? 'Stop reading aloud' : 'Read message aloud'}
                    >
                      <Ionicons
                        name={isSpeaking ? 'stop' : 'volume-high-outline'}
                        size={13}
                        color={isSpeaking ? '#FFFFFF' : theme.textMuted}
                      />
                      <Text
                        style={[
                          styles.speakBtnText,
                          { color: isSpeaking ? '#FFFFFF' : theme.textMuted },
                        ]}
                      >
                        {isSpeaking ? 'Stop' : 'Listen'}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          isGenerating ? (
            <View style={[styles.row, styles.rowAssistant]}>
              <View style={[styles.avatarBadge, { backgroundColor: theme.bentoVoiceBg }]}>
                <Ionicons name="sparkles" size={14} color={theme.bentoVoiceText} />
              </View>
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: theme.assistantBubbleBg,
                    borderColor: theme.accentPurple,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderBottomLeftRadius: 6,
                  },
                ]}
              >
                <Text style={[styles.messageText, { color: theme.assistantBubbleText }]}>
                  {streamingToken || 'Thinking & checking Hinigaran offline data...'}
                </Text>
              </View>
            </View>
          ) : undefined
        }
      />

      {showScrollBottom && (
        <Pressable
          style={[
            styles.scrollBottomBtn,
            { backgroundColor: theme.primary, borderColor: theme.border },
          ]}
          onPress={() => scrollToBottom(true)}
          accessibilityRole="button"
          accessibilityLabel="Scroll to latest message"
        >
          <Ionicons name="arrow-down" size={14} color={theme.onPrimary} />
          <Text style={[styles.scrollBottomText, { color: theme.onPrimary }]}>Latest</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    position: 'relative',
  },
  list: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  rowUser: {
    justifyContent: 'flex-end',
  },
  rowAssistant: {
    justifyContent: 'flex-start',
  },
  avatarBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 20,
  },
  systemBubble: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  systemText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  msgFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  speakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  speakBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scrollBottomBtn: {
    position: 'absolute',
    right: 16,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 4,
  },
  scrollBottomText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
