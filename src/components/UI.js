import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';

const s = StyleSheet.create({
  field: { marginBottom: 16 },
  label: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.bg,
  },
  button: {
    backgroundColor: COLORS.heroBg,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  secondary: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  disabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryText: {
    color: COLORS.successText,
  },
});

export function Field({ label, style, ...props }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor={COLORS.textMuted}
        style={[s.input, style]}
        {...props}
      />
    </View>
  );
}

export function Button({ title, onPress, loading, secondary, style }) {
  return (
    <TouchableOpacity
      disabled={loading}
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        s.button,
        secondary && s.secondary,
        loading && s.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? COLORS.accentDark : '#FFFFFF'} />
      ) : (
        <Text style={[s.buttonText, secondary && s.secondaryText]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export const styles = s;