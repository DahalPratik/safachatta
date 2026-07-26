import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, Modal, ScrollView, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

interface Notification {
  id: string;
  icon: string;
  iconColor: string;
  bgColor: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

interface TopAppBarProps {
  showBack?: boolean;
  onBackPress?: () => void;
  walletBalance?: number;
}

export function TopAppBar({ showBack = false, onBackPress, walletBalance }: TopAppBarProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [notifVisible, setNotifVisible] = useState(false);

  const notifications = useMemo<Notification[]>(() => {
    const items: Notification[] = [
      {
        id: 'qr-weighed',
        icon: 'qr-code-scanner',
        iconColor: '#15662a',
        bgColor: 'rgba(21,102,42,0.12)',
        title: 'Waste Weighed & Recorded',
        body: 'Your latest waste disposal (3.8 kg organic) has been scanned and recorded. History has been updated.',
        time: '12 min ago',
        read: false,
      },
      {
        id: 'fine-mixed-waste',
        icon: 'gavel',
        iconColor: '#ba1a1a',
        bgColor: 'rgba(186,26,26,0.12)',
        title: 'Fine: Mixed Waste Detected',
        body: 'Inorganic waste was found in your organic bag during collection on 15 Jul. A penalty of Rs. 50 has been deducted from your wallet.',
        time: '5 days ago',
        read: false,
      },
      {
        id: 'collection-reminder',
        icon: 'local-shipping',
        iconColor: colors.primary,
        bgColor: `${colors.primaryContainer}`,
        title: 'Collection Tomorrow',
        body: 'Ward 4 scheduled collection at 7:00 AM. Keep your bags ready at the doorstep.',
        time: '2 hours ago',
        read: true,
      },
      {
        id: 'rebate-credited',
        icon: 'payments',
        iconColor: '#15662a',
        bgColor: 'rgba(21,102,42,0.12)',
        title: 'Rebate Credited',
        body: 'Rs. 25.20 earned from 2.1 kg recyclable waste. Added to your wallet.',
        time: '3 days ago',
        read: true,
      },
    ];

    if (walletBalance != null && walletBalance < 200) {
      items.unshift({
        id: 'low-balance',
        icon: 'account-balance-wallet',
        iconColor: '#ba1a1a',
        bgColor: 'rgba(186,26,26,0.12)',
        title: 'Low Wallet Balance',
        body: `Your wallet balance is Rs. ${walletBalance.toFixed(2)}. Recharge via eSewa to continue using waste services.`,
        time: 'Just now',
        read: false,
      });
    }

    return items;
  }, [walletBalance, colors.primary, colors.primaryContainer]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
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
            onPress={() => setNotifVisible(true)}
          >
            <MaterialIcons name="notifications-none" size={24} color={colors.onSurfaceVariant} />
            {unreadCount > 0 && <View style={[styles.badge, { backgroundColor: '#ba1a1a' }]} />}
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

      {/* ──────────── Notifications Modal ──────────── */}
      <Modal visible={notifVisible} transparent animationType="fade" onRequestClose={() => setNotifVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setNotifVisible(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLowest }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.modalHeaderIcon, { backgroundColor: colors.primaryContainer }]}>
                  <MaterialIcons name="notifications" size={18} color={colors.onPrimaryContainer} />
                </View>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Notifications</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.onSurfaceVariant }]}>
                    {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                  </Text>
                </View>
              </View>
              <Pressable onPress={() => setNotifVisible(false)} hitSlop={8} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <ScrollView style={styles.notifScroll} contentContainerStyle={styles.notifContent} showsVerticalScrollIndicator={false}>
              {notifications.map((notif) => (
                <View
                  key={notif.id}
                  style={[
                    styles.notifCard,
                    {
                      backgroundColor: notif.read ? colors.surfaceContainerLow : `${notif.bgColor}`,
                      borderColor: notif.read ? colors.outlineVariant : notif.iconColor,
                    },
                  ]}
                >
                  <View style={[styles.notifIconWrap, { backgroundColor: notif.bgColor }]}>
                    <MaterialIcons name={notif.icon as any} size={20} color={notif.iconColor} />
                  </View>
                  <View style={styles.notifBody}>
                    <View style={styles.notifTitleRow}>
                      <Text style={[styles.notifTitle, { color: colors.onSurface }]} numberOfLines={1}>
                        {notif.title}
                      </Text>
                      {!notif.read && <View style={[styles.unreadDot, { backgroundColor: notif.iconColor }]} />}
                    </View>
                    <Text style={[styles.notifText, { color: colors.onSurfaceVariant }]} numberOfLines={3}>
                      {notif.body}
                    </Text>
                    <Text style={[styles.notifTime, { color: colors.outline }]}>{notif.time}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                style={[styles.secondaryBtn, { backgroundColor: colors.surfaceContainerLow }]}
                onPress={() => setNotifVisible(false)}
                android_ripple={{ color: colors.surfaceContainerHigh }}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.onSurface }]}>Close</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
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
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#fff',
  },

  /* ── Modal ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalSheet: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 32,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 12,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '600' },
  modalSubtitle: { fontSize: 12, marginTop: 1 },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Notification List ── */
  notifScroll: {
    flexGrow: 0,
  },
  notifContent: {
    paddingHorizontal: 16,
    gap: 10,
    paddingBottom: 4,
  },
  notifCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  notifIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  notifBody: {
    flex: 1,
    gap: 4,
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  notifText: {
    fontSize: 13,
    lineHeight: 18,
  },
  notifTime: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },

  /* ── Buttons ── */
  modalFooter: {
    padding: 16,
    paddingTop: 8,
  },
  secondaryBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '600' },
});
