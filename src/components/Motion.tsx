import React from 'react';
import type { ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { motion, staggerDelay } from '../theme/motion';

/**
 * Wrappers de entrada reutilizáveis (Reanimated). Respeitam "reduzir movimento"
 * do sistema automaticamente. Use em itens de lista e conteúdo de telas.
 */

interface EnterProps {
  children: React.ReactNode;
  /** Índice do item na lista — gera o atraso escalonado (stagger). */
  index?: number;
  style?: ViewStyle;
}

/** Entrada deslizando de baixo + fade. Ideal para itens de lista e cards. */
export function FadeInItem({ children, index = 0, style }: EnterProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(staggerDelay(index)).duration(motion.duration.base)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Fade simples para conteúdo de tela (detalhes/formulários). */
export function FadeInContent({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <Animated.View entering={FadeIn.duration(motion.duration.base)} style={style}>
      {children}
    </Animated.View>
  );
}
