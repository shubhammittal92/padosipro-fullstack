import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { validateEmail, validateRequired } from '../utils/validation';
import { colors, radius, spacing, typography } from '../theme';
import type { AuthScreenProps } from '../navigation/types';

export function LoginScreen({ navigation }: AuthScreenProps<'Login'>) {
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    const next = {
      email: validateEmail(email),
      password: validateRequired(password, 'Password'),
    };
    setErrors(next);
    if (next.email || next.password) return;

    setServerError(null);
    setSubmitting(true);
    try {
      const result = await api.login(email.trim(), password);
      await signIn(result.token, result.profileComplete);
      // On success the navigator swaps to the app stack automatically.
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403 && err.body.needsVerification) {
          navigation.navigate('Verify', { email: email.trim() });
          return;
        }
        if (err.status === 401) {
          setServerError('Invalid email or password.');
          return;
        }
        setServerError(err.message);
        return;
      }
      setServerError('Could not log you in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scroll title="Welcome back" subtitle="Log in to pick up where you left off.">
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
        placeholder="Your password"
        error={errors.password}
      />

      <Button title="Log in" onPress={onSubmit} loading={submitting} />

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>New here?</Text>
        <Text style={styles.link} onPress={() => navigation.navigate('Register')}>
          {' '}
          Create an account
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
