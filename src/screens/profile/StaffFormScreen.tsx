import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { SelectModal } from '../../components/SelectModal';
import * as authRepository from '../../database/repositories/authRepository';
import { useToast } from '../../contexts/ToastContext';
import { notifyError } from '../../utils/haptics';
import {
  validateEmail,
  validatePassword,
  validateRequired,
  firstError,
} from '../../utils/validation';
import { colors, spacing, typography } from '../../theme';
import type { ProfileStackParamList } from '../../navigation/types';
import type { UserRole } from '../../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'StaffForm'>;

const ROLE_OPTIONS = [
  { label: 'Mecânico', value: 'mecanico' },
  { label: 'Administrador', value: 'admin' },
];

/** Admin cadastra funcionários (mecânico/admin). */
export function StaffFormScreen({ navigation }: Props) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('mecanico');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const validation = firstError([
      validateRequired(name, 'Nome'),
      validateEmail(email),
      validatePassword(password),
    ]);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await authRepository.register({ name, email, password, role });
      showToast('Funcionário cadastrado.');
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
          <Text style={styles.title}>Novo funcionário</Text>

          <Input label="Nome completo" value={name} onChangeText={setName} placeholder="Nome" />
          <Input
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="funcionario@oficina.com"
          />
          <Input
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="mínimo 6 caracteres"
          />
          <SelectModal
            label="Função"
            value={role}
            options={ROLE_OPTIONS}
            onSelect={(o) => setRole(o.value as UserRole)}
          />
          {!!error && <Text style={styles.error}>{error}</Text>}

          <Button title="Cadastrar funcionário" onPress={handleSave} loading={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.md, flexGrow: 1 },
  title: { ...typography.h2, color: colors.text, marginBottom: spacing.md },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
});
