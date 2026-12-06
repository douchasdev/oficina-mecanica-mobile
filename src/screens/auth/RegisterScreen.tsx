import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { useAuth } from '../../contexts/AuthContext';
import { fetchAddressByCep } from '../../api/viaCepApi';
import { formatCep } from '../../utils/format';
import {
  validateEmail,
  validatePassword,
  validateRequired,
  validateCep,
  firstError,
} from '../../utils/validation';
import { colors, spacing, typography } from '../../theme';
import type { AuthStackParamList } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [cep, setCep] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  // RT5: busca endereço no ViaCEP ao completar o CEP.
  async function handleCepBlur() {
    const cepError = validateCep(cep);
    if (cepError || cep.replace(/\D/g, '').length !== 8) return;
    setCepLoading(true);
    try {
      const addr = await fetchAddressByCep(cep);
      setAddress(`${addr.street}, ${addr.district} - ${addr.city}/${addr.state}`);
    } catch (err) {
      Alert.alert('CEP', (err as Error).message);
    } finally {
      setCepLoading(false);
    }
  }

  async function handleRegister() {
    const validation = firstError([
      validateRequired(name, 'Nome'),
      validateEmail(email),
      validatePassword(password),
      validateCep(cep),
    ]);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signUp({
        name,
        email,
        password,
        role: 'cliente',
        phone: phone || null,
        cep: cep || null,
        address: address || null,
      });
    } catch (err) {
      Alert.alert('Erro ao cadastrar', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Criar conta</Text>
          <Text style={styles.subtitle}>Cadastro de cliente</Text>

          <Input label="Nome completo" value={name} onChangeText={setName} placeholder="Seu nome" />
          <Input
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="voce@email.com"
          />
          <Input
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="mínimo 6 caracteres"
          />
          <Input
            label="Telefone (opcional)"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="(00) 00000-0000"
          />
          <Input
            label={cepLoading ? 'CEP (buscando...)' : 'CEP (opcional)'}
            value={cep}
            onChangeText={(t) => setCep(formatCep(t))}
            onBlur={handleCepBlur}
            keyboardType="number-pad"
            placeholder="00000-000"
          />
          <Input
            label="Endereço"
            value={address}
            onChangeText={setAddress}
            placeholder="Preenchido pelo CEP ou manual"
            error={error}
          />

          <Button title="Cadastrar" onPress={handleRegister} loading={loading} />
          <Button
            title="Já tenho conta"
            variant="ghost"
            onPress={() => navigation.goBack()}
            style={styles.spaced}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: spacing.lg, flexGrow: 1 },
  title: { ...typography.h1, color: colors.primary },
  subtitle: { ...typography.body, color: colors.textMuted, marginBottom: spacing.lg },
  spaced: { marginTop: spacing.sm },
});
