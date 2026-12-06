import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { SearchInput } from '../../components/SearchInput';
import { FadeInItem } from '../../components/Motion';
import { LoadingView, EmptyView, ErrorView } from '../../components/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import * as vehicleRepository from '../../database/repositories/vehicleRepository';
import { colors, spacing, typography } from '../../theme';
import type { Vehicle } from '../../types';
import type { VehiclesStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<VehiclesStackParamList, 'VehicleList'>;

export function VehicleListScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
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
        setVehicles(await vehicleRepository.listByUser(user.id));
      } catch {
        setError('Não foi possível carregar os veículos.');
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
    if (!q) return vehicles;
    return vehicles.filter((v) =>
      `${v.brand} ${v.model} ${v.plate}`.toLowerCase().includes(q)
    );
  }, [vehicles, query]);

  if (loading) return <Screen><LoadingView /></Screen>;
  if (error) return <Screen><ErrorView message={error} onRetry={load} /></Screen>;

  return (
    <Screen>
      <Button title="+ Novo veículo" onPress={() => navigation.navigate('VehicleForm')} />
      {vehicles.length > 0 && (
        <View style={styles.searchWrapper}>
          <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar por placa ou modelo" />
        </View>
      )}
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyView
            message={query ? 'Nenhum veículo encontrado.' : 'Nenhum veículo cadastrado. Adicione o primeiro!'}
            icon="car-outline"
          />
        }
        renderItem={({ item, index }) => (
          <FadeInItem index={index}>
            <Card onPress={() => navigation.navigate('VehicleForm', { vehicleId: item.id })}>
              <View style={styles.row}>
                <Text style={styles.plate}>{item.plate}</Text>
                <Text style={styles.year}>{item.year}</Text>
              </View>
              <Text style={styles.name}>
                {item.brand} {item.model}
              </Text>
              {!!item.color && <Text style={styles.muted}>Cor: {item.color}</Text>}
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
  plate: {
    ...typography.h3,
    color: colors.primary,
    letterSpacing: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  year: { ...typography.label, color: colors.textMuted },
  name: { ...typography.body, color: colors.text, marginTop: spacing.sm, fontWeight: '600' },
  muted: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
