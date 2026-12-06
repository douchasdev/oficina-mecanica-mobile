import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { useAuth } from '../../contexts/AuthContext';
import { colors, spacing, typography } from '../../theme';
import type { ProfileStackParamList } from '../../navigation/types';

const ROLE_LABELS: Record<string, string> = {
  cliente: 'Cliente',
  mecanico: 'Mecânico',
  admin: 'Administrador',
};

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  if (!user) return null;

  function confirmSignOut() {
    Alert.alert('Sair', 'Deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: signOut },
    ]);
  }

  return (
    <Screen>
      <Card>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.role}>{ROLE_LABELS[user.role] ?? user.role}</Text>
        <Field label="E-mail" value={user.email} />
        {!!user.phone && <Field label="Telefone" value={user.phone} />}
        {!!user.address && <Field label="Endereço" value={user.address} />}
      </Card>

      {user.role === 'admin' && (
        <Button
          title="Cadastrar funcionário"
          icon="people-outline"
          variant="secondary"
          onPress={() => navigation.navigate('StaffForm')}
          style={styles.spaced}
        />
      )}

      <Button title="Sair" variant="danger" onPress={confirmSignOut} style={styles.spaced} />
    </Screen>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { ...typography.h2, color: colors.text },
  role: { ...typography.label, color: colors.accent, marginBottom: spacing.md },
  field: { marginTop: spacing.sm },
  label: { ...typography.caption, color: colors.textMuted },
  value: { ...typography.body, color: colors.text },
  spaced: { marginTop: spacing.sm },
});
