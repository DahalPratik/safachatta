import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

interface TopAppBarProps {
  showBack?: boolean;
  onBackPress?: () => void;
}

export function TopAppBar({ showBack = false, onBackPress }: TopAppBarProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          paddingTop: insets.top + 8,
        },
      ]}
    >
      {showBack ? (
        <Pressable
          onPress={onBackPress}
          style={styles.iconButton}
          android_ripple={{ color: colors.surfaceVariant, borderless: true }}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurfaceVariant} />
        </Pressable>
      ) : (
        <View style={styles.brandRow}>
          <MaterialIcons name="eco" size={22} color={colors.primary} />
          <Text style={[styles.title, { color: colors.primary }]}>Safa Chatta</Text>
        </View>
      )}
      <View style={styles.rightIcons}>
        <Pressable
          style={styles.iconButton}
          android_ripple={{ color: colors.surfaceVariant, borderless: true }}
        >
          <MaterialIcons name="notifications-none" size={24} color={colors.onSurfaceVariant} />
        </Pressable>
        <Pressable
          style={[styles.iconButton, { backgroundColor: colors.surfaceContainerHigh }]}
          android_ripple={{ color: colors.surfaceVariant, borderless: true }}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <MaterialIcons name="person" size={20} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  },
  rightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    padding: 8,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
