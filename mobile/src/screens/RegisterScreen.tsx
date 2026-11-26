import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { api, ApiError } from '../api/client';
import {
  validateConfirm,
  validateEmail,
  validatePassword,
} from '../utils/validation';
import { colors, radius, spacing, typography } from '../theme';
import type { AuthScreenProps } from '../navigation/types';

export function RegisterScreen({ navigation }: AuthScreenProps<'Register'>) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [errors, setErrors] = useState<{
    email?: string | null;
    password?: string | null;
    confirm?: string | null;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    const next = {
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirm(password, confirm),
    };
    setErrors(next);
    if (next.email || next.password || next.confirm) return;

    setServerError(null);
    setSubmitting(true);
    try {
      await api.register(email.trim(), password);
      navigation.navigate('Verify', { email: email.trim() });
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Could not create your account.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      scroll
      title="Create your account"
      subtitle="Manage your lifestyle tasks in one friendly place."
    >
      {serverError ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{serverError}</Text>
        </View>
      ) : null}

      <Input
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (errors.email) setErrors((e) => ({ ...e, email: null }));
        }}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        placeholder="you@example.com"
        error={errors.email}
      />
      <Input
        label="Password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (errors.password) setErrors((e) => ({ ...e, password: null }));
        }}
        secureTextEntry
        placeholder="At least 8 characters"
        error={errors.password}
      />
      <Input
        label="Confirm password"
        value={confirm}
        onChangeText={(t) => {
          setConfirm(t);
          if (errors.confirm) setErrors((e) => ({ ...e, confirm: null }));
        }}
        secureTextEntry
        placeholder="Re-enter your password"
        error={errors.confirm}
      />

      <Button title="Create account" onPress={onSubmit} loading={submitting} />

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <Text style={styles.link} onPress={() => navigation.navigate('Login')}>
          {' '}
          Log in
        </Text>
      </View>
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
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerText: { ...typography.body, color: colors.textMuted },
  link: { ...typography.label, color: colors.primaryDark },
});
