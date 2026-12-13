import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { COLORS } from '../theme/tokens';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listExpenses } from '../db/expenseStore';
import { Button } from '../components/UI';
import { syncExpenses } from '../services/sync';
import { logout } from '../services/auth';
import { getErrorMessage } from '../services/api';

/* =========================================================
   DESIGN TOKENS
========================================================= */


const CATEGORY_META = {
  Food: { code: 'FD', bg: '#FFF7ED', text: '#C2410C' },
  Travel: { code: 'TR', bg: '#EFF6FF', text: '#1D4ED8' },
  Shopping: { code: 'SH', bg: '#FAF5FF', text: '#7E22CE' },
  Bills: { code: 'BL', bg: '#F1F5F9', text: '#334155' },
  Health: { code: 'HL', bg: '#FFF1F2', text: '#BE123C' },
  Education: { code: 'ED', bg: '#EEF2FF', text: '#4338CA' },
  Entertainment: { code: 'EN', bg: '#FDF2F8', text: '#BE185D' },
  Other: { code: 'OT', bg: '#ECFDF5', text: '#047857' },
};

/* =========================================================
   HELPERS
========================================================= */

const getSafeTimestamp = value => {
  if (!value) return 0;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

const formatDate = dateValue => {
  if (!dateValue) return '';
  try {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) {
      return String(dateValue);
    }
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(dateValue);
  }
};

const formatCurrencyParts = amount => {
  const safe = Number(amount || 0);
  const formatted = safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const [whole, decimal] = formatted.split('.');
  return {
    whole: whole || '0',
    decimal: decimal || '00',
  };
};

/* =========================================================
   SUB-COMPONENTS
========================================================= */

const SectionHeader = ({ title, action, onPress }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action ? (
      <TouchableOpacity
        onPress={onPress}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.sectionAction}>{action}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const QuickAction = ({
  symbol,
  title,
  subtitle,
  onPress,
  primary = false,
  loading = false,
}) => (
  <TouchableOpacity
    style={[styles.actionCard, primary && styles.actionCardPrimary]}
    activeOpacity={0.75}
    onPress={onPress}
    disabled={loading}
  >
    <View
      style={[
        styles.actionIconBox,
        primary && styles.actionIconBoxPrimary,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={primary ? '#FFFFFF' : COLORS.accentDark}
        />
      ) : (
        <Text
          style={[
            styles.actionSymbol,
            primary && styles.actionSymbolPrimary,
          ]}
        >
          {symbol}
        </Text>
      )}
    </View>

    <Text
      style={[styles.actionTitle, primary && styles.actionTitlePrimary]}
      numberOfLines={1}
    >
      {title}
    </Text>
    <Text
      style={[
        styles.actionSubtitle,
        primary && styles.actionSubtitlePrimary,
      ]}
      numberOfLines={1}
    >
      {subtitle}
    </Text>
  </TouchableOpacity>
);

const ExpenseRow = ({ expense }) => {
  const category = expense.category || 'Other';
  const meta = CATEGORY_META[category] || CATEGORY_META.Other;
  const isSynced = expense.syncStatus === 'SYNCED';
  const dateText = formatDate(expense.expenseDate || expense.date);

  return (
    <View style={styles.expenseRow}>
      <View style={[styles.categoryBadge, { backgroundColor: meta.bg }]}>
        <Text style={[styles.categoryCode, { color: meta.text }]}>
          {meta.code}
        </Text>
      </View>

      <View style={styles.expenseDetails}>
        <Text style={styles.expenseTitle} numberOfLines={1}>
          {expense.title || category}
        </Text>
        <Text style={styles.expenseMeta} numberOfLines={1}>
          {category}
          {dateText ? `  •  ${dateText}` : ''}
        </Text>
      </View>

      <View style={styles.expenseRight}>
        <Text style={styles.expenseAmount}>
          -₹
          {Number(expense.amount || 0).toLocaleString('en-IN', {
            maximumFractionDigits: 2,
          })}
        </Text>

        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: isSynced
                ? COLORS.successBg
                : COLORS.warningBg,
            },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: isSynced
                  ? COLORS.successDot
                  : COLORS.warningDot,
              },
            ]}
          />
          <Text
            style={[
              styles.statusPillText,
              {
                color: isSynced
                  ? COLORS.successText
                  : COLORS.warningText,
              },
            ]}
          >
            {isSynced ? 'Synced' : 'Pending'}
          </Text>
        </View>
      </View>
    </View>
  );
};

/* =========================================================
   DASHBOARD SCREEN
========================================================= */

export default function DashboardScreen({
  navigation,
  refreshKey,
  onLogout,
  onChanged,
}) {
  const [items, setItems] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async ({ isRefresh = false } = {}) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      }
      const data = await listExpenses();
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      Alert.alert('Error', 'Unable to load expenses.');
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
useEffect(() => {
  if (refreshKey > 0) {
    load();
  }
}, [refreshKey, load]);

  // Financial & Sync Metrics
  const total = useMemo(
    () => items.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
    [items],
  );

  const thisMonthTotal = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();

    return items.reduce((sum, expense) => {
      const ts = getSafeTimestamp(expense.expenseDate || expense.date);
      if (!ts) return sum;
      const d = new Date(ts);
      if (d.getMonth() === month && d.getFullYear() === year) {
        return sum + Number(expense.amount || 0);
      }
      return sum;
    }, 0);
  }, [items]);

  const syncedCount = useMemo(
    () => items.filter(expense => expense.syncStatus === 'SYNCED').length,
    [items],
  );

  const pendingCount = items.length - syncedCount;

  const syncPercent = useMemo(() => {
    if (items.length === 0) return 100;
    return Math.round((syncedCount / items.length) * 100);
  }, [items.length, syncedCount]);

  const recentExpenses = useMemo(() => {
    return [...items]
      .sort((a, b) => {
        const dateA = getSafeTimestamp(a.expenseDate || a.date);
        const dateB = getSafeTimestamp(b.expenseDate || b.date);
        return dateB - dateA;
      })
      .slice(0, 3);
  }, [items]);

  const totalParts = useMemo(() => formatCurrencyParts(total), [total]);

  const currentMonthLabel = useMemo(() => {
    try {
      return new Date().toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return 'Overview';
    }
  }, []);

  // Sync Expenses
  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);

    try {
      const count = await syncExpenses();
      await load();
      await onChanged?.();

      Alert.alert(
        'Sync Complete',
        `${count} expense(s) processed successfully.`,
      );
    } catch (error) {
      Alert.alert(
        'Sync Issue',
        await getErrorMessage(error, 'Sync failed. Please retry.'),
      );
    } finally {
      setSyncing(false);
    }
  };

  // Logout
  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          onLogout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar backgroundColor={COLORS.bg} barStyle="dark-content" />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load({ isRefresh: true })}
            tintColor={COLORS.heroBg}
            colors={[COLORS.accentDark]}
          />
        }
      >
        {/* TOP BAR */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerEyebrow}>
              {currentMonthLabel.toUpperCase()}
            </Text>
            <Text style={styles.headerTitle}>Expense Overview</Text>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            activeOpacity={0.75}
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={styles.profileInitials}>PR</Text>
          </TouchableOpacity>
        </View>

        {/* HERO BALANCE CARD */}
        <View style={styles.heroCard}>
          <View style={styles.heroGlow} pointerEvents="none" />

          <View style={styles.heroTopRow}>
            <Text style={styles.heroLabel}>TOTAL EXPENSES</Text>

            <View
              style={[
                styles.heroStatusPill,
                pendingCount > 0 && styles.heroStatusPillPending,
              ]}
            >
              <View
                style={[
                  styles.heroStatusDot,
                  {
                    backgroundColor:
                      pendingCount > 0 ? COLORS.warningDot : COLORS.accent,
                  },
                ]}
              />
              <Text style={styles.heroStatusText}>
                {pendingCount > 0 ? `${pendingCount} Pending` : 'All Synced'}
              </Text>
            </View>
          </View>

          <View style={styles.heroAmountRow}>
            <Text style={styles.heroCurrency}>₹</Text>
            <Text style={styles.heroAmountWhole} numberOfLines={1} adjustsFontSizeToFit>
              {totalParts.whole}
            </Text>
            <Text style={styles.heroAmountDecimal}>.{totalParts.decimal}</Text>
          </View>

          <View style={styles.heroDivider} />

          <View style={styles.heroMetricsRow}>
            <View style={styles.heroMetricItem}>
              <Text style={styles.heroMetricLabel}>This Month</Text>
              <Text style={styles.heroMetricValue}>
                ₹
                {thisMonthTotal.toLocaleString('en-IN', {
                  maximumFractionDigits: 0,
                })}
              </Text>
            </View>

            <View style={styles.heroVerticalDivider} />

            <View style={styles.heroMetricItem}>
              <Text style={styles.heroMetricLabel}>Transactions</Text>
              <Text style={styles.heroMetricValue}>
                {items.length} {items.length === 1 ? 'entry' : 'entries'}
              </Text>
            </View>
          </View>
        </View>

        {/* QUICK ACTIONS */}
        <SectionHeader title="Quick Actions" />

        <View style={styles.quickActionsRow}>
          <QuickAction
            symbol="+"
            title="Add Expense"
            subtitle="New entry"
            primary
            onPress={() => navigation.navigate('ExpenseForm')}
          />

          <QuickAction
            symbol="≡"
            title="All Records"
            subtitle="Full history"
            onPress={() => navigation.navigate('ExpenseList')}
          />

          <QuickAction
            symbol="↻"
            title="Sync Now"
            subtitle={pendingCount > 0 ? `${pendingCount} pending` : 'Up to date'}
            loading={syncing}
            onPress={handleSync}
          />
        </View>

        {/* RECENT EXPENSES */}
        <SectionHeader
          title="Recent Activity"
          action="View All"
          onPress={() => navigation.navigate('ExpenseList')}
        />

        <View style={styles.card}>
          {initialLoading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color={COLORS.accentDark} />
              <Text style={styles.loadingText}>Loading local records...</Text>
            </View>
          ) : recentExpenses.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Text style={styles.emptyIconText}>₹</Text>
              </View>
              <Text style={styles.emptyTitle}>No expenses recorded</Text>
              <Text style={styles.emptySubtitle}>
                Add your first transaction to start tracking your spending.
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('ExpenseForm')}
              >
                <Text style={styles.emptyButtonText}>+ Add Expense</Text>
              </TouchableOpacity>
            </View>
          ) : (
            recentExpenses.map((expense, index) => (
              <React.Fragment key={expense.id || expense.localId || index}>
                <ExpenseRow expense={expense} />
                {index !== recentExpenses.length - 1 ? (
                  <View style={styles.rowDivider} />
                ) : null}
              </React.Fragment>
            ))
          )}
        </View>

        {/* SYNC OVERVIEW CARD */}
        <SectionHeader title="Cloud Sync Status" />

        <View style={styles.syncCard}>
          <View style={styles.syncHeaderRow}>
            <Text style={styles.syncProgressLabel}>Device Sync Health</Text>
            <Text style={styles.syncProgressPercent}>{syncPercent}%</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${syncPercent}%`,
                  backgroundColor:
                    pendingCount > 0 ? COLORS.warningDot : COLORS.accent,
                },
              ]}
            />
          </View>

          <View style={styles.syncStatsGrid}>
            <View style={styles.syncStatBox}>
              <View style={styles.syncStatLabelRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: COLORS.successDot },
                  ]}
                />
                <Text style={styles.syncStatLabel}>Synced</Text>
              </View>
              <Text style={styles.syncStatValue}>{syncedCount}</Text>
            </View>

            <View style={styles.syncStatDivider} />

            <View style={styles.syncStatBox}>
              <View style={styles.syncStatLabelRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: COLORS.warningDot },
                  ]}
                />
                <Text style={styles.syncStatLabel}>Pending</Text>
              </View>
              <Text
                style={[
                  styles.syncStatValue,
                  pendingCount > 0 && { color: COLORS.warningText },
                ]}
              >
                {pendingCount}
              </Text>
            </View>
          </View>

          <View style={styles.syncButtonWrap}>
            <Button
              title={
                pendingCount > 0
                  ? `Sync ${pendingCount} Pending Expense${pendingCount > 1 ? 's' : ''}`
                  : 'Sync with Cloud'
              }
              onPress={handleSync}
              loading={syncing}
            />
          </View>
        </View>

        {/* FOOTER & SIGN OUT */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Stored locally on this device  •  Offline-first
          </Text>

          <TouchableOpacity
            style={styles.logoutButton}
            activeOpacity={0.75}
            onPress={handleLogout}
          >
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* =========================================================
   STYLES
========================================================= */

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
  },
  android: {
    elevation: 2,
  },
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 36,
  },

  /* HEADER */
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: COLORS.textPrimary,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    ...cardShadow,
  },
  profileInitials: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: COLORS.textPrimary,
  },

  /* HERO CARD */
  heroCard: {
    backgroundColor: COLORS.heroBg,
    borderRadius: 22,
    padding: 22,
    marginBottom: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.heroBorder,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.22,
        shadowOffset: { width: 0, height: 10 },
        shadowRadius: 20,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  heroGlow: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: '#94A3B8',
  },
  heroStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
  heroStatusPillPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  heroStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  heroStatusText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 14,
  },
  heroCurrency: {
    fontSize: 22,
    fontWeight: '600',
    color: '#94A3B8',
    marginRight: 4,
  },
  heroAmountWhole: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  heroAmountDecimal: {
    fontSize: 20,
    fontWeight: '600',
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 18,
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroMetricItem: {
    flex: 1,
  },
  heroVerticalDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 16,
  },
  heroMetricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  heroMetricValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },

  /* SECTION HEADER */
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: COLORS.textPrimary,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accentDark,
  },

  /* QUICK ACTIONS */
  quickActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26,
  },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    ...cardShadow,
  },
  actionCardPrimary: {
    backgroundColor: COLORS.accentSoft,
    borderColor: '#A7F3D0',
  },
  actionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionIconBoxPrimary: {
    backgroundColor: COLORS.accentDark,
  },
  actionSymbol: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actionSymbolPrimary: {
    color: '#FFFFFF',
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  actionTitlePrimary: {
    color: '#065F46',
  },
  actionSubtitle: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 3,
    textAlign: 'center',
  },
  actionSubtitlePrimary: {
    color: '#047857',
  },

  /* RECENT EXPENSES CARD */
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 26,
    ...cardShadow,
  },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  categoryBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryCode: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  expenseDetails: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  expenseTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  expenseMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 3,
  },
  expenseRight: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 5,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 5,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
  },

  /* LOADING & EMPTY STATE */
  loadingState: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyIconText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.accentDark,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  emptyButton: {
    backgroundColor: COLORS.heroBg,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 18,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* SYNC OVERVIEW CARD */
  syncCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
    ...cardShadow,
  },
  syncHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  syncProgressLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  syncProgressPercent: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  syncStatsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  syncStatBox: {
    flex: 1,
  },
  syncStatLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncStatLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  syncStatValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  syncStatDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
    marginHorizontal: 14,
  },
  syncButtonWrap: {
    marginTop: 2,
  },

  /* FOOTER & SIGN OUT */
  footer: {
    alignItems: 'center',
    gap: 14,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  logoutButton: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 13,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: 14,
  },
  logoutText: {
    color: COLORS.dangerText,
    fontSize: 14,
    fontWeight: '700',
  },
});