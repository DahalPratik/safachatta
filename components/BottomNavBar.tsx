import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

export type TabId = 'home' | 'history' | 'points' | 'profile' | 'support';

const TAB_ROUTES: Record<TabId, string> = {
  home: '/(tabs)',
  history: '/(tabs)/history',
  points: '/(tabs)/collection-points',
  profile: '/(tabs)/profile',
  support: '/(tabs)/support',
};

const tabs: { id: TabId; label: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'history', label: 'History', icon: 'history' },
  { id: 'points', label: 'Nearby', icon: 'location-on' },
  { id: 'profile', label: 'Profile', icon: 'person' },
  { id: 'support', label: 'Support', icon: 'support-agent' },
];

interface BottomNavBarProps {
  activeTab: TabId;
}

export function BottomNavBar({ activeTab }: BottomNavBarProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      style={[
        styles.navBar,
        {
          backgroundColor: colors.surface,
          paddingBottom: Math.max(insets.bottom, 12),
          borderTopColor: colors.outlineVariant,
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <Pressable
            key={tab.id}
            onPress={() => {
              if (!isActive) {
                router.push(TAB_ROUTES[tab.id] as any);
              }
            }}
            style={[
              styles.tabItem,
              isActive && {
                backgroundColor: colors.primaryContainer,
              },
            ]}
            android_ripple={{ color: colors.surfaceContainerHigh, borderless: false }}
          >
            <MaterialIcons
              name={tab.icon}
              size={24}
              color={isActive ? colors.onPrimaryContainer : colors.onSurfaceVariant}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color: isActive ? colors.onPrimaryContainer : colors.onSurfaceVariant,
                },
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 8,
    zIndex: 50,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 9999,
    minWidth: 56,
  },
  tabLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    marginTop: 2,
  },
});
