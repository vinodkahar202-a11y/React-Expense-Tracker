import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  RefreshControl,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listExpenses, deleteExpense } from '../db/expenseStore';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';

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

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'SYNCED', label: 'Synced' },
];

const formatDate = dateValue => {
  if (!dateValue) return '';
  try {
    const str = String(dateValue).trim();
    const d = new Date(str.length === 10 ? `${str}T00:00:00` : str);
    if (Number.isNaN(d.getTime())) return str;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(dateValue);
  }
};

const getCategoryMeta = category => {
  if (CATEGORY_META[category]) return CATEGORY_META[category];
  const code = String(category || 'OT')
    .trim()
    .slice(0, 2)
    .toUpperCase();
  return { code: code || 'OT', bg: '#F1F5F9', text: '#334155' };
};

const ExpenseListItem = React.memo(({ item, onEdit, onDelete }) => {
  const category = item.category || 'Other';
  const meta = getCategoryMeta(category);
  const isSynced = item.syncStatus === 'SYNCED';

  return (
    <View style={styles.itemCard}>
      <View style={styles.itemTopRow}>
        <View style={[styles.categoryBadge, { backgroundColor: meta.bg }]}>
          <Text style={[styles.categoryCode, { color: meta.text }]}>
            {meta.code}
          </Text>
        </View>

        <View style={styles.itemDetails}>
          <Text style={styles.itemTitle} numberOfLines={1}>
            {item.title || category}
          </Text>
          <Text style={styles.itemMeta} numberOfLines={1}>
            {category} • {formatDate(item.expenseDate || item.date)}
            {item.imagePath ? ' • Receipt' : ''}
          </Text>
        </View>

        <View style={styles.itemRight}>
          <Text style={styles.itemAmount}>
            -₹
            {Number(item.amount || 0).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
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
                  color: isSynced ? COLORS.successText : COLORS.warningText,
                },
              ]}
            >
              {isSynced ? 'Synced' : 'Pending'}
            </Text>
          </View>
        </View>
      </View>

      {item.notes ? (
        <Text style={styles.itemNotes} numberOfLines={2}>
          {item.notes}
        </Text>
      ) : null}

      <View style={styles.itemFooter}>
        <TouchableOpacity
          onPress={() => onEdit(item)}
          activeOpacity={0.75}
          style={styles.editBtn}
        >
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onDelete(item)}
          activeOpacity={0.75}
          style={styles.deleteBtn}
        >
          <Text style={styles.deleteBtnText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function ExpenseListScreen({
  navigation,
  refreshKey,
  onChanged,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const load = useCallback(async ({ isRefresh = false } = {}) => {
    try {
      if (isRefresh) setRefreshing(true);
      const data = await listExpenses();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      Alert.alert('Error', 'Unable to load expenses.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Auto-sync hone par bina navigate kiye live refresh karein
  useEffect(() => {
    if (refreshKey !== undefined) {
      load();
    }
  }, [refreshKey, load]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    items.forEach(x => {
      if (x.category) set.add(x.category);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter(item => {
      if (statusFilter === 'SYNCED' && item.syncStatus !== 'SYNCED') {
        return false;
      }
      if (statusFilter === 'PENDING' && item.syncStatus === 'SYNCED') {
        return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.title || ''} ${item.category || ''} ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, statusFilter, categoryFilter]);

  const filteredTotal = useMemo(
    () =>
      filteredItems.reduce((sum, x) => sum + Number(x.amount || 0), 0),
    [filteredItems],
  );

  const handleEdit = useCallback(
    item => {
      navigation.navigate('ExpenseForm', { localId: item.localId || item.id });
    },
    [navigation],
  );

  const handleDelete = useCallback(
    item => {
      Alert.alert(
        'Delete Expense',
        `Delete "${item.title || item.category}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              await deleteExpense(item.localId || item.id);
              await onChanged?.();
              await load();
            },
          },
        ],
      );
    },
    [load, onChanged],
  );

  const renderItem = useCallback(
    ({ item }) => (
      <ExpenseListItem
        item={item}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    ),
    [handleEdit, handleDelete],
  );

  const hasActiveFilter =
    Boolean(search.trim()) ||
    statusFilter !== 'ALL' ||
    categoryFilter !== 'All';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setCategoryFilter('All');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      {/* TOP SUMMARY & CONTROLS */}
      <View style={styles.controlsWrap}>
        <View style={styles.summaryBar}>
          <View>
            <Text style={styles.summaryLabel}>
              {hasActiveFilter ? 'FILTERED TOTAL' : 'TOTAL SPENT'}
            </Text>
            <Text style={styles.summaryTotal}>
              ₹
              {filteredTotal.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {filteredItems.length}{' '}
              {filteredItems.length === 1 ? 'record' : 'records'}
            </Text>
          </View>
        </View>

        {/* SEARCH BAR */}
        <View style={styles.searchBox}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search title, category, or notes..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.clearBtn}
            >
              <Text style={styles.clearBtnText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* STATUS SEGMENTED FILTER */}
        <View style={styles.statusRow}>
          {STATUS_FILTERS.map(f => {
            const active = statusFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setStatusFilter(f.key)}
                activeOpacity={0.75}
                style={[
                  styles.statusChip,
                  active && styles.statusChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    active && styles.statusChipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* CATEGORY CHIPS */}
        {categories.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {categories.map(cat => {
              const active = categoryFilter === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategoryFilter(cat)}
                  activeOpacity={0.75}
                  style={[
                    styles.catChip,
                    active && styles.catChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      active && styles.catChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {/* EXPENSE LIST */}
      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="small" color={COLORS.accentDark} />
          <Text style={styles.loadingText}>Loading expenses...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={x => String(x.localId || x.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={7}
          removeClippedSubviews
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load({ isRefresh: true })}
              tintColor={COLORS.heroBg}
              colors={[COLORS.accentDark]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Text style={styles.emptyIconText}>₹</Text>
              </View>
              <Text style={styles.emptyTitle}>
                {hasActiveFilter ? 'No matching expenses' : 'No expenses yet'}
              </Text>
              <Text style={styles.emptySub}>
                {hasActiveFilter
                  ? 'Try adjusting your search or filter selection.'
                  : 'Tap the + button below to record your first expense.'}
              </Text>

              {hasActiveFilter ? (
                <TouchableOpacity
                  onPress={resetFilters}
                  activeOpacity={0.8}
                  style={styles.emptyBtn}
                >
                  <Text style={styles.emptyBtnText}>Clear Filters</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}

      {/* FLOATING ADD BUTTON */}
      <TouchableOpacity
        onPress={() => navigation.navigate('ExpenseForm')}
        activeOpacity={0.85}
        style={styles.fab}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  controlsWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderColor: COLORS.divider,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.heroBg,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    ...SHADOWS.card,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#94A3B8',
  },
  summaryTotal: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  countBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  countBadgeText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },

  /* SEARCH */
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  clearBtn: {
    paddingLeft: 8,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },

  /* STATUS & CATEGORY FILTERS */
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  statusChipActive: {
    backgroundColor: COLORS.heroBg,
    borderColor: COLORS.heroBg,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statusChipTextActive: {
    color: '#FFFFFF',
  },
  categoryScroll: {
    gap: 8,
    paddingTop: 2,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accentDark,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.successText,
    fontWeight: '700',
  },

  /* LIST & CARDS */
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 96,
  },
  itemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  itemDetails: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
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
  itemNotes: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 10,
    lineHeight: 17,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: COLORS.divider,
  },
  editBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  deleteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.dangerText,
  },

  /* LOADING & EMPTY */
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyIconText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.accentDark,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 16,
    backgroundColor: COLORS.heroBg,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* FAB */
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.accentDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.hero,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 30,
  },
});