import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { TopAppBar } from '@/components/TopAppBar';
import { BottomNavBar, type TabId } from '@/components/BottomNavBar';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

interface TabScreenLayoutProps {
  activeTab: TabId;
  children: React.ReactNode;
  scroll?: boolean;
  contentPadding?: boolean;
  walletBalance?: number;
}

export function TabScreenLayout({
  activeTab,
  children,
  scroll = true,
  contentPadding = true,
  walletBalance,
}: TabScreenLayoutProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceBright }]}>
      <TopAppBar walletBalance={walletBalance} />
      {scroll ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            contentPadding && styles.scrollPadding,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, contentPadding && styles.scrollPadding]}>
          {children}
        </View>
      )}
      <BottomNavBar activeTab={activeTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  scrollPadding: {
    padding: 20,
  },
});
