/**
 * Validações reutilizáveis (RT10). Retornam string de erro ou null (válido).
 */

export function validateRequired(value: string, field = 'Campo'): string | null {
  return value && value.trim().length > 0 ? null : `${field} é obrigatório.`;
}

export function validateEmail(value: string): string | null {
  if (!value || !value.trim()) return 'E-mail é obrigatório.';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(value.trim()) ? null : 'E-mail inválido.';
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Senha é obrigatória.';
  return value.length >= 6 ? null : 'Senha deve ter ao menos 6 caracteres.';
}

/** Placa padrão antigo (ABC1234) ou Mercosul (ABC1D23). */
export function validatePlate(value: string): string | null {
  if (!value || !value.trim()) return 'Placa é obrigatória.';
  const v = value.toUpperCase().replace(/[\s-]/g, '');
  const re = /^[A-Z]{3}[0-9][0-9A-Z][0-9]{2}$/;
  return re.test(v) ? null : 'Placa inválida (ex.: ABC1234 ou ABC1D23).';
}

export function validateYear(value: string | number): string | null {
  const year = Number(value);
  const current = new Date().getFullYear();
  if (!year || Number.isNaN(year)) return 'Ano inválido.';
  if (year < 1900 || year > current + 1) {
    return `Ano deve estar entre 1900 e ${current + 1}.`;
  }
  return null;
}

export function validateCep(value: string): string | null {
  if (!value || !value.trim()) return null; // CEP é opcional
  const digits = value.replace(/\D/g, '');
  return digits.length === 8 ? null : 'CEP deve ter 8 dígitos.';
}

export function validatePositiveNumber(value: string | number, field = 'Valor'): string | null {
  const n = Number(value);
  if (Number.isNaN(n)) return `${field} inválido.`;
  return n > 0 ? null : `${field} deve ser maior que zero.`;
}

/** Agrega erros de um objeto de validações; retorna o primeiro erro encontrado. */
export function firstError(errors: Array<string | null>): string | null {
  return errors.find((e) => e !== null) ?? null;
}
