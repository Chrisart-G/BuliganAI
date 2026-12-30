import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatThread } from '../memory/sessionRepository';
import { useSettings } from '../core/SettingsContext';

interface ChatHistoryModalProps {
  visible: boolean;
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onCreateNewChat: () => void;
  onDeleteThread: (threadId: string) => void;
  onClearCurrentChat: () => void;
  onClose: () => void;
}

export const ChatHistoryModal: React.FC<ChatHistoryModalProps> = ({
  visible,
  threads,
  activeThreadId,
  onSelectThread,
  onCreateNewChat,
  onDeleteThread,
  onClearCurrentChat,
  onClose,
}) => {
  const { theme } = useSettings();
  const insets = useSafeAreaInsets();

  const confirmDelete = (thread: ChatThread) => {
    Alert.alert('Delete Chat?', `Delete "${thread.title}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDeleteThread(thread.id) },
    ]);
  };

  const confirmClear = () => {
    Alert.alert('Clear Current Chat?', 'Remove all messages in this conversation?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: onClearCurrentChat },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.overlayBg }]}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>Chat Sessions</Text>
            <Pressable
              style={[styles.newChatBtn, { backgroundColor: theme.primary }]}
              onPress={onCreateNewChat}
              accessibilityRole="button"
              accessibilityLabel="Start new chat session"
            >
              <Ionicons name="add" size={16} color={theme.onPrimary} />
              <Text style={[styles.newChatText, { color: theme.onPrimary }]}>New Chat</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {threads.map((t) => {
              const isActive = t.id === activeThreadId;
              return (
                <View
                  key={t.id}
                  style={[
                    styles.row,
                    {
                      backgroundColor: isActive ? theme.bentoVoiceBg : theme.bg,
                      borderColor: isActive ? theme.accentPurple : theme.border,
                    },
                  ]}
                >
                  <Pressable
                    style={styles.rowMain}
                    onPress={() => {
                      onSelectThread(t.id);
                      onClose();
                    }}
                  >
                    <View style={styles.rowTitleWrap}>
                      <Ionicons
                        name={isActive ? 'chatbubble-ellipses' : 'chatbubble-outline'}
                        size={16}
                        color={isActive ? theme.bentoVoiceText : theme.textSubtle}
                      />
                      <Text
                        style={[
                          styles.rowTitle,
                          { color: isActive ? theme.bentoVoiceText : theme.text },
                        ]}
                        numberOfLines={1}
                      >
                        {t.title}
                      </Text>
                    </View>
                    <Text style={[styles.rowDate, { color: theme.textSubtle }]}>
                      {new Date(t.updated_at).toLocaleString()}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.delBtn}
                    hitSlop={8}
                    onPress={() => confirmDelete(t)}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete chat ${t.title}`}
                  >
                    <Ionicons name="trash-outline" size={18} color={theme.danger} />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.footerRow}>
            <Pressable
              style={[
                styles.clearBtn,
                { backgroundColor: theme.dangerBg, borderColor: theme.danger },
              ]}
              onPress={confirmClear}
            >
              <Text style={[styles.clearText, { color: theme.danger }]}>Clear Current</Text>
            </Pressable>
            <Pressable
              style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
              onPress={onClose}
            >
              <Text style={[styles.closeText, { color: theme.text }]}>Close</Text>
            </Pressable>
          </View>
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
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '80%',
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
  },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  newChatText: {
    fontWeight: '700',
    fontSize: 13,
  },
  list: {
    maxHeight: 320,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  rowMain: {
    flex: 1,
  },
  rowTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  rowDate: {
    fontSize: 11,
    marginTop: 3,
    marginLeft: 24,
  },
  delBtn: {
    padding: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  clearBtn: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
  },
  clearText: {
    fontWeight: '700',
    fontSize: 13,
  },
  closeBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
  },
  closeText: {
    fontWeight: '700',
    fontSize: 13,
  },
});
