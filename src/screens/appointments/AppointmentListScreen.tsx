import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { SearchInput } from '../../components/SearchInput';
import { FadeInItem } from '../../components/Motion';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingView, EmptyView, ErrorView } from '../../components/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import * as appointmentRepository from '../../database/repositories/appointmentRepository';
import { formatDate } from '../../utils/format';
import { colors, spacing, typography } from '../../theme';
import type { AppointmentWithVehicle } from '../../types';
import type { AppointmentsStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AppointmentsStackParamList, 'AppointmentList'>;

export function AppointmentListScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [items, setItems] = useState<AppointmentWithVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(
    async (silent = false) => {
      if (!user) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        setItems(await appointmentRepository.listByUser(user.id));
      } catch {
        setError('Não foi possível carregar os agendamentos.');
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((a) =>
      `${a.brand} ${a.model} ${a.plate} ${a.description}`.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (loading) return <Screen><LoadingView /></Screen>;
  if (error) return <Screen><ErrorView message={error} onRetry={load} /></Screen>;

  return (
    <Screen>
      <Button title="+ Novo agendamento" onPress={() => navigation.navigate('AppointmentForm')} />
      {items.length > 0 && (
        <View style={styles.searchWrapper}>
          <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar agendamento" />
        </View>
      )}
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyView message={query ? 'Nenhum resultado.' : 'Nenhum agendamento ainda.'} icon="calendar-outline" />
        }
        renderItem={({ item, index }) => (
          <FadeInItem index={index}>
            <Card onPress={() => navigation.navigate('AppointmentDetail', { appointmentId: item.id })}>
              <View style={styles.row}>
                <Text style={styles.vehicle}>
                  {item.brand} {item.model} · {item.plate}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.date}>Data: {formatDate(item.requested_date)}</Text>
              <Text style={styles.desc} numberOfLines={2}>
                {item.description}
              </Text>
            </Card>
          </FadeInItem>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchWrapper: { marginTop: spacing.sm },
  list: { paddingTop: spacing.md, flexGrow: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vehicle: { ...typography.h3, color: colors.text, flex: 1, marginRight: spacing.sm },
  date: { ...typography.label, color: colors.textMuted, marginTop: spacing.sm },
  desc: { ...typography.body, color: colors.text, marginTop: spacing.xs },
});
