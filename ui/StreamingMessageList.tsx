import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';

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
  return (
    <FlatList
      data={messages}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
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
            <Text style={styles.assistantText}>{streamingToken || 'Thinking & retrieving offline protocol...'}</Text>
          </View>
        ) : undefined
      }
    />
  );
};

const styles = StyleSheet.create({
  list: {
    padding: 16,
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
});
