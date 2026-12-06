import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { SearchInput } from '../../components/SearchInput';
import { FadeInItem } from '../../components/Motion';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingView, EmptyView, ErrorView } from '../../components/StateViews';
import * as serviceOrderRepository from '../../database/repositories/serviceOrderRepository';
import { colors, spacing, typography } from '../../theme';
import type { ServiceOrderListItem } from '../../types';
import type { ServiceOrdersStackParamList } from '../../navigation/types';

type Row = ServiceOrderListItem;
type Props = NativeStackScreenProps<ServiceOrdersStackParamList, 'ServiceOrderList'>;

export function ServiceOrderListScreen({ navigation }: Props) {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setItems(await serviceOrderRepository.listAll());
    } catch {
      setError('Não foi possível carregar as ordens de serviço.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((o) =>
      `os ${o.id} ${o.brand} ${o.model} ${o.plate} ${o.status} ${o.client_name} ${o.mechanic_name ?? ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [items, query]);

  if (loading) return <Screen><LoadingView /></Screen>;
  if (error) return <Screen><ErrorView message={error} onRetry={load} /></Screen>;

  return (
    <Screen>
      <Text style={styles.heading}>Ordens de serviço</Text>
      {items.length > 0 && (
        <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar por placa, nº ou status" />
      )}
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyView
            message={query ? 'Nenhuma OS encontrada.' : 'Nenhuma OS aberta. Confirme um agendamento para gerar uma.'}
            icon="construct-outline"
          />
        }
        renderItem={({ item, index }) => (
          <FadeInItem index={index}>
            <Card onPress={() => navigation.navigate('ServiceOrderDetail', { serviceOrderId: item.id })}>
              <View style={styles.row}>
                <Text style={styles.title}>OS #{item.id}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.vehicle}>
                {item.brand} {item.model} · {item.plate}
              </Text>
              <Text style={styles.meta}>Cliente: {item.client_name}</Text>
              <Text style={styles.meta}>
                Mecânico: {item.mechanic_name ?? 'Não atribuído'}
              </Text>
            </Card>
          </FadeInItem>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  list: { flexGrow: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.h3, color: colors.text },
  vehicle: { ...typography.body, color: colors.text, marginTop: spacing.xs, fontWeight: '600' },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
