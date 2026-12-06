import { getJson } from './httpClient';

/**
 * Integração com a API FIPE (RT5): marcas, modelos e anos de veículos.
 * Usada no cadastro de veículo (RF2) para popular selects.
 * Docs: https://deividfortuna.github.io/fipe/
 */

const BASE = 'https://parallelum.com.br/fipe/api/v1/carros';

export interface FipeBrand {
  codigo: string;
  nome: string;
}

export interface FipeModel {
  codigo: number;
  nome: string;
}

interface FipeModelsResponse {
  modelos: FipeModel[];
}

export interface FipeYear {
  codigo: string;
  nome: string;
}

export function fetchBrands(): Promise<FipeBrand[]> {
  return getJson<FipeBrand[]>(`${BASE}/marcas`);
}

export function fetchModels(brandCode: string): Promise<FipeModel[]> {
  return getJson<FipeModelsResponse>(`${BASE}/marcas/${brandCode}/modelos`).then(
    (r) => r.modelos
  );
}

export function fetchYears(brandCode: string, modelCode: number): Promise<FipeYear[]> {
  return getJson<FipeYear[]>(`${BASE}/marcas/${brandCode}/modelos/${modelCode}/anos`);
}
