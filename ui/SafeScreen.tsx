import React from 'react';
import { StyleSheet, View, useWindowDimensions, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettings } from '../core/SettingsContext';

interface SafeScreenProps {
  children: React.ReactNode;
  style?: ViewStyle;
  maxWidth?: number;
}

/**
 * Responsive themed screen wrapper respecting Android & iOS status bars,
 * camera notches, 3-button navigation bars, and gesture navigation pills.
 */
export const SafeScreen: React.FC<SafeScreenProps> = ({
  children,
  style,
  maxWidth = 640,
}) => {
  const { theme } = useSettings();
  const { width } = useWindowDimensions();
  const isWide = width > maxWidth;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.bg }]}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <View
        style={[
          styles.inner,
          { backgroundColor: theme.bg },
          isWide && { maxWidth, alignSelf: 'center', width: '100%' },
          style,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
});
