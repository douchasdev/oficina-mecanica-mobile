import React, { useState } from 'react';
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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import * as budgetRepository from '../../database/repositories/budgetRepository';
import type { NewBudgetItem } from '../../database/repositories/budgetRepository';
import { Icon } from '../../components/Icon';
import { useToast } from '../../contexts/ToastContext';
import { notifyError } from '../../utils/haptics';
import { validatePositiveNumber, validateRequired, firstError } from '../../utils/validation';
import { formatCurrency } from '../../utils/format';
import { colors, radius, spacing, typography } from '../../theme';
import type { BudgetItemType } from '../../types';
import type { ServiceOrdersStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<ServiceOrdersStackParamList, 'BudgetForm'>;

export function BudgetFormScreen({ route, navigation }: Props) {
  const { serviceOrderId } = route.params;
  const { showToast } = useToast();
  const [items, setItems] = useState<NewBudgetItem[]>([]);
  const [saving, setSaving] = useState(false);

  // Campos do item em edição.
  const [type, setType] = useState<BudgetItemType>('peca');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [error, setError] = useState<string | null>(null);

  const total = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  function addItem() {
    const validation = firstError([
      validateRequired(description, 'Descrição'),
      validatePositiveNumber(quantity, 'Quantidade'),
      validatePositiveNumber(unitPrice, 'Valor unitário'),
    ]);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    setItems((prev) => [
      ...prev,
      { type, description, quantity: Number(quantity), unit_price: Number(unitPrice) },
    ]);
    setDescription('');
    setQuantity('1');
    setUnitPrice('');
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  // Troca o tipo e limpa os campos para que Peça e Serviço não compartilhem conteúdo.
  function selectType(next: BudgetItemType) {
    if (next === type) return;
    setType(next);
    setDescription('');
    setQuantity('1');
    setUnitPrice('');
    setError(null);
  }

  async function save() {
    if (items.length === 0) {
      Alert.alert('Validação', 'Inclua ao menos um item no orçamento.');
      return;
    }
    setSaving(true);
    try {
      await budgetRepository.createWithItems(serviceOrderId, items);
      showToast('Orçamento enviado ao cliente.');
      navigation.goBack();
    } catch (err) {
      notifyError();
      Alert.alert('Erro', (err as Error).message);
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
        <Text style={styles.title}>Elaborar orçamento</Text>

        <Card>
          <Text style={styles.formTitle}>Adicionar item</Text>
          <Text style={styles.label}>Tipo do item</Text>
          <View style={styles.typeRow}>
            <TypeChip label="Peça" active={type === 'peca'} onPress={() => selectType('peca')} />
            <TypeChip label="Serviço" active={type === 'servico'} onPress={() => selectType('servico')} />
          </View>
          <Input
            label="Descrição"
            value={description}
            onChangeText={setDescription}
            placeholder={type === 'peca' ? 'Ex.: Pastilha de freio' : 'Ex.: Mão de obra troca de óleo'}
          />
          <View style={styles.inline}>
            <View style={styles.flex1}>
              <Input label="Qtd." value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
            </View>
            <View style={styles.flex2}>
              <Input
                label="Valor unitário (R$)"
                value={unitPrice}
                onChangeText={setUnitPrice}
                keyboardType="numeric"
                placeholder="0,00"
                error={error}
              />
            </View>
          </View>
          <Button title="+ Adicionar item" variant="ghost" onPress={addItem} />
        </Card>

        {items.map((it, idx) => (
          <Card key={idx}>
            <View style={styles.itemRow}>
              <View style={styles.flex1}>
                <Text style={styles.itemName}>
                  {it.quantity}x {it.description}
                </Text>
                <Text style={styles.muted}>{it.type === 'peca' ? 'Peça' : 'Serviço'}</Text>
              </View>
              <Text style={styles.itemPrice}>{formatCurrency(it.quantity * it.unit_price)}</Text>
              <TouchableOpacity
                onPress={() => removeItem(idx)}
                accessibilityLabel={`Remover ${it.description}`}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Icon name="trash-outline" size={20} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </Card>
        ))}

        <View style={styles.totalRow}>
          <Text style={styles.total}>Total</Text>
          <Text style={styles.total}>{formatCurrency(total)}</Text>
        </View>

        <Button title="Enviar orçamento" onPress={save} loading={saving} style={styles.spaced} />
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function TypeChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
      activeOpacity={0.8}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.md },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  formTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  label: { ...typography.label, color: colors.textMuted, marginBottom: spacing.xs },
  typeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.label, color: colors.text },
  chipTextActive: { color: '#fff' },
  inline: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemName: { ...typography.body, color: colors.text, fontWeight: '600' },
  itemPrice: { ...typography.body, color: colors.text },
  muted: { ...typography.caption, color: colors.textMuted },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  total: { ...typography.h2, color: colors.primary },
  spaced: { marginTop: spacing.sm },
});
