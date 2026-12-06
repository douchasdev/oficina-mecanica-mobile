import * as Haptics from 'expo-haptics';

/**
 * Feedback tátil (visibilidade do estado do sistema — heurística 1 de Nielsen).
 * Falhas são ignoradas (dispositivos sem motor háptico / web).
 */

export function tapLight() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function notifySuccess() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function notifyError() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}
