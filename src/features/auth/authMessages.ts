import { getErrorMessage } from '@/utils/format';

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getGoogleAuthErrorMessage(
  error: unknown,
  fallback = 'Não foi possível entrar com Google.',
): string | null {
  const message = getErrorMessage(error, fallback);
  const normalized = normalize(message);

  if (
    normalized.includes('cancel') ||
    normalized.includes('dismiss') ||
    normalized.includes('user_cancelled')
  ) {
    return null;
  }

  if (normalized.includes('developer_error') || normalized.includes('developer error')) {
    return 'O login com Google não está disponível nesta versão do app.';
  }

  if (normalized.includes('expo go')) {
    return 'O login com Google precisa de uma versão de desenvolvimento do app.';
  }

  if (normalized.includes('token') && normalized.includes('google')) {
    return 'O Google não concluiu a autenticação. Tente novamente.';
  }

  return message;
}
