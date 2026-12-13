import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';

import { Field, Button } from '../components/UI';
import { addExpense, updateExpense, getExpense } from '../db/expenseStore';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';

const PRESET_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Health',
  'Education',
  'Entertainment',
  'Other',
];

const toLocalIsoDate = d => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseStoredDate = value => {
  if (!value) return new Date();
  const str = String(value).trim();
  const candidate = str.length === 10 ? `${str}T00:00:00` : str;
  const parsed = new Date(candidate);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const formatDisplayDate = d => {
  try {
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return toLocalIsoDate(d);
  }
};

export default function ExpenseFormScreen({ route, navigation, onChanged }) {
  const id = route.params?.localId;
  const editing = Boolean(id);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(new Date());
  const [notes, setNotes] = useState('');
  const [imagePath, setImagePath] = useState(null);
  const [dateOpen, setDateOpen] = useState(false);

  const [loadingInitial, setLoadingInitial] = useState(editing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: editing ? 'Edit Expense' : 'Add Expense',
    });
  }, [editing, navigation]);

  useEffect(() => {
    if (!id) return undefined;
    let active = true;

    (async () => {
      try {
        const record = await getExpense(id);
        if (!active) return;

        if (!record) {
          Alert.alert('Not Found', 'Expense record could not be found.');
          navigation.goBack();
          return;
        }

        setTitle(record.title || '');
        setAmount(String(record.amount ?? ''));
        setCategory(record.category || 'Other');
        setDate(parseStoredDate(record.expenseDate || record.date));
        setNotes(record.notes || '');
        setImagePath(record.imagePath || null);
      } catch {
        Alert.alert('Error', 'Unable to load expense details.');
      } finally {
        if (active) setLoadingInitial(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, navigation]);

  const handleAmountChange = text => {
    // Allow digits and at most one decimal point
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;
    setAmount(cleaned);
  };

  const captureReceipt = async () => {
    try {
      const r = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        saveToPhotos: false,
      });
      if (!r?.didCancel && !r?.errorCode && r?.assets?.[0]?.uri) {
        setImagePath(r.assets[0].uri);
      }
    } catch {
      Alert.alert('Camera Error', 'Unable to open camera.');
    }
  };

  const pickReceipt = async () => {
    try {
      const r = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });
      if (!r?.didCancel && !r?.errorCode && r?.assets?.[0]?.uri) {
        setImagePath(r.assets[0].uri);
      }
    } catch {
      Alert.alert('Gallery Error', 'Unable to open photo library.');
    }
  };

  const handleSave = async () => {
    const numericAmount = Number(amount);

    if (!title.trim()) {
      return Alert.alert('Validation', 'Please enter a title.');
    }
    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return Alert.alert('Validation', 'Please enter a valid amount greater than 0.');
    }
    if (!category.trim()) {
      return Alert.alert('Validation', 'Please select or enter a category.');
    }

    const payload = {
      title: title.trim(),
      amount: numericAmount,
      category: category.trim(),
      expenseDate: toLocalIsoDate(date),
      notes: notes.trim(),
      imagePath,
    };

    setSaving(true);
    try {
      if (editing) {
        await updateExpense(id, payload);
      } else {
        await addExpense(payload);
      }
      await onChanged?.();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Save Failed', e?.message || 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="small" color={COLORS.accentDark} />
          <Text style={styles.loadingText}>Loading expense...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* AMOUNT HERO CARD */}
          <View style={styles.amountHeroCard}>
            <Text style={styles.amountHeroLabel}>EXPENSE AMOUNT</Text>
            <View style={styles.amountInputRow}>
              <Text style={styles.currencyPrefix}>₹</Text>
              <TextInput
                value={amount}
                onChangeText={handleAmountChange}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor="#475569"
                style={styles.amountInput}
                autoFocus={!editing}
              />
            </View>
          </View>

          {/* DETAILS CARD */}
          <Text style={styles.sectionTitle}>Transaction Details</Text>
          <View style={styles.card}>
            <Field
              label="Title *"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Monthly Groceries, Fuel, Lunch"
            />

            {/* QUICK CATEGORY CHIPS */}
            <Text style={styles.fieldLabel}>Category *</Text>
            <View style={styles.chipsWrap}>
              {PRESET_CATEGORIES.map(item => {
                const active = category.trim().toLowerCase() === item.toLowerCase();
                return (
                  <TouchableOpacity
                    key={item}
                    onPress={() => setCategory(item)}
                    activeOpacity={0.75}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Field
              label="Custom / Selected Category"
              value={category}
              onChangeText={setCategory}
              placeholder="Or type a custom category"
            />

            {/* DATE PICKER FIELD */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Expense Date *</Text>
              <TouchableOpacity
                onPress={() => setDateOpen(true)}
                activeOpacity={0.75}
                style={styles.dateButton}
              >
                <Text style={styles.dateValue}>{formatDisplayDate(date)}</Text>
                <Text style={styles.dateAction}>Change</Text>
              </TouchableOpacity>
            </View>

            <Field
              label="Notes (Optional)"
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder="Add bill reference, merchant, or split note"
              style={styles.notesInput}
            />
          </View>

          {/* RECEIPT PHOTO CARD */}
          <Text style={styles.sectionTitle}>Receipt Attachment</Text>
          <View style={styles.card}>
            {imagePath ? (
              <View>
                <Image
                  source={{ uri: imagePath }}
                  style={styles.receiptPreview}
                  resizeMode="cover"
                />
                <View style={styles.receiptActionsRow}>
                  <TouchableOpacity
                    onPress={captureReceipt}
                    activeOpacity={0.75}
                    style={styles.receiptSecondaryBtn}
                  >
                    <Text style={styles.receiptSecondaryText}>Retake</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setImagePath(null)}
                    activeOpacity={0.75}
                    style={styles.receiptRemoveBtn}
                  >
                    <Text style={styles.receiptRemoveText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.receiptButtonsRow}>
                <TouchableOpacity
                  onPress={captureReceipt}
                  activeOpacity={0.75}
                  style={styles.receiptPickerBtn}
                >
                  <Text style={styles.receiptPickerTitle}>Camera</Text>
                  <Text style={styles.receiptPickerSub}>Capture receipt</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={pickReceipt}
                  activeOpacity={0.75}
                  style={styles.receiptPickerBtn}
                >
                  <Text style={styles.receiptPickerTitle}>Gallery</Text>
                  <Text style={styles.receiptPickerSub}>Choose photo</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* SAVE BUTTON */}
          <Button
            title={editing ? 'Update Expense' : 'Save Expense'}
            onPress={handleSave}
            loading={saving}
          />
          <Text style={styles.helperNote}>
            Saved locally first • Automatically marked for cloud sync
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <DatePicker
        modal
        open={dateOpen}
        date={date}
        mode="date"
        maximumDate={new Date()}
        onConfirm={selectedDate => {
          setDate(selectedDate);
          setDateOpen(false);
        }}
        onCancel={() => setDateOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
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

  /* AMOUNT HERO */
  amountHeroCard: {
    backgroundColor: COLORS.heroBg,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.heroBorder,
    ...SHADOWS.hero,
  },
  amountHeroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: '#94A3B8',
    marginBottom: 8,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencyPrefix: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.accent,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    paddingVertical: 4,
    fontVariant: ['tabular-nums'],
  },

  /* CARDS & FIELDS */
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 22,
    ...SHADOWS.card,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accentDark,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.successText,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 16,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  dateAction: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentDark,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },

  /* RECEIPT */
  receiptButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  receiptPickerBtn: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    paddingVertical: 18,
    alignItems: 'center',
  },
  receiptPickerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  receiptPickerSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  receiptPreview: {
    width: '100%',
    height: 180,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bg,
  },
  receiptActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  receiptSecondaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
  },
  receiptSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.successText,
  },
  receiptRemoveBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    alignItems: 'center',
  },
  receiptRemoveText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.dangerText,
  },
  helperNote: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 14,
  },
});