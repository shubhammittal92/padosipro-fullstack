import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Screen } from '../components/Screen';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing, typography } from '../theme';
import type { TaskCategory } from '../api/types';
import type { AppScreenProps } from '../navigation/types';

type Status = 'loading' | 'ready' | 'error';

export function TaskSelectionScreen({ navigation }: AppScreenProps<'TaskSelection'>) {
  const { token, me } = useAuth();

  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(me?.selectedTaskIds ?? []),
  );
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) {
      setStatus('error');
      setErrorMessage('Your session expired. Please log in again.');
      return;
    }
    setStatus('loading');
    try {
      const data = await api.getTasks(token);
      setCategories(data);
      setStatus('ready');
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Could not load tasks.');
      setStatus('error');
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories
      .map((cat) => ({
        ...cat,
        tasks: cat.tasks.filter((t) => t.name.toLowerCase().includes(q)),
      }))
      .filter((cat) => cat.tasks.length > 0);
  }, [categories, query]);

  const totalTasks = useMemo(
    () => categories.reduce((sum, c) => sum + c.tasks.length, 0),
    [categories],
  );

  const onConfirm = async () => {
    if (!token || selected.size === 0) return;
    setSaveError(null);
    setSaving(true);
    try {
      await api.selectTasks(token, Array.from(selected));
      navigation.navigate('Home');
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save your selection.');
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <Screen title="Choose your tasks">
        <LoadingState message="Loading tasks…" />
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen title="Choose your tasks">
        <ErrorState message={errorMessage} onRetry={() => void load()} />
      </Screen>
    );
  }

  if (totalTasks === 0) {
    return (
      <Screen title="Choose your tasks">
        <EmptyState
          title="No tasks available"
          message="There aren't any tasks to choose from right now."
          actionLabel="Reload"
          onAction={() => void load()}
        />
      </Screen>
    );
  }

  return (
    <Screen
      title="Choose your tasks"
      subtitle="Pick everything you'd like help managing."
      footer={
        <>
          {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}
          <Button
            title={
              selected.size > 0 ? `Confirm ${selected.size} selected` : 'Select at least one'
            }
            onPress={onConfirm}
            loading={saving}
            disabled={selected.size === 0}
          />
        </>
      }
    >
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search tasks"
        placeholderTextColor={colors.textMuted}
        style={styles.search}
        autoCorrect={false}
      />

      {filtered.length === 0 ? (
        <View style={styles.noResults}>
          <Text style={styles.noResultsText}>No tasks match “{query.trim()}”.</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {filtered.map((cat) => (
            <View key={cat.category} style={styles.category}>
              <Text style={styles.categoryTitle}>{cat.category}</Text>
              {cat.tasks.map((task) => {
                const isSelected = selected.has(task.id);
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => toggle(task.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    style={[styles.card, isSelected && styles.cardSelected]}
                  >
                    <View style={styles.cardBody}>
                      <Text style={styles.cardTitle}>{task.name}</Text>
                      <Text style={styles.cardDesc}>{task.description}</Text>
                    </View>
                    <View style={[styles.checkbox, isSelected && styles.checkboxOn]}>
                      {isSelected ? <Text style={styles.checkmark}>✓</Text> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  list: { flex: 1, marginHorizontal: -spacing.xl },
  listContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  category: { marginBottom: spacing.lg },
  categoryTitle: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardSelected: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  cardBody: { flex: 1, paddingRight: spacing.md },
  cardTitle: { ...typography.label, fontSize: 16 },
  cardDesc: { ...typography.caption, marginTop: spacing.xs },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.white, fontWeight: '800', fontSize: 15 },
  noResults: { paddingVertical: spacing.xxl, alignItems: 'center' },
  noResultsText: { ...typography.subtitle },
  saveError: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
});
