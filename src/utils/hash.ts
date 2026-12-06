import * as Crypto from 'expo-crypto';

/**
 * Hash de senha com SHA-256 (expo-crypto). Evita armazenar senha em texto puro.
 * Nota acadêmica: SHA-256 puro não é ideal p/ produção (falta salt/KDF), mas
 * atende ao escopo do trabalho de não persistir a senha em claro.
 */
export async function hashPassword(password: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, password);
}
