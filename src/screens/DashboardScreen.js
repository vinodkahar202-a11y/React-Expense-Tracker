import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';

import { listExpenses } from '../db/expenseStore';
import { Button } from '../components/UI';
import { syncExpenses } from '../services/sync';
import { logout } from '../services/auth';
import { getErrorMessage } from '../services/api';
import { SafeAreaView } from 'react-native-safe-area-context';


// Section Heading
const SectionHeader = ({ title, action, onPress }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>

    {action && (
      <TouchableOpacity onPress={onPress}>
        <Text style={styles.sectionAction}>{action}</Text>
      </TouchableOpacity>
    )}
  </View>
);

// Statistics Card
const StatCard = ({ title, value, icon, color, background }) => (
  <View style={styles.statCard}>
    <View style={[styles.statIcon, { backgroundColor: background }]}>
      <Text style={{ fontSize: 20 }}>{icon}</Text>
    </View>

    <Text style={styles.statLabel}>{title}</Text>

    <Text style={[styles.statValue, { color }]}>{value}</Text>
  </View>
);

// Quick Action Card
const QuickAction = ({ icon, title, subtitle, onPress }) => (
  <TouchableOpacity
    style={styles.actionCard}
    activeOpacity={0.8}
    onPress={onPress}
  >
    <View style={styles.actionIconContainer}>
      <Text style={styles.actionIcon}>{icon}</Text>
    </View>

    <Text style={styles.actionTitle}>{title}</Text>

    <Text style={styles.actionSubtitle}>{subtitle}</Text>
  </TouchableOpacity>
);

// Expense Row
const ExpenseRow = ({ expense }) => {
  const category = expense.category || 'Other';

  const categoryIcons = {
    Food: '🍔',
    Travel: '🚗',
    Shopping: '🛍️',
    Bills: '📄',
    Health: '💊',
    Education: '📚',
    Entertainment: '🎬',
    Other: '💰',
  };

  const icon = categoryIcons[category] || '💰';

  return (
    <View style={styles.expenseRow}>
      <View style={styles.expenseIconContainer}>
        <Text style={styles.expenseIcon}>{icon}</Text>
      </View>

      <View style={styles.expenseDetails}>
        <Text style={styles.expenseTitle} numberOfLines={1}>
          {expense.title || category}
        </Text>

        <Text style={styles.expenseCategory}>
          {category}
          {expense.expenseDate || expense.date
            ? ` • ${formatDate(expense.expenseDate || expense.date)}`
            : ''}
        </Text>
      </View>

      <View style={styles.expenseAmountContainer}>
        <Text style={styles.expenseAmount}>
          - ₹{Number(expense.amount || 0).toLocaleString('en-IN')}
        </Text>

        <View
          style={[
            styles.syncBadge,
            {
              backgroundColor:
                expense.syncStatus === 'SYNCED' ? '#DCFCE7' : '#FEF3C7',
            },
          ]}
        >
          <Text
            style={[
              styles.syncBadgeText,
              {
                color: expense.syncStatus === 'SYNCED' ? '#15803D' : '#B45309',
              },
            ]}
          >
            {expense.syncStatus === 'SYNCED' ? 'Synced' : 'Pending'}
          </Text>
        </View>
      </View>
    </View>
  );
};

// Date Formatter
const formatDate = dateValue => {
  if (!dateValue) return '';

  try {
    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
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

/* =========================================================
   DASHBOARD SCREEN
========================================================= */

export default function DashboardScreen({ navigation, onLogout, onChanged }) {
  const [items, setItems] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(false);

  // Load expenses
  const load = async () => {
    try {
      setLoading(true);

      const data = await listExpenses();

      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      Alert.alert('Error', 'Unable to load expenses.');
    } finally {
      setLoading(false);
    }
  };

  // Reload whenever dashboard comes into focus
  useFocusEffect(
    useCallback(() => {
      load();
    }, []),
  );

  // Dashboard calculations
  const total = useMemo(
    () => items.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
    [items],
  );

  const syncedCount = useMemo(
    () => items.filter(expense => expense.syncStatus === 'SYNCED').length,
    [items],
  );

  const pendingCount = items.length - syncedCount;

  const recentExpenses = useMemo(() => {
    return [...items]
      .sort((a, b) => {
        const dateA = new Date(a.expenseDate || a.date || 0).getTime();
        const dateB = new Date(b.expenseDate || b.date || 0).getTime();

        return dateB - dateA;
      })
      .slice(0, 3);
  }, [items]);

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
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          onLogout();
        },
      },
    ]);
  };

  /* =========================================================
     UI
  ========================================================= */


return (
  <SafeAreaView
    style={styles.safeArea}
    edges={['top', 'left', 'right']}
  >
    <StatusBar
      backgroundColor="#F5F7FA"
      barStyle="dark-content"
    />

    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSubtitle}>WELCOME BACK 👋</Text>
          <Text style={styles.headerTitle}>Expense Tracker</Text>
        </View>

        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <Text style={styles.profileIcon}>👤</Text>
        </TouchableOpacity>
      </View>

      {/* TOTAL EXPENSE */}
      <View style={styles.totalCard}>
        <View style={styles.totalCardTop}>
          <View>
            <Text style={styles.totalLabel}>Total Expenses</Text>
            <Text style={styles.totalAmount}>
              ₹{total.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>

          <View style={styles.totalIcon}>
            <Text style={{ fontSize: 26 }}>💰</Text>
          </View>
        </View>

        <View style={styles.totalCardDivider} />

        <View style={styles.totalCardBottom}>
          <View>
            <Text style={styles.totalBottomLabel}>
              Total Transactions
            </Text>
            <Text style={styles.totalBottomValue}>
              {items.length}
            </Text>
          </View>

          <View style={styles.totalCardStatus}>
            <Text style={styles.totalCardStatusText}>
              ● Local Data
            </Text>
          </View>
        </View>
      </View>

      {/* SYNC OVERVIEW */}
      <SectionHeader title="Sync Overview" />

      <View style={styles.statsContainer}>
        <StatCard
          title="Synced"
          value={syncedCount}
          icon="✓"
          color="#15803D"
          background="#DCFCE7"
        />

        <StatCard
          title="Pending"
          value={pendingCount}
          icon="⏳"
          color="#D97706"
          background="#FEF3C7"
        />
      </View>

      {/* QUICK ACTIONS */}
      <SectionHeader title="Quick Actions" />

      <View style={styles.quickActionsContainer}>
        <QuickAction
          icon="➕"
          title="Add Expense"
          subtitle="Record new"
          onPress={() => navigation.navigate('ExpenseForm')}
        />

        <QuickAction
          icon="📋"
          title="All Expenses"
          subtitle="View history"
          onPress={() => navigation.navigate('ExpenseList')}
        />

        <QuickAction
          icon="🔄"
          title="Sync Data"
          subtitle="Upload pending"
          onPress={handleSync}
        />
      </View>

      {/* RECENT EXPENSES */}
      <SectionHeader
        title="Recent Expenses"
        action="View All →"
        onPress={() => navigation.navigate('ExpenseList')}
      />

      <View style={styles.recentCard}>
        {loading ? (
          <Text style={styles.emptyText}>
            Loading expenses...
          </Text>
        ) : recentExpenses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🧾</Text>
            <Text style={styles.emptyTitle}>No expenses yet</Text>
            <Text style={styles.emptyText}>
              Start tracking your expenses today.
            </Text>

            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => navigation.navigate('ExpenseForm')}
            >
              <Text style={styles.emptyButtonText}>
                + Add your first expense
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          recentExpenses.map((expense, index) => (
            <React.Fragment
              key={expense.id || expense.localId || index}
            >
              <ExpenseRow expense={expense} />

              {index !== recentExpenses.length - 1 && (
                <View style={styles.expenseDivider} />
              )}
            </React.Fragment>
          ))
        )}
      </View>

      {/* SYNC BUTTON */}
      <View style={styles.syncButtonContainer}>
        <Button
          title="Sync Now"
          onPress={handleSync}
          loading={syncing}
        />
      </View>

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          🔒 Your expenses are stored on this device.
        </Text>

        <Text style={styles.footerSubText}>
          Offline-first • Sync whenever you want
        </Text>
      </View>

      {/* LOGOUT */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

    </ScrollView>
  </SafeAreaView>
);

}

/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  safeArea: {
  flex: 1,
  backgroundColor: '#F5F7FA',
},

  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },

  /* HEADER */

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#94A3B8',
    marginBottom: 5,
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#172B4D',
  },

  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#E8F0FE',
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileIcon: {
    fontSize: 22,
  },

  /* TOTAL CARD */

  totalCard: {
    backgroundColor: '#166534',
    borderRadius: 24,
    padding: 22,
    marginBottom: 26,
    elevation: 5,
    shadowColor: '#166534',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 10,
  },

  totalCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  totalLabel: {
    color: '#BBF7D0',
    fontSize: 14,
    fontWeight: '600',
  },

  totalAmount: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    marginTop: 10,
  },

  totalIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#FFFFFF20',
    justifyContent: 'center',
    alignItems: 'center',
  },

  totalCardDivider: {
    height: 1,
    backgroundColor: '#FFFFFF30',
    marginVertical: 20,
  },

  totalCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  totalBottomLabel: {
    color: '#BBF7D0',
    fontSize: 12,
  },

  totalBottomValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 5,
  },

  totalCardStatus: {
    backgroundColor: '#FFFFFF20',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },

  totalCardStatusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  /* SECTION HEADER */

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172B4D',
  },

  sectionAction: {
    fontSize: 13,
    color: '#15803D',
    fontWeight: '700',
  },

  /* STATS */

  
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 26,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EDF0F4',
  },

  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  statLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },

  statValue: {
    fontSize: 26,
    fontWeight: '900',
    marginTop: 5,
  },

  /* QUICK ACTIONS */

  quickActionsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26,
  },

  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EDF0F4',
    alignItems: 'center',
    minHeight: 120,
  },

  actionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  actionIcon: {
    fontSize: 20,
  },

  actionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#172B4D',
    textAlign: 'center',
  },

  actionSubtitle: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 5,
    textAlign: 'center',
  },

  /* RECENT EXPENSES */

  recentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#EDF0F4',
    marginBottom: 20,
  },

  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },

  expenseIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  expenseIcon: {
    fontSize: 21,
  },

  expenseDetails: {
    flex: 1,
    marginLeft: 12,
  },

  expenseTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
  },

  expenseCategory: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 5,
  },

  expenseAmountContainer: {
    alignItems: 'flex-end',
  },

  expenseAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#172B4D',
  },

  syncBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 6,
  },

  syncBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },

  expenseDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },

  /* EMPTY STATE */

  emptyContainer: {
    paddingVertical: 30,
    alignItems: 'center',
  },

  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172B4D',
  },

  emptyText: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },

  emptyButton: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },

  emptyButtonText: {
    color: '#15803D',
    fontWeight: '800',
    fontSize: 13,
  },

  /* SYNC */

  syncButtonContainer: {
    marginTop: 2,
    marginBottom: 16,
  },

  /* FOOTER */

  footer: {
    alignItems: 'center',
    paddingVertical: 18,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },

  footerSubText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 6,
  },

  /* LOGOUT */

  logoutButton: {
    alignItems: 'center',
    paddingVertical: 15,
    backgroundColor: '#FEE2E2',
    borderRadius: 14,
    marginTop: 8,
  },

  logoutText: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '800',
  },
});
