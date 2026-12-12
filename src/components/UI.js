import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
export function Field({ label, ...props }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#9CA3AF" style={s.input} {...props} />
    </View>
  );
}
export function Button({ title, onPress, loading, secondary, style }) {
  return (
    <TouchableOpacity
      disabled={loading}
      onPress={onPress}
      style={[s.button, secondary && s.secondary, style]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? '#166534' : '#fff'} />
      ) : (
        <Text style={[s.buttonText, secondary && { color: '#166534' }]}>
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}
export const styles = s;
const s = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { color: '#374151', fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#111827',
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#15803D',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  secondary: { backgroundColor: '#DCFCE7' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
