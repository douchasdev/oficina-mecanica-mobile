import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Persistência simples chave-valor (RT6).
 * Guarda a sessão (id do usuário logado) para manter login entre aberturas do app.
 */

const SESSION_KEY = '@oficina:session_user_id';

export async function saveSession(userId: number): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, String(userId));
}

export async function loadSession(): Promise<number | null> {
  const value = await AsyncStorage.getItem(SESSION_KEY);
  if (!value) return null;
  const id = Number(value);
  return Number.isNaN(id) ? null : id;
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}
