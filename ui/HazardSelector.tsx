import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../core/SettingsContext';

export type HazardType = 'all' | 'typhoon' | 'flood' | 'earthquake' | 'fire' | 'landslide';

interface HazardSelectorProps {
  selectedHazard: HazardType;
  onSelectHazard: (hazard: HazardType) => void;
}

const HAZARDS: { id: HazardType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'all', label: 'General', icon: 'sparkles-outline' },
  { id: 'typhoon', label: 'Typhoon', icon: 'thunderstorm-outline' },
  { id: 'flood', label: 'Flood', icon: 'water-outline' },
  { id: 'earthquake', label: 'Quake', icon: 'pulse-outline' },
  { id: 'fire', label: 'Fire', icon: 'flame-outline' },
  { id: 'landslide', label: 'Landslide', icon: 'warning-outline' },
];

export const HazardSelector: React.FC<HazardSelectorProps> = ({
  selectedHazard,
  onSelectHazard,
}) => {
  const { theme } = useSettings();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.bg, borderBottomColor: theme.border },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {HAZARDS.map((h) => {
          const isSelected = selectedHazard === h.id;
          return (
            <Pressable
              key={h.id}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Select hazard category ${h.label}`}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isSelected ? theme.primary : theme.surface,
                  borderColor: isSelected ? theme.primary : theme.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              onPress={() => onSelectHazard(h.id)}
            >
              <Ionicons
                name={h.icon}
                size={14}
                color={isSelected ? theme.onPrimary : theme.textMuted}
              />
              <Text
                style={[
                  styles.label,
                  { color: isSelected ? theme.onPrimary : theme.textMuted },
                ]}
              >
                {h.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  scroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 36,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
