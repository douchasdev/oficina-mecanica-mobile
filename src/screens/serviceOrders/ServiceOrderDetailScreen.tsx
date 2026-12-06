import React, { useCallback, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { StatusBadge } from '../../components/StatusBadge';
import { SelectModal } from '../../components/SelectModal';
import { Icon, IconName } from '../../components/Icon';
import { LoadingView, ErrorView } from '../../components/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { notifyError } from '../../utils/haptics';
import { FadeInContent } from '../../components/Motion';
import * as serviceOrderRepository from '../../database/repositories/serviceOrderRepository';
import * as budgetRepository from '../../database/repositories/budgetRepository';
import * as authRepository from '../../database/repositories/authRepository';
import { persistPhoto } from '../../utils/photos';
import { validateRequired } from '../../utils/validation';
import { formatCurrency } from '../../utils/format';
import { colors, radius, spacing, typography } from '../../theme';
import type {
  ServiceOrderDetail,
  ServiceOrderPhoto,
  ServiceOrderStatus,
  Budget,
  User,
} from '../../types';
import type { SelectOption } from '../../components/SelectModal';
import type { ServiceOrdersStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<ServiceOrdersStackParamList, 'ServiceOrderDetail'>;

const STATUS_OPTIONS: { label: string; value: ServiceOrderStatus }[] = [
  { label: 'Aguardando', value: 'aguardando' },
  { label: 'Em diagnóstico', value: 'em_diagnostico' },
  { label: 'Aguardando aprovação', value: 'aguardando_aprovacao' },
  { label: 'Em execução', value: 'em_execucao' },
  { label: 'Concluída', value: 'concluida' },
  { label: 'Entregue', value: 'entregue' },
];

export function ServiceOrderDetailScreen({ route, navigation }: Props) {
  const { serviceOrderId } = route.params;
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [order, setOrder] = useState<ServiceOrderDetail | null>(null);
  const [photos, setPhotos] = useState<ServiceOrderPhoto[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [mechanics, setMechanics] = useState<SelectOption[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const so = await serviceOrderRepository.findDetailById(serviceOrderId);
      setOrder(so);
      setDiagnosis(so?.diagnosis ?? '');
      setPhotos(await serviceOrderRepository.listPhotos(serviceOrderId));
      setBudget(await budgetRepository.findByServiceOrder(serviceOrderId));
    } catch {
      setError('Não foi possível carregar a ordem de serviço.');
    } finally {
      setLoading(false);
    }
  }, [serviceOrderId]);

  // Admin carrega a lista de mecânicos para atribuir à OS.
  useFocusEffect(
    useCallback(() => {
      if (!isAdmin) return;
      authRepository
        .listMechanics()
        .then((list: User[]) =>
          setMechanics(list.map((m) => ({ label: m.name, value: String(m.id) })))
        )
        .catch(() => setMechanics([]));
    }, [isAdmin])
  );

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

  // RF5: mecânico registra diagnóstico.
  function saveDiagnosis() {
    const err = validateRequired(diagnosis, 'Diagnóstico');
    if (err) {
      Alert.alert('Validação', err);
      return;
    }
    run(() => serviceOrderRepository.setDiagnosis(serviceOrderId, diagnosis), 'Diagnóstico salvo.');
  }

  // Admin atribui o mecânico responsável pela OS.
  function assignMechanic(mechanicId: number) {
    run(() => serviceOrderRepository.assignMechanic(serviceOrderId, mechanicId), 'Mecânico atribuído.');
  }

  // RF8: atualiza status da OS.
  function changeStatus(status: ServiceOrderStatus) {
    run(() => serviceOrderRepository.updateStatus(serviceOrderId, status), 'Status atualizado.');
  }

  // RT8 (alternativa): escolher foto da galeria.
  async function pickFromGallery() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão negada', 'Libere o acesso às fotos para anexar da galeria.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.6 });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (!uri) return;
    await run(async () => {
      const stored = await persistPhoto(uri);
      await serviceOrderRepository.addPhoto(serviceOrderId, stored);
    }, 'Foto adicionada.');
  }

  if (loading) return <Screen><LoadingView /></Screen>;
  if (error || !order) {
    return <Screen><ErrorView message={error ?? 'OS não encontrada.'} onRetry={load} /></Screen>;
  }

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.container}>
        <FadeInContent>
        <Card>
          <View style={styles.row}>
            <Text style={styles.title}>OS #{order.id}</Text>
            <StatusBadge status={order.status} />
          </View>
        </Card>

        {/* Vínculos: veículo, cliente e mecânico */}
        <Card>
          <Text style={styles.section}>Vínculos</Text>
          <InfoRow icon="car-outline" label="Veículo"
            value={`${order.brand} ${order.model} · ${order.plate} (${order.year})`} />
          <InfoRow icon="person-outline" label="Cliente"
            value={order.client_phone ? `${order.client_name} · ${order.client_phone}` : order.client_name} />
          <InfoRow icon="construct-outline" label="Mecânico responsável"
            value={order.mechanic_name ?? 'Não atribuído'}
            muted={!order.mechanic_name} />

          {/* Admin escolhe o mecânico responsável */}
          {isAdmin && (
            <View style={styles.assignBox}>
              <SelectModal
                label="Atribuir mecânico"
                value={order.mechanic_id ? String(order.mechanic_id) : null}
                options={mechanics}
                onSelect={(o) => assignMechanic(Number(o.value))}
                placeholder={mechanics.length ? 'Selecione o mecânico' : 'Nenhum mecânico cadastrado'}
                disabled={mechanics.length === 0 || busy}
              />
            </View>
          )}
        </Card>

        {/* RF5 — Diagnóstico */}
        <Card>
          <Text style={styles.section}>Diagnóstico</Text>
          <Input
            label="Serviços necessários / diagnóstico"
            value={diagnosis}
            onChangeText={setDiagnosis}
            placeholder="Descreva o diagnóstico e serviços"
            multiline
            numberOfLines={4}
            style={styles.textarea}
          />
          <Button title="Salvar diagnóstico" onPress={saveDiagnosis} loading={busy} />
        </Card>

        {/* RT8 — Fotos */}
        <Card>
          <Text style={styles.section}>Fotos do veículo</Text>
          <View style={styles.photoGrid}>
            {photos.map((p) => (
              <Image key={p.id} source={{ uri: p.uri }} style={styles.photo} />
            ))}
            {photos.length === 0 && <Text style={styles.muted}>Nenhuma foto ainda.</Text>}
          </View>
          <Button
            title="Capturar foto"
            icon="camera-outline"
            variant="ghost"
            onPress={() => navigation.navigate('CameraCapture', { serviceOrderId })}
          />
          <Button
            title="Escolher da galeria"
            icon="images-outline"
            variant="ghost"
            onPress={pickFromGallery}
            style={styles.spaced}
          />
        </Card>

        {/* RF6 — Orçamento */}
        <Card>
          <Text style={styles.section}>Orçamento</Text>
          {budget ? (
            <View style={styles.row}>
              <Text style={styles.value}>Total: {formatCurrency(budget.total)}</Text>
              <StatusBadge status={budget.status} />
            </View>
          ) : (
            <Text style={styles.muted}>Nenhum orçamento criado.</Text>
          )}
          <Button
            title={budget ? 'Refazer orçamento' : 'Elaborar orçamento'}
            variant="secondary"
            onPress={() => navigation.navigate('BudgetForm', { serviceOrderId })}
            style={styles.spaced}
          />
        </Card>

        {/* RF8 — Status */}
        <Card>
          <Text style={styles.section}>Status da OS</Text>
          <SelectModal
            label="Atualizar status"
            value={order.status}
            options={STATUS_OPTIONS}
            onSelect={(o) => changeStatus(o.value as ServiceOrderStatus)}
          />
        </Card>
        </FadeInContent>
      </ScrollView>
    </Screen>
  );
}

/** Linha de informação com ícone, rótulo e valor. */
function InfoRow({
  icon,
  label,
  value,
  muted,
}: {
  icon: IconName;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={18} color={colors.primary} />
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={[styles.infoValue, muted && styles.infoMuted]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.h3, color: colors.text },
  section: { ...typography.h3, color: colors.primary, marginBottom: spacing.sm },
  value: { ...typography.body, color: colors.text },
  muted: { ...typography.body, color: colors.textMuted },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.sm },
  infoText: { flex: 1 },
  infoLabel: { ...typography.caption, color: colors.textMuted },
  infoValue: { ...typography.body, color: colors.text, fontWeight: '600' },
  infoMuted: { color: colors.textMuted, fontStyle: 'italic', fontWeight: '400' },
  assignBox: { marginTop: spacing.xs },
  textarea: { height: 90, textAlignVertical: 'top' },
  spaced: { marginTop: spacing.sm },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  photo: { width: 90, height: 90, borderRadius: radius.sm, backgroundColor: colors.border },
});
