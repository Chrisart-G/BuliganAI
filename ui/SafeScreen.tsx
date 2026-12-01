import React from 'react';
import { StyleSheet, View, useWindowDimensions, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SafeScreenProps {
  children: React.ReactNode;
  style?: ViewStyle;
  maxWidth?: number;
}

/**
 * Responsive screen wrapper that respects Android & iOS status bars,
 * camera notches, 3-button navigation bars, and gesture navigation pills.
 */
export const SafeScreen: React.FC<SafeScreenProps> = ({
  children,
  style,
  maxWidth = 640,
}) => {
  const { width } = useWindowDimensions();
  const isWide = width > maxWidth;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={[styles.inner, isWide && { maxWidth, alignSelf: 'center', width: '100%' }, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  inner: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
});
