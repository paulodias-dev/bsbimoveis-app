export type BrDocumentType = 'CPF' | 'CNPJ';

export function digitsOnly(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

export function formatCpf(value: string | null | undefined): string {
  const digits = digitsOnly(value).slice(0, 11);
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
}

export function formatCnpj(value: string | null | undefined): string {
  const digits = digitsOnly(value).slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3/$4')
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})(\d)/, '$1.$2.$3/$4-$5');
}

export function formatBrDocument(
  value: string | null | undefined,
  type: BrDocumentType,
): string {
  return type === 'CPF' ? formatCpf(value) : formatCnpj(value);
}

export function brDocumentMaxLength(type: BrDocumentType): number {
  return type === 'CPF' ? 14 : 18;
}

export function isValidCpf(value: string | null | undefined): boolean {
  const cpf = digitsOnly(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digits = cpf.split('').map(Number);
  let sum = 0;
  for (let index = 0, weight = 10; index < 9; index += 1, weight -= 1) {
    sum += digits[index]! * weight;
  }
  const firstCheck = (sum % 11 < 2 ? 0 : 11 - (sum % 11));
  if (digits[9]! !== firstCheck) return false;

  sum = 0;
  for (let index = 0, weight = 11; index < 10; index += 1, weight -= 1) {
    sum += digits[index]! * weight;
  }
  const secondCheck = (sum % 11 < 2 ? 0 : 11 - (sum % 11));
  return digits[10]! === secondCheck;
}

export function isValidCnpj(value: string | null | undefined): boolean {
  const cnpj = digitsOnly(value);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;

  const digits = cnpj.split('').map(Number);
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;

  for (let index = 0; index < 12; index += 1) sum += digits[index]! * weights1[index]!;
  const firstCheck = (sum % 11 < 2 ? 0 : 11 - (sum % 11));
  if (digits[12]! !== firstCheck) return false;

  sum = 0;
  for (let index = 0; index < 13; index += 1) sum += digits[index]! * weights2[index]!;
  const secondCheck = (sum % 11 < 2 ? 0 : 11 - (sum % 11));
  return digits[13]! === secondCheck;
}

export function isValidBrDocument(value: string | null | undefined, type: BrDocumentType) {
  return type === 'CPF' ? isValidCpf(value) : isValidCnpj(value);
}
