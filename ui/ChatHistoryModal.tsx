import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatThread } from '../memory/sessionRepository';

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
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={styles.header}>
            <Text style={styles.title}>💬 Chat Sessions</Text>
            <TouchableOpacity style={styles.newChatBtn} onPress={onCreateNewChat}>
              <Text style={styles.newChatText}>+ New Chat</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {threads.map((t) => {
              const isActive = t.id === activeThreadId;
              return (
                <View key={t.id} style={[styles.row, isActive && styles.rowActive]}>
                  <TouchableOpacity
                    style={styles.rowMain}
                    onPress={() => {
                      onSelectThread(t.id);
                      onClose();
                    }}
                  >
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {isActive ? '🟢 ' : '💬 '}
                      {t.title}
                    </Text>
                    <Text style={styles.rowDate}>
                      {new Date(t.updated_at).toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.delBtn}
                    onPress={() => confirmDelete(t)}
                    accessibilityLabel={`Delete chat ${t.title}`}
                  >
                    <Text style={styles.delText}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.clearBtn} onPress={confirmClear}>
              <Text style={styles.clearText}>Clear Current Chat</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#334155',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  newChatBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  newChatText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  list: {
    maxHeight: 320,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  rowActive: {
    borderColor: '#38BDF8',
    backgroundColor: '#172554',
  },
  rowMain: {
    flex: 1,
  },
  rowTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
  },
  rowDate: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  delBtn: {
    padding: 8,
  },
  delText: {
    fontSize: 16,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  clearBtn: {
    flex: 1,
    backgroundColor: '#450A0A',
    borderWidth: 1,
    borderColor: '#DC2626',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearText: {
    color: '#FCA5A5',
    fontWeight: '700',
    fontSize: 13,
  },
  closeBtn: {
    flex: 1,
    backgroundColor: '#334155',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
