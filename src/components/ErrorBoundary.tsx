import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { Icon } from './Icon';
import { colors, spacing, typography } from '../theme';

interface State {
  hasError: boolean;
  message?: string;
}

/**
 * Captura erros de render em toda a árvore (RT10) e evita que o app feche.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    // Ponto para log/telemetria futura.
    console.error('ErrorBoundary capturou:', error);
  }

  reset = () => this.setState({ hasError: false, message: undefined });

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Icon name="construct-outline" size={48} color={colors.primary} />
          <Text style={styles.title}>Algo deu errado</Text>
          <Text style={styles.message}>{this.state.message ?? 'Erro inesperado.'}</Text>
          <Button title="Tentar novamente" onPress={this.reset} />
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  title: { ...typography.h2, color: colors.text },
  message: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
});
