import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import { fetchBrands, fetchModels } from '../../api/fipeApi';
import { validatePlate, validateYear, validateRequired, firstError } from '../../utils/validation';
import { formatPlate } from '../../utils/format';
import { colors, spacing, typography } from '../../theme';
import type { VehiclesStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<VehiclesStackParamList, 'VehicleForm'>;

export function VehicleFormScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const vehicleId = route.params?.vehicleId;
  const isEdit = !!vehicleId;

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // FIPE (RT5): selects de marca e modelo. Fallback manual se a API falhar.
  const [brands, setBrands] = useState<SelectOption[]>([]);
  const [models, setModels] = useState<SelectOption[]>([]);
  const [brandCode, setBrandCode] = useState<string | null>(null);
  // SelectModal casa a opção pelo `value` (código FIPE), não pelo nome.
  const [modelCode, setModelCode] = useState<string | null>(null);
  const [fipeError, setFipeError] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);

  // Carrega dados do veículo em edição.
  useEffect(() => {
    if (!vehicleId) return;
    vehicleRepository.findById(vehicleId).then((v) => {
      if (v) {
        setBrand(v.brand);
        setModel(v.model);
        setYear(String(v.year));
        setPlate(v.plate);
        setColor(v.color ?? '');
      }
    });
  }, [vehicleId]);

  // Carrega marcas da FIPE.
  useEffect(() => {
    fetchBrands()
      .then((data) => setBrands(data.map((b) => ({ label: b.nome, value: b.codigo }))))
      .catch(() => setFipeError(true));
  }, []);

  async function handleBrandSelect(option: SelectOption) {
    setBrandCode(option.value);
    setBrand(option.label);
    setModel('');
    setModelCode(null);
    setModels([]);
    setLoadingModels(true);
    try {
      const data = await fetchModels(option.value);
      setModels(data.map((m) => ({ label: m.nome, value: String(m.codigo) })));
    } catch {
      setFipeError(true);
    } finally {
      setLoadingModels(false);
    }
  }

  async function handleSave() {
    const validation = firstError([
      validateRequired(brand, 'Marca'),
      validateRequired(model, 'Modelo'),
      validateYear(year),
      validatePlate(plate),
    ]);
    if (validation) {
      setError(validation);
      return;
    }
    if (!user) return;
    setError(null);
    setSaving(true);
    try {
      const payload = { brand, model, year: Number(year), plate, color: color || null };
      if (isEdit) {
        await vehicleRepository.update(vehicleId!, payload);
      } else {
        await vehicleRepository.create({ ...payload, user_id: user.id });
      }
      showToast(isEdit ? 'Veículo atualizado.' : 'Veículo cadastrado.');
      navigation.goBack();
    } catch (err) {
      notifyError();
      Alert.alert('Erro', (err as Error).message || 'Não foi possível salvar o veículo.');
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    if (!vehicleId) return;
    Alert.alert('Remover veículo', 'Tem certeza?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          await vehicleRepository.remove(vehicleId);
          navigation.goBack();
        },
      },
    ]);
  }

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{isEdit ? 'Editar veículo' : 'Novo veículo'}</Text>

        {fipeError || isEdit ? (
          <>
            {fipeError && (
              <View style={styles.notice}>
                <Icon name="warning-outline" size={16} color={colors.warning} />
                <Text style={styles.noticeText}>
                  Catálogo FIPE indisponível. Preencha marca e modelo manualmente.
                </Text>
              </View>
            )}
            <Input label="Marca" value={brand} onChangeText={setBrand} placeholder="Ex.: Fiat" />
            <Input label="Modelo" value={model} onChangeText={setModel} placeholder="Ex.: Uno" />
          </>
        ) : (
          <>
            <SelectModal
              label="Marca (FIPE)"
              value={brandCode}
              options={brands}
              onSelect={handleBrandSelect}
              placeholder={brands.length ? 'Selecione a marca' : 'Carregando marcas...'}
            />
            <SelectModal
              label={loadingModels ? 'Modelo (carregando...)' : 'Modelo (FIPE)'}
              value={modelCode}
              options={models}
              onSelect={(o) => {
                setModelCode(o.value);
                setModel(o.label);
              }}
              disabled={!brandCode || loadingModels}
              placeholder="Selecione o modelo"
            />
          </>
        )}

        <Input
          label="Ano de fabricação"
          value={year}
          onChangeText={setYear}
          keyboardType="number-pad"
          placeholder="Ex.: 2020"
        />
        <Input
          label="Placa"
          value={plate}
          onChangeText={(t) => setPlate(formatPlate(t))}
          autoCapitalize="characters"
          placeholder="ABC1D23"
        />
        <Input
          label="Cor (opcional)"
          value={color}
          onChangeText={setColor}
          placeholder="Ex.: Prata"
          error={error}
        />

        <Button title={isEdit ? 'Salvar alterações' : 'Cadastrar'} onPress={handleSave} loading={saving} />
        {isEdit && (
          <Button title="Remover veículo" variant="danger" onPress={handleDelete} style={styles.spaced} />
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.md, flexGrow: 1 },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  spaced: { marginTop: spacing.sm },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: `${colors.warning}22`,
    borderRadius: 8,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  noticeText: { ...typography.caption, color: colors.warning, flex: 1 },
});
