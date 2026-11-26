import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing, typography } from '../theme';
import type { Task } from '../api/types';
import type { AppScreenProps } from '../navigation/types';

type Status = 'loading' | 'ready' | 'error';

export function HomeScreen({ navigation }: AppScreenProps<'Home'>) {
  const { token, signOut } = useAuth();

  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);

  const load = useCallback(async () => {
    if (!token) {
      setStatus('error');
      setErrorMessage('Your session expired. Please log in again.');
      return;
    }
    setStatus('loading');
    try {
      const data = await api.getSelectedTasks(token);
      setTasks(data.tasks);
      setStatus('ready');
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Could not load your tasks.');
      setStatus('error');
    }
  }, [token]);

  // Reload whenever the screen gains focus (e.g. returning from selection).
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      void load();
    });
    return unsubscribe;
  }, [navigation, load]);

  const onLogout = () => {
    void signOut();
  };

  const renderContent = () => {
    if (status === 'loading') return <LoadingState message="Loading your tasks…" />;
    if (status === 'error') {
      return <ErrorState message={errorMessage} onRetry={() => void load()} />;
    }
    if (tasks.length === 0) {
      return (
        <EmptyState
          title="No tasks yet"
          message="You haven't picked any tasks. Add a few to get started."
          actionLabel="Choose tasks"
          onAction={() => navigation.navigate('TaskSelection')}
        />
      );
    }
    return (
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {tasks.map((task) => (
          <View key={task.id} style={styles.card}>
            <Text style={styles.cardTitle}>{task.name}</Text>
            <Text style={styles.cardDesc}>{task.description}</Text>
          </View>
        ))}
        <Button
          title="Edit selection"
          variant="secondary"
          onPress={() => navigation.navigate('TaskSelection')}
          style={styles.editButton}
        />
      </ScrollView>
    );
  };

  return (
    <Screen contentStyle={styles.screenContent}>
      <View style={styles.topBar}>
        <View style={styles.flex}>
          <Text style={styles.title}>Your tasks</Text>
          <Text style={styles.subtitle}>Everything you're managing with Padosi Pro.</Text>
        </View>
        <Pressable
          onPress={onLogout}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.logout}
        >
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </View>
      <View style={styles.body}>{renderContent()}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: { padding: 0 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  title: { ...typography.title },
  subtitle: { ...typography.subtitle, marginTop: spacing.xs },
  logout: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryMuted,
  },
  logoutText: { ...typography.label, color: colors.primaryDark },
  body: { flex: 1, paddingHorizontal: spacing.xl },
  listContent: { paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardTitle: { ...typography.label, fontSize: 16 },
  cardDesc: { ...typography.caption, marginTop: spacing.xs },
  editButton: { marginTop: spacing.md },
});
