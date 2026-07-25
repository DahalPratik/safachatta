import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { TabScreenLayout } from '@/components/TabScreenLayout';
import { fetchWasteTransactions } from '@/services/api';
import { supabase } from '@/services/supabase';

interface DayRecord {
  organic: number;
  inorganic: number;
  recyclable: number;
  fine?: string;
  fineAmount?: number;
}

interface MonthData {
  [day: number]: DayRecord;
}

interface RawTransaction {
  id: string;
  qr_code_id: string;
  weight_kg: number;
  amount_impact: number;
  created_at: string;
}

const MOCK_DATA: { [key: string]: MonthData } = {
  '2026-6': {
    1: { organic: 4.0, inorganic: 2.0, recyclable: 1.0 },
    3: { organic: 3.5, inorganic: 1.5, recyclable: 0.7 },
    5: { organic: 5.2, inorganic: 2.9, recyclable: 1.9 },
    8: { organic: 4.3, inorganic: 2.2, recyclable: 1.3 },
    10: { organic: 3.8, inorganic: 1.8, recyclable: 0.9 },
    12: { organic: 5.6, inorganic: 3.2, recyclable: 2.3, fine: 'Overfilled bin', fineAmount: 50 },
    15: { organic: 4.5, inorganic: 2.3, recyclable: 1.4 },
    17: { organic: 3.9, inorganic: 1.9, recyclable: 1.0 },
    19: { organic: 5.0, inorganic: 2.7, recyclable: 1.7 },
    22: { organic: 4.1, inorganic: 2.0, recyclable: 1.1 },
    24: { organic: 3.7, inorganic: 1.6, recyclable: 0.7 },
    26: { organic: 5.3, inorganic: 3.0, recyclable: 2.0 },
    29: { organic: 4.2, inorganic: 2.1, recyclable: 1.2 },
  },
  '2026-7': {
    1: { organic: 3.6, inorganic: 1.7, recyclable: 0.8 },
    3: { organic: 5.1, inorganic: 2.8, recyclable: 1.8 },
    6: { organic: 4.0, inorganic: 2.0, recyclable: 1.0 },
    8: { organic: 3.8, inorganic: 1.8, recyclable: 0.9 },
    10: { organic: 5.4, inorganic: 3.0, recyclable: 2.0, fine: 'Cross-contamination', fineAmount: 50 },
    13: { organic: 4.3, inorganic: 2.2, recyclable: 1.3 },
    15: { organic: 3.9, inorganic: 1.9, recyclable: 1.0 },
    18: { organic: 5.6, inorganic: 3.2, recyclable: 2.3 },
    20: { organic: 4.5, inorganic: 2.3, recyclable: 1.4 },
    22: { organic: 3.7, inorganic: 1.7, recyclable: 0.8 },
    25: { organic: 5.0, inorganic: 2.7, recyclable: 1.7 },
    27: { organic: 4.1, inorganic: 2.0, recyclable: 1.1 },
  },
};

function buildMonthDataFromTx(rows: RawTransaction[]): { [key: string]: MonthData } {
  const map: { [key: string]: MonthData } = {};
  for (const tx of rows) {
    const d = new Date(tx.created_at);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const day = d.getDate();
    if (!map[key]) map[key] = {};
    if (!map[key][day]) map[key][day] = { organic: 0, inorganic: 0, recyclable: 0 };
    const rec = map[key][day];
    if (tx.qr_code_id.includes('INORGANIC')) {
      rec.inorganic += tx.weight_kg;
    } else if (tx.qr_code_id.includes('RECYCLABLE')) {
      rec.recyclable += tx.weight_kg;
    } else if (tx.qr_code_id.includes('ORGANIC')) {
      rec.organic += tx.weight_kg;
    }
    // Round to 1 decimal
    rec.organic = Math.round(rec.organic * 10) / 10;
    rec.inorganic = Math.round(rec.inorganic * 10) / 10;
    rec.recyclable = Math.round(rec.recyclable * 10) / 10;
  }
  return map;
}

const ORGANIC_RATE = 0;
const INORGANIC_RATE = -20;
const RECYCLABLE_RATE = 12;
const EMPTY_MONTH: MonthData = {};

function formatWeight(value: number): string {
  return (Math.round(value * 10) / 10).toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function formatAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDataKey(year: number, month: number): string {
  return `${year}-${month}`;
}

function dayProfitLoss(rec: DayRecord): number {
  return (
    rec.organic * ORGANIC_RATE +
    rec.inorganic * INORGANIC_RATE +
    rec.recyclable * RECYCLABLE_RATE -
    (rec.fineAmount ?? 0)
  );
}

export default function TransactionHistoryScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [today] = useState(() => new Date());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [allData, setAllData] = useState<{ [key: string]: MonthData }>(MOCK_DATA);

  useEffect(() => {
    let cancelled = false;

    const loadTransactions = async () => {
      try {
        const txs = await fetchWasteTransactions();
        if (!cancelled) {
          const dbData = buildMonthDataFromTx(txs as RawTransaction[]);
          setAllData((prev) => ({ ...prev, ...dbData }));
        }
      } catch (err) {
        console.warn('fetchWasteTransactions error:', err);
      }
    };

    loadTransactions();

    const channel = supabase
      .channel('waste-tx-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'waste_transactions' },
        () => {
          if (!cancelled) loadTransactions();
        },
      )
      .subscribe((status) => {
        if (!cancelled) console.log('[Realtime] waste_transactions:', status);
      });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const dataKey = useMemo(() => getDataKey(selectedYear, selectedMonth), [selectedYear, selectedMonth]);
  const monthData = allData[dataKey] ?? EMPTY_MONTH;

  const sortedDays = useMemo(() => {
    return Object.keys(monthData)
      .map(Number)
      .sort((a, b) => b - a);
  }, [monthData]);

  const monthTotals = useMemo(() => {
    let organic = 0, inorganic = 0, recyclable = 0, fines = 0, totalFineAmt = 0;
    for (const d of Object.keys(monthData).map(Number)) {
      const rec = monthData[d];
      organic += rec.organic;
      inorganic += rec.inorganic;
      recyclable += rec.recyclable;
      if (rec.fine) { fines++; totalFineAmt += rec.fineAmount ?? 0; }
    }
    const earnings = recyclable * RECYCLABLE_RATE;
    const spending = inorganic * Math.abs(INORGANIC_RATE);
    const net = earnings - spending - totalFineAmt;
    return { organic, inorganic, recyclable, fines, earnings, spending, totalFineAmt, net };
  }, [monthData]);

  const navigateMonth = (dir: -1 | 1) => {
    let newMonth = selectedMonth + dir;
    let newYear = selectedYear;
    if (newMonth < 0) { newMonth = 11; newYear--; }
    if (newMonth > 11) { newMonth = 0; newYear++; }
    setSelectedMonth(newMonth);
    setSelectedYear(newYear);
    setExpandedDay(null);
  };

  const pickerYears = useMemo(() => {
    const years: number[] = [];
    for (let y = 2025; y <= today.getFullYear(); y++) years.push(y);
    return years;
  }, [today]);

  return (
    <TabScreenLayout activeTab="history">
      <View style={styles.content}>
        <Text style={[styles.pageTitle, { color: colors.onSurface }]}>History</Text>

        {/* Month Nav */}
        <View style={[styles.monthNav, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
          <Pressable onPress={() => navigateMonth(-1)} style={[styles.navArrow, { backgroundColor: colors.surfaceContainerLow }]} android_ripple={{ color: colors.surfaceContainerHigh }}>
            <MaterialIcons name="chevron-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Pressable onPress={() => setShowMonthPicker(!showMonthPicker)} style={styles.monthLabelWrap}>
            <Text style={[styles.monthLabel, { color: colors.onSurface }]}>{MONTH_NAMES[selectedMonth]} {selectedYear}</Text>
            <MaterialIcons name={showMonthPicker ? 'expand-less' : 'expand-more'} size={20} color={colors.primary} />
          </Pressable>
          <Pressable onPress={() => navigateMonth(1)} style={[styles.navArrow, { backgroundColor: colors.surfaceContainerLow }]} android_ripple={{ color: colors.surfaceContainerHigh }}>
            <MaterialIcons name="chevron-right" size={22} color={colors.onSurface} />
          </Pressable>
        </View>

        {/* Month Picker */}
        {showMonthPicker && (
          <View style={[styles.pickerPanel, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outlineVariant }]}>
            <Text style={[styles.pickerSectionLabel, { color: colors.onSurfaceVariant }]}>Year</Text>
            <View style={styles.pickerRow}>
              {pickerYears.map((y) => {
                const active = y === selectedYear;
                return (
                  <Pressable key={y} onPress={() => { setSelectedYear(y); setExpandedDay(null); }}
                    style={[styles.pickerChip, { backgroundColor: active ? colors.primary : colors.surfaceContainerLow, borderColor: active ? colors.primary : colors.outlineVariant }]}>
                    <Text style={[styles.pickerChipText, { color: active ? colors.onPrimary : colors.onSurface }]}>{y}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.pickerSectionLabel, { color: colors.onSurfaceVariant }]}>Month</Text>
            <View style={styles.pickerMonthGrid}>
              {MONTH_NAMES.map((m, i) => {
                const active = i === selectedMonth;
                return (
                  <Pressable key={m} onPress={() => { setSelectedMonth(i); setExpandedDay(null); setShowMonthPicker(false); }}
                    style={[styles.pickerMonthItem, { backgroundColor: active ? colors.primary : colors.surfaceContainerLow, borderColor: active ? colors.primary : colors.outlineVariant }]}>
                    <Text style={[styles.pickerMonthText, { color: active ? colors.onPrimary : colors.onSurface }]}>{m.slice(0, 3)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Net Summary */}
        <View style={[styles.netCard, { backgroundColor: colors.primaryContainer, borderColor: colors.primary }]}>
          <Text style={[styles.netTitle, { color: colors.onPrimaryContainer }]}>Net Summary</Text>
          <View style={styles.netGrid}>
            <View style={styles.netItem}>
              <MaterialIcons name="eco" size={16} color="#154212" />
              <Text style={[styles.netItemValue, { color: colors.onPrimaryContainer }]}>{formatWeight(monthTotals.organic)} kg</Text>
              <Text style={[styles.netItemLabel, { color: colors.onPrimaryContainer }]}>Organic</Text>
            </View>
            <View style={styles.netItem}>
              <MaterialIcons name="delete" size={16} color="#72796e" />
              <Text style={[styles.netItemValue, { color: colors.onPrimaryContainer }]}>{formatWeight(monthTotals.inorganic)} kg</Text>
              <Text style={[styles.netItemLabel, { color: colors.onPrimaryContainer }]}>Inorganic</Text>
            </View>
            <View style={styles.netItem}>
              <MaterialIcons name="recycling" size={16} color="#4059aa" />
              <Text style={[styles.netItemValue, { color: colors.onPrimaryContainer }]}>{formatWeight(monthTotals.recyclable)} kg</Text>
              <Text style={[styles.netItemLabel, { color: colors.onPrimaryContainer }]}>Recyclable</Text>
            </View>
            <View style={[styles.netItemDivider, { backgroundColor: `${colors.onPrimaryContainer}25` }]} />
            <View style={styles.netItem}>
              <MaterialIcons name="payments" size={16} color="#4059aa" />
              <Text style={[styles.netItemValue, { color: colors.onPrimaryContainer }]}>+Rs {formatAmount(monthTotals.earnings)}</Text>
              <Text style={[styles.netItemLabel, { color: colors.onPrimaryContainer }]}>Earned</Text>
            </View>
            <View style={styles.netItem}>
              <MaterialIcons name="shopping-cart" size={16} color="#ba1a1a" />
              <Text style={[styles.netItemValue, { color: colors.onPrimaryContainer }]}>-Rs {formatAmount(monthTotals.spending)}</Text>
              <Text style={[styles.netItemLabel, { color: colors.onPrimaryContainer }]}>Spent</Text>
            </View>
            {monthTotals.totalFineAmt > 0 && (
              <View style={styles.netItem}>
                <MaterialIcons name="gavel" size={16} color="#ba1a1a" />
                <Text style={[styles.netItemValue, { color: '#ba1a1a' }]}>-Rs {formatAmount(monthTotals.totalFineAmt)}</Text>
                <Text style={[styles.netItemLabel, { color: colors.onPrimaryContainer }]}>Fines</Text>
              </View>
            )}
          </View>
          <View style={[styles.netTotal, { borderTopColor: `${colors.onPrimaryContainer}25` }]}>
            <Text style={[styles.netTotalLabel, { color: colors.onPrimaryContainer }]}>Net Balance</Text>
            <Text style={[styles.netTotalValue, { color: monthTotals.net >= 0 ? '#154212' : '#ba1a1a' }]}>
              {monthTotals.net >= 0 ? '+' : ''}Rs {formatAmount(monthTotals.net)}
            </Text>
          </View>
        </View>

        {/* Day List */}
        <Text style={[styles.listHeader, { color: colors.onSurfaceVariant }]}>
          {sortedDays.length} collection day{sortedDays.length !== 1 ? 's' : ''} · {MONTH_NAMES[selectedMonth]}
        </Text>

        <View style={styles.dayList}>
          {sortedDays.map((day) => {
            const rec = monthData[day];
            const isExpanded = expandedDay === day;
            const total = rec.organic + rec.inorganic + rec.recyclable;
            const pl = dayProfitLoss(rec);
            const dateObj = new Date(selectedYear, selectedMonth, day);
            const dayName = DAY_SHORT[dateObj.getDay()];
            const hasFines = !!rec.fine;

            return (
              <View key={day}>
                <Pressable
                  onPress={() => setExpandedDay(isExpanded ? null : day)}
                  style={[
                    styles.dayCard,
                    {
                      backgroundColor: colors.surfaceContainerLowest,
                      borderColor: isExpanded ? colors.primary : colors.outlineVariant,
                      borderLeftColor: hasFines ? colors.error : colors.primary,
                    },
                  ]}
                  android_ripple={{ color: colors.surfaceContainerHigh }}
                >
                  <View style={styles.dayCardLeft}>
                    <View style={[styles.dayDateBox, { backgroundColor: colors.primaryContainer }]}>
                      <Text style={[styles.dayDateNum, { color: colors.onPrimaryContainer }]}>{day}</Text>
                      <Text style={[styles.dayDateName, { color: colors.onPrimaryContainer }]}>{dayName}</Text>
                    </View>
                    <View style={styles.dayCardInfo}>
                      <Text style={[styles.dayCardTitle, { color: colors.onSurface }]}>
                        {day} {MONTH_NAMES[selectedMonth].slice(0, 3)} {selectedYear}
                      </Text>
                      <Text style={[styles.dayCardSub, { color: colors.onSurfaceVariant }]}>
                        {formatWeight(total)} kg total
                        {hasFines ? ' · ' : ' · '}
                        <Text style={{ color: pl >= 0 ? '#154212' : '#ba1a1a', fontWeight: '600' }}>
                          {pl >= 0 ? '+' : ''}Rs {formatAmount(pl)}
                        </Text>
                      </Text>
                    </View>
                  </View>
                  <MaterialIcons
                    name={isExpanded ? 'expand-less' : 'expand-more'}
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>

                {isExpanded && (
                  <View style={[styles.dayExpanded, { backgroundColor: `${colors.primaryContainer}10`, borderColor: colors.outlineVariant }]}>
                    {/* Waste breakdown */}
                    <View style={styles.wasteBreakdown}>
                      <View style={[styles.wasteRow, { borderBottomColor: colors.outlineVariant }]}>
                        <View style={[styles.wasteIconWrap, { backgroundColor: 'rgba(21,66,18,0.12)' }]}>
                          <MaterialIcons name="eco" size={16} color="#154212" />
                        </View>
                        <Text style={[styles.wasteName, { color: colors.onSurface }]}>Organic</Text>
                        <Text style={[styles.wasteWeight, { color: colors.onSurface }]}>{formatWeight(rec.organic)} kg</Text>
                        <Text style={[styles.wasteRate, { color: colors.onSurfaceVariant }]}>Rs 0/kg</Text>
                        <Text style={[styles.wasteAmount, { color: '#154212' }]}>Rs 0</Text>
                      </View>
                      <View style={[styles.wasteRow, { borderBottomColor: colors.outlineVariant }]}>
                        <View style={[styles.wasteIconWrap, { backgroundColor: 'rgba(114,121,110,0.12)' }]}>
                          <MaterialIcons name="delete" size={16} color="#72796e" />
                        </View>
                        <Text style={[styles.wasteName, { color: colors.onSurface }]}>Inorganic</Text>
                        <Text style={[styles.wasteWeight, { color: colors.onSurface }]}>{formatWeight(rec.inorganic)} kg</Text>
                        <Text style={[styles.wasteRate, { color: '#ba1a1a' }]}>-Rs 20/kg</Text>
                        <Text style={[styles.wasteAmount, { color: '#ba1a1a' }]}>-Rs {formatAmount(rec.inorganic * 20)}</Text>
                      </View>
                      <View style={[styles.wasteRow, { borderBottomWidth: 0 }]}>
                        <View style={[styles.wasteIconWrap, { backgroundColor: 'rgba(64,89,170,0.12)' }]}>
                          <MaterialIcons name="recycling" size={16} color="#4059aa" />
                        </View>
                        <Text style={[styles.wasteName, { color: colors.onSurface }]}>Recyclable</Text>
                        <Text style={[styles.wasteWeight, { color: colors.onSurface }]}>{formatWeight(rec.recyclable)} kg</Text>
                        <Text style={[styles.wasteRate, { color: '#4059aa' }]}>+Rs 12/kg</Text>
                        <Text style={[styles.wasteAmount, { color: '#4059aa' }]}>+Rs {formatAmount(rec.recyclable * 12)}</Text>
                      </View>
                    </View>

                    {rec.fine && (
                      <View style={[styles.fineBanner, { backgroundColor: colors.errorContainer, borderLeftColor: colors.error }]}>
                        <MaterialIcons name="warning" size={14} color={colors.onErrorContainer} />
                        <Text style={[styles.fineText, { color: colors.onErrorContainer, flex: 1 }]}>
                          {rec.fine}
                        </Text>
                        <Text style={[styles.fineAmt, { color: colors.onErrorContainer }]}>-Rs {formatAmount(rec.fineAmount ?? 0)}</Text>
                      </View>
                    )}

                    {/* Day P/L */}
                    <View style={[styles.plRow, { backgroundColor: pl >= 0 ? 'rgba(21,66,18,0.08)' : 'rgba(186,26,26,0.08)', borderColor: pl >= 0 ? '#154212' : '#ba1a1a' }]}>
                      <Text style={[styles.plLabel, { color: pl >= 0 ? '#154212' : '#ba1a1a' }]}>
                        {pl >= 0 ? 'Net Profit' : 'Net Loss'}
                      </Text>
                      <Text style={[styles.plValue, { color: pl >= 0 ? '#154212' : '#ba1a1a' }]}>
                        {pl >= 0 ? '+' : ''}Rs {formatAmount(pl)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {sortedDays.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant }]}>
            <MaterialIcons name="inventory-2" size={36} color={colors.onSurfaceVariant} />
            <Text style={[styles.emptyText, { color: colors.onSurfaceVariant }]}>No collection data for this month</Text>
            <Text style={[styles.emptySub, { color: colors.outline }]}>Try navigating to a different month</Text>
          </View>
        )}
      </View>
    </TabScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  pageTitle: { fontSize: 24, fontWeight: '700', marginBottom: 4 },

  /* Month nav */
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    gap: 4,
  },
  navArrow: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabelWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
  },
  monthLabel: { fontSize: 17, fontWeight: '600' },

  /* Picker panel */
  pickerPanel: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  pickerSectionLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.05 },
  pickerRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pickerChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 56,
    alignItems: 'center',
  },
  pickerChipText: { fontSize: 13, fontWeight: '600' },
  pickerMonthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pickerMonthItem: {
    width: '22%',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  pickerMonthText: { fontSize: 12, fontWeight: '600' },

  /* Net summary */
  netCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  netTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.04 },
  netGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    alignItems: 'center',
  },
  netItem: {
    alignItems: 'center',
    minWidth: 70,
    gap: 2,
  },
  netItemValue: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  netItemLabel: { fontSize: 10, fontWeight: '500', opacity: 0.8 },
  netItemDivider: {
    width: 1,
    height: 32,
  },
  netTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  netTotalLabel: { fontSize: 14, fontWeight: '600' },
  netTotalValue: { fontSize: 20, fontWeight: '700' },

  /* List header */
  listHeader: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.04, marginTop: 4 },

  /* Day list */
  dayList: { gap: 8 },

  dayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  dayCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  dayDateBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  dayDateNum: { fontSize: 18, fontWeight: '700', lineHeight: 20 },
  dayDateName: { fontSize: 10, fontWeight: '500', marginTop: 1 },
  dayCardInfo: { flex: 1 },
  dayCardTitle: { fontSize: 14, fontWeight: '600' },
  dayCardSub: { fontSize: 12, marginTop: 2 },

  /* Expanded */
  dayExpanded: {
    marginHorizontal: 0,
    marginBottom: 8,
    marginTop: -4,
    marginStart: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  wasteBreakdown: { gap: 0 },
  wasteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  wasteIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wasteName: { fontSize: 13, fontWeight: '500', flex: 1 },
  wasteWeight: { fontSize: 13, fontWeight: '500', width: 50, textAlign: 'right' },
  wasteRate: { fontSize: 11, fontWeight: '500', width: 65, textAlign: 'right' },
  wasteAmount: { fontSize: 13, fontWeight: '700', width: 60, textAlign: 'right' },

  fineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderLeftWidth: 3,
  },
  fineText: { fontSize: 12, fontWeight: '500' },
  fineAmt: { fontSize: 12, fontWeight: '700', flexShrink: 0 },

  plRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  plLabel: { fontSize: 13, fontWeight: '600' },
  plValue: { fontSize: 16, fontWeight: '700' },

  /* Empty */
  emptyState: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { fontSize: 14, fontWeight: '500' },
  emptySub: { fontSize: 12 },
});
