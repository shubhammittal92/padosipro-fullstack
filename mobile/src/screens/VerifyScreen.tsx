import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button } from '../components/Button';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing, typography } from '../theme';
import type { AuthScreenProps } from '../navigation/types';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

export function VerifyScreen({ navigation, route }: AuthScreenProps<'Verify'>) {
  const { email } = route.params;
  const { signIn } = useAuth();

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const onVerify = async () => {
    if (code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code.`);
      return;
    }
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const result = await api.verify(email, code);
      await signIn(result.token, result.profileComplete);
      // Navigator switches to the app stack; it opens Profile or Home based on
      // profileComplete.
    } catch (err) {
      if (err instanceof ApiError) {
        const attempts = err.body.attemptsLeft;
        if (typeof attempts === 'number') {
          setError(`Incorrect code. ${attempts} attempt${attempts === 1 ? '' : 's'} left.`);
        } else {
          setError(err.message || 'That code is incorrect or has expired.');
        }
        setCode('');
      } else {
        setError('Could not verify the code. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    if (secondsLeft > 0 || resending) return;
    setError(null);
    setInfo(null);
    setResending(true);
    try {
      await api.resend(email);
      setInfo('A new code is on its way.');
      setSecondsLeft(RESEND_SECONDS);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429 && typeof err.body.retryAfterSeconds === 'number') {
          setSecondsLeft(err.body.retryAfterSeconds);
          setError(`Too many requests. Try again in ${err.body.retryAfterSeconds}s.`);
        } else {
          setError(err.message);
        }
      } else {
        setError('Could not resend the code.');
      }
    } finally {
      setResending(false);
    }
  };

  const cells = Array.from({ length: CODE_LENGTH }, (_, i) => i);

  return (
    <Screen
      scroll
      title="Verify your email"
      subtitle={`We sent a ${CODE_LENGTH}-digit code to ${email}.`}
      onBack={() => navigation.goBack()}
    >
      <Pressable style={styles.otpRow} onPress={() => inputRef.current?.focus()}>
        {cells.map((i) => {
          const char = code[i] ?? '';
          const isActive = i === code.length;
          return (
            <View
              key={i}
              style={[styles.cell, (char !== '' || isActive) && styles.cellActive]}
            >
              <Text style={styles.cellText}>{char}</Text>
            </View>
          );
        })}
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={(t) => {
            setCode(t.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH));
            if (error) setError(null);
          }}
          keyboardType="number-pad"
          maxLength={CODE_LENGTH}
          autoFocus
          caretHidden
          style={styles.hiddenInput}
          accessibilityLabel="Verification code"
        />
      </Pressable>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {info ? <Text style={styles.infoText}>{info}</Text> : null}

      <Button
        title="Verify"
        onPress={onVerify}
        loading={submitting}
        disabled={code.length !== CODE_LENGTH}
        style={styles.verifyButton}
      />

      <View style={styles.resendRow}>
        {secondsLeft > 0 ? (
          <Text style={styles.resendMuted}>Resend code in {secondsLeft}s</Text>
        ) : (
          <Text
            style={[styles.resendLink, resending && styles.resendMuted]}
            onPress={onResend}
          >
            {resending ? 'Sending…' : 'Resend code'}
          </Text>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  cell: {
    width: 48,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellActive: { borderColor: colors.primary },
  cellText: { fontSize: 22, fontWeight: '700', color: colors.text },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  errorText: { ...typography.caption, color: colors.danger, marginTop: spacing.md },
  infoText: { ...typography.caption, color: colors.success, marginTop: spacing.md },
  verifyButton: { marginTop: spacing.xl },
  resendRow: { alignItems: 'center', marginTop: spacing.lg },
  resendMuted: { ...typography.body, color: colors.textMuted },
  resendLink: { ...typography.label, color: colors.primaryDark },
});
