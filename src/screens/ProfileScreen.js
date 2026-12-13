import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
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
import { COLORS } from '../theme/tokens';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import DatePicker from 'react-native-date-picker';

import { Field, Button } from '../components/UI';
import { saveProfile, loadProfile } from '../db/expenseStore';

/* =========================================================
   DESIGN TOKENS (Matched with DashboardScreen)
========================================================= */

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

/* =========================================================
   HELPERS
========================================================= */

const getInitials = fullName => {
  const cleaned = String(fullName || '').trim();
  if (!cleaned) return 'US';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
};

const formatDisplayDate = date => {
  if (!date || Number.isNaN(date.getTime())) return 'Select date';
  try {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  }
};

/* =========================================================
   PROFILE SCREEN
========================================================= */

export default function ProfileScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState(new Date());
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [open, setOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const p = await loadProfile();
        if (!active || !p) return;

        setName(p.name || '');
        setEmail(p.email || '');
        setPhone(p.phone || '');
        setAddress(p.address || '');
        setGender(p.gender || '');
        setImageUri(p.imageUri || null);

        if (p.dob) {
          const parts = String(p.dob).split('/');
          if (parts.length === 3) {
            const [d, m, y] = parts;
            const parsed = new Date(Number(y), Number(m) - 1, Number(d));
            if (!Number.isNaN(parsed.getTime())) {
              setDob(parsed);
            }
          }
        }
      } catch {
        Alert.alert('Error', 'Unable to load profile details.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const isProfileComplete = useMemo(() => {
    return Boolean(
      name.trim() &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
        /^\d{10}$/.test(phone.trim()) &&
        gender &&
        address.trim(),
    );
  }, [name, email, phone, gender, address]);

  const initials = useMemo(() => getInitials(name), [name]);

  const pickPhoto = async () => {
    try {
      const r = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });

      if (r?.didCancel) return;
      if (r?.errorMessage) {
        Alert.alert('Photo Error', r.errorMessage);
        return;
      }

      if (r?.assets?.[0]?.uri) {
        setImageUri(r.assets[0].uri);
      }
    } catch {
      Alert.alert('Error', 'Could not open photo library.');
    }
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (!cleanName) {
      return Alert.alert('Validation', 'Please enter your full name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return Alert.alert('Validation', 'Please enter a valid email address.');
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      return Alert.alert('Validation', 'Phone number must be 10 digits.');
    }
    if (!gender) {
      return Alert.alert('Validation', 'Please select your gender.');
    }
    if (!cleanAddress) {
      return Alert.alert('Validation', 'Please enter your address.');
    }

    setSaving(true);
    try {
      await saveProfile({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        dob: `${dob.getDate()}/${dob.getMonth() + 1}/${dob.getFullYear()}`,
        address: cleanAddress,
        gender,
        imageUri,
      });

      setName(cleanName);
      setEmail(cleanEmail);
      setPhone(cleanPhone);
      setAddress(cleanAddress);

      Alert.alert('Saved', 'Your profile has been updated successfully.');
    } catch {
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar backgroundColor={COLORS.bg} barStyle="dark-content" />
        <View style={styles.centerLoading}>
          <ActivityIndicator size="small" color={COLORS.accentDark} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar backgroundColor={COLORS.bg} barStyle="dark-content" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* PAGE HEADER */}
          <View style={styles.header}>
            <Text style={styles.headerEyebrow}>ACCOUNT SETTINGS</Text>
            <Text style={styles.headerTitle}>User Profile</Text>
          </View>

          {/* PROFILE HERO CARD */}
          <View style={styles.heroCard}>
            <View style={styles.heroGlow} pointerEvents="none" />

            <View style={styles.heroTopRow}>
              <Text style={styles.heroTag}>PERSONAL ACCOUNT</Text>
              <View
                style={[
                  styles.statusPill,
                  !isProfileComplete && styles.statusPillIncomplete,
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isProfileComplete
                        ? COLORS.accent
                        : COLORS.warningDot,
                    },
                  ]}
                />
                <Text style={styles.statusText}>
                  {isProfileComplete ? 'Complete' : 'Incomplete'}
                </Text>
              </View>
            </View>

            <View style={styles.avatarRow}>
              <TouchableOpacity
                onPress={pickPhoto}
                activeOpacity={0.8}
                style={styles.avatarWrapper}
              >
                {imageUri ? (
                  <Image source={{ uri: imageUri }} style={styles.avatarImage} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitials}>{initials}</Text>
                  </View>
                )}

                <View style={styles.avatarEditBadge}>
                  <Text style={styles.avatarEditText}>+</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.heroInfo}>
                <Text style={styles.heroName} numberOfLines={1}>
                  {name.trim() || 'Set Your Name'}
                </Text>
                <Text style={styles.heroEmail} numberOfLines={1}>
                  {email.trim() || 'Add your email & contact details'}
                </Text>

                <View style={styles.photoActionsRow}>
                  <TouchableOpacity
                    onPress={pickPhoto}
                    activeOpacity={0.75}
                    style={styles.photoActionBtn}
                  >
                    <Text style={styles.photoActionText}>
                      {imageUri ? 'Change Photo' : 'Upload Photo'}
                    </Text>
                  </TouchableOpacity>

                  {imageUri ? (
                    <TouchableOpacity
                      onPress={() => setImageUri(null)}
                      activeOpacity={0.75}
                      style={styles.photoRemoveBtn}
                    >
                      <Text style={styles.photoRemoveText}>Remove</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </View>

          {/* SECTION 1: PERSONAL INFORMATION */}
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <View style={styles.formCard}>
            <Field
              label="Full Name *"
              value={name}
              onChangeText={setName}
              placeholder="Enter your full name"
              autoCapitalize="words"
            />

            {/* DATE OF BIRTH PICKER */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Date of Birth *</Text>
              <TouchableOpacity
                onPress={() => setOpen(true)}
                activeOpacity={0.75}
                style={styles.dateButton}
              >
                <Text style={styles.dateButtonText}>
                  {formatDisplayDate(dob)}
                </Text>
                <Text style={styles.dateButtonAction}>Change</Text>
              </TouchableOpacity>
            </View>

            {/* SEGMENTED GENDER SELECTOR */}
            <View style={styles.inputGroupLast}>
              <Text style={styles.fieldLabel}>Gender *</Text>
              <View style={styles.genderRow}>
                {GENDER_OPTIONS.map(option => {
                  const selected = gender === option;
                  return (
                    <TouchableOpacity
                      key={option}
                      onPress={() => setGender(option)}
                      activeOpacity={0.75}
                      style={[
                        styles.genderChip,
                        selected && styles.genderChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.genderChipText,
                          selected && styles.genderChipTextSelected,
                        ]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          {/* SECTION 2: CONTACT & ADDRESS */}
          <Text style={styles.sectionTitle}>Contact & Address</Text>

          <View style={styles.formCard}>
            <Field
              label="Email Address *"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@example.com"
            />

            <Field
              label="Phone Number *"
              value={phone}
              onChangeText={text => setPhone(text.replace(/[^0-9]/g, ''))}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
            />

            <Field
              label="Address *"
              value={address}
              onChangeText={setAddress}
              multiline
              placeholder="House no., street, city, state"
            />
          </View>

          {/* SAVE CTA */}
          <View style={styles.saveContainer}>
            <Button
              title="Save Profile"
              onPress={handleSave}
              loading={saving}
            />
            <Text style={styles.helperNote}>
              Profile information is stored locally on this device.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <DatePicker
        modal
        open={open}
        date={dob}
        mode="date"
        maximumDate={new Date()}
        onConfirm={selectedDate => {
          setDob(selectedDate);
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      />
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
  flex: {
    flex: 1,
  },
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
    fontWeight: '500',
    color: COLORS.textSecondary,
  },

  /* HEADER */
  header: {
    marginBottom: 18,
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

  /* HERO CARD */
  heroCard: {
    backgroundColor: COLORS.heroBg,
    borderRadius: 22,
    padding: 20,
    marginBottom: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.heroBorder,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.2,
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
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  heroTag: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: '#94A3B8',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillIncomplete: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarImage: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  avatarPlaceholder: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#1E293B',
    borderWidth: 2,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.accent,
    borderWidth: 2,
    borderColor: COLORS.heroBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEditText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 17,
  },
  heroInfo: {
    flex: 1,
    marginLeft: 16,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  heroEmail: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 4,
  },
  photoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  photoActionBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  photoActionText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
  photoRemoveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  photoRemoveText: {
    color: '#FCA5A5',
    fontSize: 11,
    fontWeight: '700',
  },

  /* SECTIONS & CARDS */
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 22,
    ...cardShadow,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputGroupLast: {
    marginBottom: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },

  /* DATE PICKER FIELD */
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  dateButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  dateButtonAction: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentDark,
  },

  /* GENDER SEGMENTED CONTROL */
  genderRow: {
    flexDirection: 'row',
    gap: 10,
  },
  genderChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  genderChipSelected: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accentDark,
  },
  genderChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  genderChipTextSelected: {
    color: '#065F46',
    fontWeight: '800',
  },

  /* FOOTER / SAVE */
  saveContainer: {
    marginTop: 4,
  },
  helperNote: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 14,
  },
});