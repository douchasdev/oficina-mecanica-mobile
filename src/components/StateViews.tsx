import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { colors, spacing, typography } from '../theme';

/** Estados padronizados de lista/tela (RT10): loading, empty, error. */

export function LoadingView({ message = 'Carregando...' }: { message?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.muted}>{message}</Text>
    </View>
  );
}

export function EmptyView({ message, icon = 'file-tray-outline' }: { message: string; icon?: IconName }) {
  return (
    <View style={styles.center}>
      <Icon name={icon} size={44} color={colors.textMuted} />
      <Text style={styles.muted}>{message}</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Icon name="alert-circle-outline" size={44} color={colors.danger} />
      <Text style={styles.error}>{message}</Text>
      {onRetry && <Button title="Tentar novamente" variant="ghost" onPress={onRetry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  muted: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  error: { ...typography.body, color: colors.danger, textAlign: 'center' },
});
