import React, { useCallback, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { FadeInItem } from '../../components/Motion';
import { LoadingView, EmptyView, ErrorView } from '../../components/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import * as serviceOrderRepository from '../../database/repositories/serviceOrderRepository';
import { formatCurrency, formatDate } from '../../utils/format';
import { colors, spacing, typography } from '../../theme';
import type { MaintenanceHistoryItem } from '../../types';

interface Section {
  title: string;
  data: MaintenanceHistoryItem[];
}

/** RF9 — histórico de manutenções agrupado por veículo (RT4: SectionList). */
export function HistoryScreen() {
  const { user } = useAuth();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!user) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const rows = await serviceOrderRepository.maintenanceHistoryByUser(user.id);
      const grouped = new Map<string, Section>();
      for (const row of rows) {
        const key = `${row.brand} ${row.model} · ${row.plate}`;
        if (!grouped.has(key)) grouped.set(key, { title: key, data: [] });
        grouped.get(key)!.data.push(row);
      }
      setSections(Array.from(grouped.values()));
    } catch {
      setError('Não foi possível carregar o histórico.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  }

  if (loading) return <Screen><LoadingView /></Screen>;
  if (error) return <Screen><ErrorView message={error} onRetry={load} /></Screen>;

  return (
    <Screen>
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.service_order_id)}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyView message="Nenhuma manutenção concluída ainda." icon="time-outline" />
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderItem={({ item, index }) => (
          <FadeInItem index={index}>
            <Card>
              <View style={styles.row}>
                <Text style={styles.date}>Concluída em {formatDate(item.finished_at)}</Text>
                {item.total != null && (
                  <Text style={styles.total}>{formatCurrency(item.total)}</Text>
                )}
              </View>
              <Text style={styles.diagnosis}>{item.diagnosis ?? 'Sem diagnóstico registrado.'}</Text>
            </Card>
          </FadeInItem>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1 },
  sectionHeader: {
    ...typography.h3,
    color: colors.primary,
    backgroundColor: colors.background,
    paddingVertical: spacing.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  date: { ...typography.label, color: colors.textMuted },
  total: { ...typography.h3, color: colors.success },
  diagnosis: { ...typography.body, color: colors.text, marginTop: spacing.xs },
});
