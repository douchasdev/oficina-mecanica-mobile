/**
 * Tokens de movimento (padrão "product": motion comunica estado, não decora).
 * Durações curtas (150–300ms), ease-out, sem bounce. Respeita "reduzir movimento"
 * do SO automaticamente (Reanimated usa ReduceMotion.System por padrão).
 */

export const motion = {
  duration: {
    feedback: 120, // press, toggle
    base: 220, // transições de estado/entrada
    slow: 320, // layout/modal
  },
  /** Atraso por item em listas (stagger). Cap de itens animados para não arrastar. */
  stagger: 45,
  staggerMaxItems: 8,
} as const;

/** Atraso de entrada escalonado, limitado para listas longas. */
export function staggerDelay(index: number): number {
  const capped = Math.min(index, motion.staggerMaxItems);
  return capped * motion.stagger;
}
