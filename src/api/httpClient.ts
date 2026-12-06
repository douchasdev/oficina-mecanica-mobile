/**
 * Cliente HTTP simples com timeout e tratamento de erro (RT5, RT10).
 */

const DEFAULT_TIMEOUT = 10000;

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function getJson<T>(url: string, timeout = DEFAULT_TIMEOUT): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new ApiError(`Falha na requisição (HTTP ${response.status}).`, response.status);
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === 'AbortError') {
      throw new ApiError('Tempo de conexão esgotado. Verifique sua internet.');
    }
    throw new ApiError('Não foi possível conectar ao serviço. Tente novamente.');
  } finally {
    clearTimeout(timer);
  }
}
