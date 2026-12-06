import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

/**
 * Ícone central do app (Ionicons via @expo/vector-icons).
 * Substitui emojis por ícones vetoriais consistentes, colorizáveis e acessíveis.
 */

export type IconName = keyof typeof Ionicons.glyphMap;

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 22, color = colors.text }: Props) {
  return <Ionicons name={name} size={size} color={color} />;
}
