import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { validateMobile, validateRequired } from '../utils/validation';
import { colors, radius, spacing, typography } from '../theme';
import type { AppScreenProps } from '../navigation/types';

export function ProfileScreen({ navigation }: AppScreenProps<'Profile'>) {
  const { token, setProfileComplete } = useAuth();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');

  const [errors, setErrors] = useState<{
    name?: string | null;
    mobile?: string | null;
    address?: string | null;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSave = async () => {
    const next = {
      name: validateRequired(name, 'Name'),
      mobile: validateMobile(mobile),
      address: validateRequired(address, 'Address'),
    };
    setErrors(next);
    if (next.name || next.mobile || next.address) return;
    if (!token) {
      setServerError('Your session expired. Please log in again.');
      return;
    }

    setServerError(null);
    setSubmitting(true);
    try {
      const trimmedBusiness = businessName.trim();
      await api.saveProfile(token, {
        name: name.trim(),
        mobile: `+91${mobile.replace(/\D/g, '')}`,
        address: address.trim(),
        ...(trimmedBusiness ? { businessName: trimmedBusiness } : {}),
      });
      setProfileComplete(true);
      navigation.navigate('TaskSelection');
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Could not save your profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      scroll
      title="Tell us about you"
      subtitle="A few details so we can personalise your tasks."
    >
      {serverError ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{serverError}</Text>
        </View>
      ) : null}

      <Input
        label="Full name"
        value={name}
        onChangeText={(t) => {
          setName(t);
          if (errors.name) setErrors((e) => ({ ...e, name: null }));
        }}
        placeholder="Your name"
        autoCapitalize="words"
        error={errors.name}
      />

      <View style={styles.mobileRow}>
        <View style={styles.prefix}>
          <Text style={styles.prefixText}>+91</Text>
        </View>
        <View style={styles.mobileInput}>
          <Input
            label="Mobile number"
            value={mobile}
            onChangeText={(t) => {
              setMobile(t.replace(/\D/g, '').slice(0, 10));
              if (errors.mobile) setErrors((e) => ({ ...e, mobile: null }));
            }}
            keyboardType="number-pad"
            maxLength={10}
            placeholder="10-digit number"
            error={errors.mobile}
          />
        </View>
      </View>

      <Input
        label="Address"
        value={address}
        onChangeText={(t) => {
          setAddress(t);
          if (errors.address) setErrors((e) => ({ ...e, address: null }));
        }}
        placeholder="Where should we reach you?"
        multiline
        numberOfLines={3}
        style={styles.multiline}
        error={errors.address}
      />

      <Input
        label="Business name"
        optional
        value={businessName}
        onChangeText={setBusinessName}
        placeholder="If you run a business"
        autoCapitalize="words"
      />

      <Button title="Save and continue" onPress={onSave} loading={submitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.dangerMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  bannerText: { ...typography.body, color: colors.danger },
  mobileRow: { flexDirection: 'row', alignItems: 'flex-start' },
  prefix: {
    height: 50,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 26,
  },
  prefixText: { ...typography.label, color: colors.primaryDark, fontSize: 16 },
  mobileInput: { flex: 1 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
});
