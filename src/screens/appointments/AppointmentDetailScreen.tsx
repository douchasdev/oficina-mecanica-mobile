import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { StatusBadge } from '../../components/StatusBadge';
import { LoadingView, ErrorView } from '../../components/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { notifyError } from '../../utils/haptics';
import { FadeInContent } from '../../components/Motion';
import * as appointmentRepository from '../../database/repositories/appointmentRepository';
import * as serviceOrderRepository from '../../database/repositories/serviceOrderRepository';
import * as budgetRepository from '../../database/repositories/budgetRepository';
import { formatCurrency, formatDate } from '../../utils/format';
import { colors, radius, spacing, typography } from '../../theme';
import type { Appointment, Budget, BudgetItem, ServiceOrderDetail } from '../../types';

/** Compartilhada entre fluxos de cliente e admin. */
export function AppointmentDetailScreen({ route, navigation }: any) {
  const { appointmentId } = route.params as { appointmentId: number };
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [order, setOrder] = useState<ServiceOrderDetail | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const appt = await appointmentRepository.findById(appointmentId);
      setAppointment(appt);
      const base = await serviceOrderRepository.findByAppointment(appointmentId);
      const so = base ? await serviceOrderRepository.findDetailById(base.id) : null;
      setOrder(so);
      if (so) {
        const b = await budgetRepository.findByServiceOrder(so.id);
        setBudget(b);
        setItems(b ? await budgetRepository.listItems(b.id) : []);
      } else {
        setBudget(null);
        setItems([]);
      }
    } catch {
      setError('Não foi possível carregar o agendamento.');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function run(action: () => Promise<void>, successMsg?: string) {
    setBusy(true);
    try {
      await action();
      await load();
      if (successMsg) showToast(successMsg);
    } catch {
      notifyError();
      Alert.alert('Erro', 'Operação não concluída.');
    } finally {
      setBusy(false);
    }
  }

  // Admin: confirma e abre a ordem de serviço.
  function confirmAppointment() {
    run(async () => {
      await appointmentRepository.updateStatus(appointmentId, 'confirmado');
      await serviceOrderRepository.ensureForAppointment(appointmentId);
    }, 'Agendamento confirmado. OS aberta.');
  }

  function cancelAppointment() {
    run(() => appointmentRepository.updateStatus(appointmentId, 'cancelado'), 'Agendamento cancelado.');
  }

  // Cliente cancela o próprio agendamento (enquanto não iniciado).
  function confirmCancel() {
    Alert.alert('Cancelar agendamento', 'Deseja realmente cancelar este agendamento?', [
      { text: 'Não', style: 'cancel' },
      { text: 'Sim, cancelar', style: 'destructive', onPress: cancelAppointment },
    ]);
  }

  // Cliente: aprova/rejeita orçamento (RF7).
  function decideBudget(status: 'aprovado' | 'rejeitado') {
    if (!budget || !order) return;
    run(
      () => budgetRepository.setStatus(budget.id, status, order.id),
      status === 'aprovado' ? 'Orçamento aprovado.' : 'Orçamento rejeitado.'
    );
  }

  if (loading) return <Screen><LoadingView /></Screen>;
  if (error || !appointment) {
    return <Screen><ErrorView message={error ?? 'Agendamento não encontrado.'} onRetry={load} /></Screen>;
  }

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.container}>
        <FadeInContent>
        <Card>
          <View style={styles.row}>
            <Text style={styles.title}>Agendamento #{appointment.id}</Text>
            <StatusBadge status={appointment.status} />
          </View>
          <Text style={styles.label}>Data solicitada</Text>
          <Text style={styles.value}>{formatDate(appointment.requested_date)}</Text>
          <Text style={styles.label}>Descrição</Text>
          <Text style={styles.value}>{appointment.description}</Text>
        </Card>

        {appointment.latitude != null && appointment.longitude != null && (
          <Card>
            <Text style={styles.label}>Local do atendimento</Text>
            <View style={styles.mapWrapper}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: appointment.latitude,
                  longitude: appointment.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                scrollEnabled={false}
              >
                <Marker
                  coordinate={{ latitude: appointment.latitude, longitude: appointment.longitude }}
                />
              </MapView>
            </View>
          </Card>
        )}

        {order && (
          <Card>
            <View style={styles.row}>
              <Text style={styles.title}>Ordem de serviço</Text>
              <StatusBadge status={order.status} />
            </View>
            <Text style={styles.label}>Mecânico responsável</Text>
            <Text style={styles.value}>{order.mechanic_name ?? 'Ainda não atribuído'}</Text>
            {!!order.diagnosis && (
              <>
                <Text style={styles.label}>Diagnóstico</Text>
                <Text style={styles.value}>{order.diagnosis}</Text>
              </>
            )}
          </Card>
        )}

        {budget && (
          <Card>
            <View style={styles.row}>
              <Text style={styles.title}>Orçamento</Text>
              <StatusBadge status={budget.status} />
            </View>
            {items.map((it) => (
              <View key={it.id} style={styles.itemRow}>
                <Text style={styles.itemText}>
                  {it.quantity}x {it.description} ({it.type === 'peca' ? 'Peça' : 'Serviço'})
                </Text>
                <Text style={styles.itemText}>{formatCurrency(it.quantity * it.unit_price)}</Text>
              </View>
            ))}
            <View style={[styles.itemRow, styles.totalRow]}>
              <Text style={styles.total}>Total</Text>
              <Text style={styles.total}>{formatCurrency(budget.total)}</Text>
            </View>

            {/* Cliente aprova/rejeita (RF7) */}
            {!isAdmin && budget.status === 'pendente' && (
              <View style={styles.actions}>
                <Button title="Aprovar" onPress={() => decideBudget('aprovado')} loading={busy} />
                <Button
                  title="Rejeitar"
                  variant="danger"
                  onPress={() => decideBudget('rejeitado')}
                  loading={busy}
                  style={styles.spaced}
                />
              </View>
            )}
          </Card>
        )}

        {/* Cliente cancela o próprio agendamento enquanto não iniciado */}
        {!isAdmin &&
          (appointment.status === 'solicitado' || appointment.status === 'confirmado') && (
            <Button
              title="Cancelar agendamento"
              variant="danger"
              onPress={confirmCancel}
              loading={busy}
              style={styles.spaced}
            />
          )}

        {/* Ações do admin (RF4) */}
        {isAdmin && (
          <View style={styles.adminActions}>
            {appointment.status === 'solicitado' && (
              <Button title="Confirmar e abrir OS" onPress={confirmAppointment} loading={busy} />
            )}
            {order && (
              <Button
                title="Gerenciar ordem de serviço"
                variant="secondary"
                onPress={() =>
                  navigation
                    .getParent()
                    ?.navigate('ServiceOrdersTab', {
                      screen: 'ServiceOrderDetail',
                      params: { serviceOrderId: order.id },
                    })
                }
                style={styles.spaced}
              />
            )}
            {appointment.status !== 'cancelado' && appointment.status !== 'concluido' && (
              <Button
                title="Cancelar agendamento"
                variant="danger"
                onPress={cancelAppointment}
                loading={busy}
                style={styles.spaced}
              />
            )}
          </View>
        )}
        </FadeInContent>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  title: { ...typography.h3, color: colors.text },
  label: { ...typography.label, color: colors.textMuted, marginTop: spacing.sm },
  value: { ...typography.body, color: colors.text },
  mapWrapper: { height: 180, borderRadius: radius.md, overflow: 'hidden', marginTop: spacing.sm },
  map: { flex: 1 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  itemText: { ...typography.body, color: colors.text },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.xs, paddingTop: spacing.sm },
  total: { ...typography.h3, color: colors.primary },
  actions: { marginTop: spacing.md },
  adminActions: { marginTop: spacing.sm },
  spaced: { marginTop: spacing.sm },
});
