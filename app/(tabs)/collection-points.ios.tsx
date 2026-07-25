import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { TabScreenLayout } from '@/components/TabScreenLayout';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function CollectionPointsIosScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <TabScreenLayout activeTab="points">
      <View style={[styles.fallback, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant }]}>
        <MaterialIcons name="map" size={42} color={colors.primary} />
        <Text style={[styles.title, { color: colors.onSurface }]}>Nearby collection points</Text>
        <Text style={[styles.copy, { color: colors.onSurfaceVariant }]}>The collection map is currently available on Android.</Text>
      </View>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
  fallback: { borderWidth: 1, borderRadius: 16, padding: 28, alignItems: 'center', gap: 10 },
  title: { fontSize: 18, fontWeight: '700' },
  copy: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
