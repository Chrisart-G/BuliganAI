import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarangayHinigaran, HINIGARAN_BARANGAYS } from '../core/userTypes';
import { useSettings } from '../core/SettingsContext';

interface BarangayPickerModalProps {
  visible: boolean;
  selected: BarangayHinigaran;
  onSelect: (barangay: BarangayHinigaran) => void;
  onClose: () => void;
}

export const BarangayPickerModal: React.FC<BarangayPickerModalProps> = ({
  visible,
  selected,
  onSelect,
  onClose,
}) => {
  const { theme } = useSettings();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HINIGARAN_BARANGAYS;
    return HINIGARAN_BARANGAYS.filter((b) => b.toLowerCase().includes(q));
  }, [query]);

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
            <View>
              <Text style={[styles.title, { color: theme.text }]}>Select Barangay</Text>
              <Text style={[styles.subtitle, { color: theme.textSubtle }]}>
                24 official barangays of Hinigaran, Negros Occidental
              </Text>
            </View>
            <Pressable
              style={[styles.closeCircle, { backgroundColor: theme.surfaceMuted }]}
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close barangay picker"
            >
              <Ionicons name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          <View
            style={[
              styles.searchWrap,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}
          >
            <Ionicons name="search" size={18} color={theme.textSubtle} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search barangay (e.g., Gargato, Tagda)..."
              placeholderTextColor={theme.textSubtle}
              value={query}
              onChangeText={setQuery}
              accessibilityLabel="Search Hinigaran barangay"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={theme.textSubtle} />
              </Pressable>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            style={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isActive = item === selected;
              return (
                <Pressable
                  style={[
                    styles.row,
                    {
                      backgroundColor: isActive ? theme.bentoVoiceBg : theme.bg,
                      borderColor: isActive ? theme.accentPurple : theme.border,
                    },
                  ]}
                  onPress={() => {
                    onSelect(item);
                    setQuery('');
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Select Barangay ${item}`}
                >
                  <View style={styles.rowLeft}>
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={isActive ? theme.accentPurple : theme.textSubtle}
                    />
                    <Text
                      style={[
                        styles.rowText,
                        { color: isActive ? theme.bentoVoiceText : theme.text },
                      ]}
                    >
                      Brgy. {item}
                    </Text>
                  </View>
                  {isActive && (
                    <Ionicons name="checkmark-circle" size={20} color={theme.accentPurple} />
                  )}
                </Pressable>
              );
            }}
          />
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
    maxHeight: '82%',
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
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  list: {
    maxHeight: 380,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
