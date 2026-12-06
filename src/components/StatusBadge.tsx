import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { statusLabel } from '../utils/format';

/** Mapeia status -> cor. */
const STATUS_COLORS: Record<string, string> = {
  solicitado: colors.info,
  confirmado: colors.info,
  em_andamento: colors.warning,
  concluido: colors.success,
  cancelado: colors.danger,
  aguardando: colors.textMuted,
  em_diagnostico: colors.info,
  aguardando_aprovacao: colors.warning,
  em_execucao: colors.warning,
  concluida: colors.success,
  entregue: colors.success,
  pendente: colors.warning,
  aprovado: colors.success,
  rejeitado: colors.danger,
};

export function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? colors.textMuted;
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22`, borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  text: { ...typography.caption, fontWeight: '700' },
});
