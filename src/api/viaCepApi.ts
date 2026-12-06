import { getJson, ApiError } from './httpClient';

/**
 * Integração com ViaCEP (RT5): autopreenchimento de endereço no cadastro (RF1).
 */

interface ViaCepResponse {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

export interface Address {
  cep: string;
  street: string;
  district: string;
  city: string;
  state: string;
}

export async function fetchAddressByCep(cep: string): Promise<Address> {
  const digits = cep.replace(/\D/g, '');
  if (digits.length !== 8) {
    throw new ApiError('CEP deve ter 8 dígitos.');
  }
  const data = await getJson<ViaCepResponse>(`https://viacep.com.br/ws/${digits}/json/`);
  if (data.erro) {
    throw new ApiError('CEP não encontrado.');
  }
  return {
    cep: data.cep,
    street: data.logradouro,
    district: data.bairro,
    city: data.localidade,
    state: data.uf,
  };
}
