import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { TabScreenLayout } from '@/components/TabScreenLayout';
import { useCitizen } from '@/hooks/use-citizen';

const DAILY_TIPS = [
  { tip: 'Rinse containers before recycling — food residue contaminates an entire batch.', icon: 'water-drop' },
  { tip: 'Composting food waste at home reduces methane emissions from landfills by up to 50%.', icon: 'compost' },
  { tip: 'Plastic bags clog recycling machinery. Always drop them at dedicated collection points.', icon: 'delete' },
  { tip: 'One recycled aluminium can saves enough energy to power a TV for 3 hours.', icon: 'bolt' },
  { tip: 'Separate wet and dry waste at source — it makes treatment 10x more efficient.', icon: 'split' },
  { tip: 'Glass is 100% recyclable and can be recycled endlessly without losing quality.', icon: 'emoji_events' },
  { tip: 'E-waste contains toxic metals. Never throw batteries or electronics in regular bins.', icon: 'warning' },
  { tip: 'Cardboard boxes should be flattened before disposal — it saves 70% more bin space.', icon: 'straighten' },
  { tip: 'Organic waste turned into compost enriches soil and reduces the need for chemicals.', icon: 'eco' },
  { tip: 'Use a reusable water bottle — one plastic bottle takes 450 years to decompose.', icon: 'local_drink' },
  { tip: 'Neem leaves are a natural pest repellent. Add them to your compost bin!', icon: 'park' },
  { tip: 'Segregated waste has 3x higher recycling value than mixed waste.', icon: 'recycling' },
  { tip: 'Every kg of paper recycled saves 17 trees and 26,500 litres of water.', icon: 'description' },
  { tip: 'Cloth bags last 700 times longer than plastic bags. Make the switch!', icon: 'shopping_bag' },
  { tip: 'Biogas from organic waste can replace LPG for cooking — great for wallet & planet.', icon: 'local_fire_department' },
  { tip: 'Styrofoam takes over 500 years to break down. Avoid it whenever possible.', icon: 'block' },
  { tip: 'Bury banana peels near plants — they release potassium and phosphorus into soil.', icon: 'spa' },
  { tip: 'A single used mask in the ocean kills 3 marine animals on average. Dispose well.', icon: 'dangerous' },
  { tip: 'Wet waste collected today becomes compost that feeds tomorrow\'s gardens.', icon: 'grass' },
  { tip: 'Kathmandu produces 1,200 tonnes of waste daily. Every sorted bag matters.', icon: 'location_city' },
];

const COLLECTION_DATES = [
  { date: 'Mon, Jul 28', time: '7:00 AM', ward: 'Ward 4' },
  { date: 'Wed, Jul 30', time: '7:00 AM', ward: 'Ward 4' },
  { date: 'Fri, Aug 1', time: '7:00 AM', ward: 'Ward 4' },
  { date: 'Mon, Aug 4', time: '7:00 AM', ward: 'Ward 4' },
  { date: 'Wed, Aug 6', time: '7:00 AM', ward: 'Ward 4' },
  { date: 'Fri, Aug 8', time: '7:00 AM', ward: 'Ward 4' },
];

const DISPOSAL_ITEMS = [
  { type: 'organic' as const, amount: '20.7 kg', label: 'Organic', icon: 'eco' as const, color: '#154212', bgColor: 'rgba(45,90,39,0.15)' },
  { type: 'inorganic' as const, amount: '8.4 kg', label: 'Inorganic', icon: 'delete' as const, color: '#72796e', bgColor: 'rgba(114,121,110,0.15)' },
  { type: 'recyclable' as const, amount: '7.0 kg', label: 'Recyclable', icon: 'recycling' as const, color: '#4059aa', bgColor: 'rgba(64,89,170,0.15)' },
];

const RECHARGE_AMOUNTS = [100, 200, 500, 1000];

export default function HomeDashboard() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const { height: screenHeight } = useWindowDimensions();
  const { citizen } = useCitizen();
  const [rechargeVisible, setRechargeVisible] = useState(false);
  const [pickupVisible, setPickupVisible] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);

  const dailyTip = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    return DAILY_TIPS[dayOfYear % DAILY_TIPS.length];
  }, []);

  return (
    <TabScreenLayout activeTab="home" walletBalance={citizen?.wallet_balance}>
      <View style={styles.content}>
        {/* Wallet Card */}
        <View style={[styles.walletCard, { backgroundColor: colors.primaryContainer }]}>
          <View style={styles.walletDecor1} />
          <View style={styles.walletDecor2} />
          <View style={styles.walletTop}>
            <View style={styles.walletLeft}>
              <Text style={[styles.walletLabel, { color: colors.onPrimaryContainer }]}>
                Current Balance
              </Text>
              <Text style={[styles.walletBalance, { color: colors.inversePrimary }]}>
                Rs. {(citizen?.wallet_balance ?? 500).toFixed(2)}
              </Text>
            </View>
            <View style={[styles.rebateBadge, { borderColor: `${colors.inversePrimary}50` }]}>
              <MaterialIcons name="recycling" size={14} color={colors.inversePrimary} />
              <Text style={[styles.rebateText, { color: colors.inversePrimary }]}>
                Rebates: +Rs. 120
              </Text>
            </View>
          </View>
          <Pressable
            style={[styles.rechargeButton, { backgroundColor: colors.primary }]}
            android_ripple={{ color: colors.surfaceTint }}
            onPress={() => setRechargeVisible(true)}
          >
            <MaterialIcons name="account-balance-wallet" size={20} color={colors.onPrimary} />
            <Text style={[styles.rechargeText, { color: colors.onPrimary }]}>
              Recharge via eSewa
            </Text>
          </Pressable>
        </View>

        {/* Next Pickup Widget */}
        <Pressable
          style={[
            styles.pickupCard,
            {
              backgroundColor: colors.surfaceContainerLowest,
              borderLeftColor: colors.primary,
            },
          ]}
          onPress={() => setPickupVisible(true)}
          android_ripple={{ color: colors.surfaceContainerHigh }}
        >
          <View style={[styles.pickupIcon, { backgroundColor: colors.surfaceContainerLow }]}>
            <MaterialIcons name="local-shipping" size={24} color={colors.primary} />
          </View>
          <View style={styles.pickupInfo}>
            <Text style={[styles.pickupTitle, { color: colors.onSurface }]}>
              Next Collection
            </Text>
            <Text style={[styles.pickupSubtitle, { color: colors.onSurfaceVariant }]}>
              Tomorrow, 7:00 AM · Ward 4
            </Text>
          </View>
          <MaterialIcons name="arrow-forward-ios" size={16} color={colors.onSurfaceVariant} />
        </Pressable>

        {/* Latest Disposal */}
        <View style={[styles.disposalCard, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Latest Disposal</Text>
          {DISPOSAL_ITEMS.map((item, i) => (
            <View
              key={item.type}
              style={[styles.disposalRow, { borderBottomColor: colors.outlineVariant }, i === DISPOSAL_ITEMS.length - 1 && { borderBottomWidth: 0 }]}
            >
              <View style={[styles.disposalIconCircle, { backgroundColor: item.bgColor }]}>
                <MaterialIcons name={item.icon} size={20} color={item.color} />
              </View>
              <View style={styles.disposalInfo}>
                <Text style={[styles.disposalLabel, { color: colors.onSurface }]}>{item.label}</Text>
                <Text style={[styles.disposalSub, { color: colors.onSurfaceVariant }]}>Latest batch</Text>
              </View>
              <Text style={[styles.disposalAmount, { color: item.color }]}>{item.amount}</Text>
            </View>
          ))}
        </View>

        {/* Daily Tip */}
        <View style={[styles.tipCard, { backgroundColor: colors.primaryContainer, borderColor: colors.primary }]}>
          <View style={styles.tipHeader}>
            <View style={[styles.tipIconWrap, { backgroundColor: colors.onPrimaryContainer }]}>
              <MaterialIcons name="auto-awesome" size={14} color={colors.primaryContainer} />
            </View>
            <Text style={[styles.tipLabel, { color: colors.onPrimaryContainer }]}>Tip of the Day</Text>
            <View style={[styles.tipBadge, { backgroundColor: colors.onPrimaryContainer }]}>
              <Text style={[styles.tipBadgeText, { color: colors.primaryContainer }]}>
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </Text>
            </View>
          </View>
          <Text style={[styles.tipText, { color: colors.onPrimaryContainer }]}>{dailyTip.tip}</Text>
          <View style={[styles.tipFooter, { borderTopColor: `${colors.onPrimaryContainer}20` }]}>
            <MaterialIcons name={dailyTip.icon as any} size={16} color={`${colors.onPrimaryContainer}90`} />
            <Text style={[styles.tipFooterLabel, { color: `${colors.onPrimaryContainer}90` }]}>Safa Chatta · Sustainability</Text>
          </View>
        </View>
      </View>

      {/* ──────────── Recharge Modal ──────────── */}
      <Modal visible={rechargeVisible} transparent animationType="fade" onRequestClose={() => setRechargeVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setRechargeVisible(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLowest }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.modalHeaderIcon, { backgroundColor: colors.primaryContainer }]}>
                  <MaterialIcons name="account-balance-wallet" size={18} color={colors.onPrimaryContainer} />
                </View>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Recharge via eSewa</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.onSurfaceVariant }]}>Add balance to your digital wallet</Text>
                </View>
              </View>
              <Pressable onPress={() => setRechargeVisible(false)} hitSlop={8} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.inputLabel, { color: colors.onSurfaceVariant }]}>Select Amount</Text>
              <View style={styles.amountGrid}>
                {RECHARGE_AMOUNTS.map((amt) => {
                  const isSelected = selectedAmount === amt;
                  return (
                    <Pressable
                      key={amt}
                      onPress={() => setSelectedAmount(amt)}
                      style={[
                        styles.amountButton,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.surfaceContainerLow,
                          borderColor: isSelected ? colors.primary : colors.outlineVariant,
                        },
                      ]}
                      android_ripple={{ color: isSelected ? colors.primaryContainer : colors.surfaceContainerHigh }}
                    >
                      <Text
                        style={[
                          styles.amountText,
                          { color: isSelected ? colors.onPrimary : colors.onSurface },
                        ]}
                      >
                        Rs. {amt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={[styles.infoRow, { backgroundColor: `${colors.primaryContainer}30` }]}>
                <MaterialIcons name="info-outline" size={16} color={colors.primary} />
                <Text style={[styles.infoText, { color: colors.primary }]}>
                  Current Balance: Rs. {(citizen?.wallet_balance ?? 500).toFixed(2)}
                </Text>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                style={[
                  styles.primaryBtn,
                  { backgroundColor: selectedAmount ? colors.primary : colors.surfaceContainerHigh },
                ]}
                android_ripple={{ color: colors.surfaceTint }}
                disabled={!selectedAmount}
              >
                <Text style={[styles.primaryBtnText, { color: selectedAmount ? colors.onPrimary : colors.outline }]}>
                  {selectedAmount ? `Pay Rs. ${selectedAmount}` : 'Select amount'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ──────────── Pickup Schedule Modal ──────────── */}
      <Modal visible={pickupVisible} transparent animationType="fade" onRequestClose={() => setPickupVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setPickupVisible(false)}>
          <Pressable
            style={[styles.modalSheet, styles.pickupSheet, { backgroundColor: colors.surfaceContainerLowest, maxHeight: screenHeight * 0.7 }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={[styles.modalHeaderIcon, { backgroundColor: colors.primaryContainer }]}>
                  <MaterialIcons name="event" size={18} color={colors.onPrimaryContainer} />
                </View>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.onSurface }]}>Collection Schedule</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.onSurfaceVariant }]}>Ward 4 · Kathmandu Metropolitan City</Text>
                </View>
              </View>
              <Pressable onPress={() => setPickupVisible(false)} hitSlop={8} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              bounces={true}
            >
              {COLLECTION_DATES.map((item, i) => {
                const isNext = i === 0;
                return (
                  <View
                    key={i}
                    style={[
                      styles.scheduleItem,
                      {
                        backgroundColor: isNext ? `${colors.primary}10` : colors.surfaceContainerLow,
                        borderColor: isNext ? colors.primary : colors.outlineVariant,
                      },
                    ]}
                  >
                    <View style={[styles.scheduleLeft, { backgroundColor: isNext ? colors.primary : colors.surfaceContainerHighest }]}>
                      <MaterialIcons
                        name={isNext ? 'local-shipping' : 'schedule'}
                        size={18}
                        color={isNext ? colors.onPrimary : colors.onSurfaceVariant}
                      />
                    </View>
                    <View style={styles.scheduleInfo}>
                      <Text style={[styles.scheduleDate, { color: colors.onSurface }]}>{item.date}</Text>
                      <Text style={[styles.scheduleTime, { color: colors.onSurfaceVariant }]}>
                        {item.time} · {item.ward}
                      </Text>
                    </View>
                    <View style={[styles.scheduleBadge, { backgroundColor: isNext ? `${colors.primary}20` : `${colors.onSurfaceVariant}10` }]}>
                      <Text style={[styles.scheduleBadgeText, { color: isNext ? colors.primary : colors.onSurfaceVariant }]}>
                        {isNext ? 'Next' : 'Upcoming'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                style={[styles.secondaryBtn, { backgroundColor: colors.surfaceContainerLow }]}
                onPress={() => setPickupVisible(false)}
                android_ripple={{ color: colors.surfaceContainerHigh }}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.onSurface }]}>Close</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },

  /* ── Wallet ── */
  walletCard: {
    borderRadius: 16,
    padding: 20,
    gap: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  walletDecor1: {
    position: 'absolute',
    top: -48,
    right: -48,
    width: 192,
    height: 192,
    borderRadius: 9999,
    backgroundColor: 'rgba(21,66,18,0.15)',
  },
  walletDecor2: {
    position: 'absolute',
    bottom: -64,
    left: -64,
    width: 224,
    height: 224,
    borderRadius: 9999,
    backgroundColor: 'rgba(161,212,148,0.1)',
  },
  walletTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  walletLeft: { flex: 1 },
  walletLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    opacity: 0.85,
    textTransform: 'uppercase',
    letterSpacing: 0.04,
  },
  walletBalance: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: -0.02,
    marginTop: 4,
  },
  rebateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    borderWidth: 1,
    backgroundColor: 'rgba(161,212,148,0.2)',
    flexShrink: 0,
  },
  rebateText: { fontSize: 11, fontWeight: '600' },
  rechargeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  rechargeText: { fontSize: 14, fontWeight: '600' },

  /* ── Pickup ── */
  pickupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 14,
    gap: 14,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  pickupIcon: {
    width: 44,
    height: 44,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupInfo: { flex: 1 },
  pickupTitle: { fontSize: 15, fontWeight: '600' },
  pickupSubtitle: { fontSize: 13, marginTop: 2 },

  /* ── Disposal ── */
  disposalCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    padding: 14,
    paddingBottom: 6,
  },
  disposalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  disposalIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  disposalInfo: { flex: 1 },
  disposalLabel: { fontSize: 14, fontWeight: '500' },
  disposalSub: { fontSize: 12, marginTop: 1 },
  disposalAmount: { fontSize: 16, fontWeight: '700', flexShrink: 0 },

  /* ── Tip Card ── */
  tipCard: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.02,
    flex: 1,
  },
  tipBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  tipBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tipText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  tipFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 2,
  },
  tipFooterLabel: {
    fontSize: 11,
    fontWeight: '500',
  },

  /* ── Shared Modal ── */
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 32,
    elevation: 12,
  },
  pickupSheet: {
    flexShrink: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 16,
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
  modalBody: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 14,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.06,
  },
  amountGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amountButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  amountText: { fontSize: 16, fontWeight: '600' },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  infoText: { fontSize: 13, fontWeight: '500' },

  /* ── Scroll ── */
  scrollArea: {
    flexGrow: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 4,
    gap: 8,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  scheduleLeft: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  scheduleInfo: { flex: 1 },
  scheduleDate: { fontSize: 14, fontWeight: '600' },
  scheduleTime: { fontSize: 12, marginTop: 1 },
  scheduleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    flexShrink: 0,
  },
  scheduleBadgeText: { fontSize: 11, fontWeight: '600' },

  /* ── Buttons ── */
  modalFooter: {
    padding: 16,
    paddingTop: 8,
  },
  primaryBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 15, fontWeight: '600' },
  secondaryBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '600' },
});
