import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';

export type HazardType = 'all' | 'typhoon' | 'flood' | 'earthquake' | 'fire' | 'landslide';

interface HazardSelectorProps {
  selectedHazard: HazardType;
  onSelectHazard: (hazard: HazardType) => void;
}

const HAZARDS: { id: HazardType; label: string; icon: string }[] = [
  { id: 'all', label: 'General', icon: '🚨' },
  { id: 'typhoon', label: 'Bagyo / Typhoon', icon: '🌀' },
  { id: 'flood', label: 'Baha / Flood', icon: '🌊' },
  { id: 'earthquake', label: 'Linog / Quake', icon: '🏚️' },
  { id: 'fire', label: 'Sunog / Fire', icon: '🔥' },
  { id: 'landslide', label: 'Landslide', icon: '⛰️' },
];

export const HazardSelector: React.FC<HazardSelectorProps> = ({
  selectedHazard,
  onSelectHazard,
}) => {
  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {HAZARDS.map((h) => {
          const isSelected = selectedHazard === h.id;
          return (
            <TouchableOpacity
              key={h.id}
              accessibilityRole="button"
              accessibilityLabel={`Select hazard category ${h.label}`}
              style={[styles.chip, isSelected && styles.chipSelected]}
              onPress={() => onSelectHazard(h.id)}
            >
              <Text style={styles.icon}>{h.icon}</Text>
              <Text style={[styles.label, isSelected && styles.labelSelected]}>{h.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  scroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipSelected: {
    backgroundColor: '#DC2626',
    borderColor: '#EF4444',
  },
  icon: {
    marginRight: 6,
    fontSize: 14,
  },
  label: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  labelSelected: {
    color: '#FFFFFF',
  },
});
