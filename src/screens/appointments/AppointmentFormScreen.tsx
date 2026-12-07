import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, MapPressEvent } from 'react-native-maps';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Location from 'expo-location';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { SelectModal, SelectOption } from '../../components/SelectModal';
import { Icon } from '../../components/Icon';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { notifyError } from '../../utils/haptics';
import * as vehicleRepository from '../../database/repositories/vehicleRepository';
import * as appointmentRepository from '../../database/repositories/appointmentRepository';
import { validateRequired, firstError } from '../../utils/validation';
import { formatDate } from '../../utils/format';
import { colors, radius, spacing, typography } from '../../theme';
import type { AppointmentsStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AppointmentsStackParamList, 'AppointmentForm'>;

// Região inicial padrão (centro aproximado do Brasil) até obter GPS.
const INITIAL_REGION = {
  latitude: -24.86,
  longitude: -54.33, // Santa Helena/PR
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export function AppointmentFormScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [vehicles, setVehicles] = useState<SelectOption[]>([]);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [date, setDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!user) return;
    vehicleRepository
      .listByUser(user.id)
      .then((list) =>
        setVehicles(list.map((v) => ({ label: `${v.brand} ${v.model} · ${v.plate}`, value: String(v.id) })))
      )
      .catch(() => setVehicles([]));
  }, [user]);

  // RT9: obtém a localização atual do cliente via GPS.
  async function useCurrentLocation() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Habilite a localização para marcar o endereço do atendimento.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      Alert.alert('GPS', 'Não foi possível obter sua localização.');
    } finally {
      setLocating(false);
    }
  }

  function handleMapPress(e: MapPressEvent) {
    setCoords(e.nativeEvent.coordinate);
  }

  function validateDate(): string | null {
    if (!date) return 'Selecione uma data.';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const chosen = new Date(date);
    chosen.setHours(0, 0, 0, 0);
    if (chosen < today) return 'A data não pode estar no passado.';
    return null;
  }

  async function handleSave() {
    const validation = firstError([
      vehicleId ? null : 'Selecione um veículo.',
      validateDate(),
      validateRequired(description, 'Descrição'),
    ]);
    if (validation) {
      setError(validation);
      return;
    }
    if (!user || !vehicleId || !date) return;
    setError(null);
    setSaving(true);
    try {
      await appointmentRepository.create({
        vehicle_id: Number(vehicleId),
        user_id: user.id,
        requested_date: date.toISOString(),
        description,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
      });
      showToast('Agendamento solicitado.');
      navigation.goBack();
    } catch {
      notifyError();
      Alert.alert('Erro', 'Não foi possível criar o agendamento.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Novo agendamento</Text>

        {vehicles.length === 0 ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              Cadastre um veículo antes de agendar um serviço.
            </Text>
          </View>
        ) : (
          <SelectModal
            label="Veículo"
            value={vehicleId}
            options={vehicles}
            onSelect={(o) => setVehicleId(o.value)}
            placeholder="Selecione o veículo"
          />
        )}

        <Text style={styles.label}>Data desejada</Text>
        <TouchableOpacity
          style={styles.dateField}
          onPress={() => setShowPicker(true)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Selecionar data desejada"
        >
          <Text style={date ? styles.dateText : styles.datePlaceholder}>
            {date ? formatDate(date.toISOString()) : 'Toque para escolher a data'}
          </Text>
          <Icon name="calendar-outline" size={18} color={colors.textMuted} />
        </TouchableOpacity>
        {showPicker && (
          <DateTimePicker
            value={date ?? new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            minimumDate={new Date()}
            onValueChange={(_event, selected) => {
              // Android fecha o diálogo ao confirmar; no iOS (inline) ele segue visível.
              setShowPicker(Platform.OS === 'ios');
              setDate(selected);
            }}
            onDismiss={() => setShowPicker(false)}
          />
        )}

        <Input
          label="Descrição do problema"
          value={description}
          onChangeText={setDescription}
          placeholder="Ex.: Barulho no freio dianteiro"
          multiline
          numberOfLines={3}
          style={styles.textarea}
          error={error}
        />

        <Text style={styles.label}>Local do atendimento</Text>
        <Button
          title={locating ? 'Obtendo localização...' : 'Usar minha localização atual'}
          icon="location-outline"
          variant="ghost"
          onPress={useCurrentLocation}
          loading={locating}
          style={styles.spaced}
        />
        <Text style={styles.hint}>Ou toque no mapa para marcar o local.</Text>

        <View style={styles.mapWrapper}>
          <MapView
            style={styles.map}
            initialRegion={
              coords ? { ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 } : INITIAL_REGION
            }
            region={coords ? { ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 } : undefined}
            onPress={handleMapPress}
          >
            {coords && <Marker coordinate={coords} title="Local do atendimento" />}
          </MapView>
        </View>
        {coords && (
          <Text style={styles.hint}>
            Lat: {coords.latitude.toFixed(5)}, Lng: {coords.longitude.toFixed(5)}
          </Text>
        )}

        <Button
          title="Solicitar agendamento"
          onPress={handleSave}
          loading={saving}
          disabled={vehicles.length === 0}
          style={styles.spaced}
        />
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.md, flexGrow: 1 },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  label: { ...typography.label, color: colors.text, marginTop: spacing.sm, marginBottom: spacing.xs },
  dateField: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  dateText: { ...typography.body, color: colors.text },
  datePlaceholder: { ...typography.body, color: colors.textMuted },
  textarea: { height: 80, textAlignVertical: 'top' },
  spaced: { marginTop: spacing.sm },
  hint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  mapWrapper: {
    height: 220,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  map: { flex: 1 },
  notice: {
    backgroundColor: `${colors.warning}22`,
    borderRadius: 8,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  noticeText: { ...typography.caption, color: colors.warning },
});
