import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';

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
  const listRef = useRef<FlatList<DisplayMessage>>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const scrollToBottom = (animated: boolean = true) => {
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated });
    }, 50);
  };

  // Auto-scroll to latest whenever messages change or tokens stream
  useEffect(() => {
    scrollToBottom(true);
  }, [messages.length, streamingToken, isGenerating]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const distanceFromBottom = contentSize.height - (layoutMeasurement.height + contentOffset.y);
    setShowScrollBottom(distanceFromBottom > 120);
  };

  return (
    <View style={styles.wrapper}>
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

          return (
            <View
              style={[
                styles.bubble,
                isUser ? styles.userBubble : isSystem ? styles.systemBubble : styles.assistantBubble,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  isUser ? styles.userText : isSystem ? styles.systemText : styles.assistantText,
                ]}
                selectable
              >
                {item.content}
              </Text>
            </View>
          );
        }}
        ListFooterComponent={
          isGenerating ? (
            <View style={[styles.bubble, styles.assistantBubble, styles.streamingBubble]}>
              <Text style={styles.assistantText}>
                {streamingToken || 'Thinking & retrieving Hinigaran offline data...'}
              </Text>
            </View>
          ) : undefined
        }
      />

      {showScrollBottom && (
        <TouchableOpacity
          style={styles.scrollBottomBtn}
          onPress={() => scrollToBottom(true)}
          accessibilityRole="button"
          accessibilityLabel="Scroll to latest message"
        >
          <Text style={styles.scrollBottomText}>↓ Latest</Text>
        </TouchableOpacity>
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
  bubble: {
    maxWidth: '85%',
    padding: 12,
    borderRadius: 16,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563EB',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E293B',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#334155',
  },
  systemBubble: {
    alignSelf: 'center',
    backgroundColor: '#451A03',
    borderColor: '#B45309',
    borderWidth: 1,
  },
  streamingBubble: {
    opacity: 0.9,
    borderStyle: 'dashed',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userText: {
    color: '#FFFFFF',
  },
  assistantText: {
    color: '#F1F5F9',
  },
  systemText: {
    color: '#FDE68A',
    fontSize: 12,
    textAlign: 'center',
  },
  scrollBottomBtn: {
    position: 'absolute',
    right: 16,
    bottom: 12,
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#60A5FA',
  },
  scrollBottomText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
