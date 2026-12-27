export interface Lead {
  id: number;
  name: string;
  phone: string;
  message: string;
  created_at: string;
  read_at: string | null;
  property?: { id: number; title: string; city: string; state: string } | null;
}
export function phoneBR(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const local = /^55\d{10,11}$/.test(digits) ? digits.slice(2) : digits;
  return /^[1-9]\d{9,10}$/.test(local) ? local : '';
}
export function whatsapp(url?: string | null) {
  if (!url) return null;
  const match = /^https:\/\/wa\.me\/(\d+)(\?text=[^#\s]*)?$/.exec(url);
  const phone = match && phoneBR(match[1] ?? '');
  return phone ? 'https://wa.me/55' + phone + (match?.[2] ?? '') : null;
}
export function leadPayload(name: string, phone: string, message: string) {
  const local = phoneBR(phone);
  if (name.trim().length < 2 || !local || message.trim().length < 10)
    throw new Error('Informe nome, telefone com DDD e mensagem com pelo menos 10 caracteres.');
  return { name: name.trim(), phone: local, message: message.trim() };
}
export function alertPayload(name: string, email: string, consent: boolean) {
  if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !consent)
    throw new Error('Confira o nome, o e-mail e a autorização para receber alertas.');
  return {
    name: name.trim(),
    email: email.trim(),
    notification_channel: 'email',
    consent: true,
  };
}
export function readPayload(ids: number[]) {
  const valid = [...new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0))];
  if (!valid.length) throw new Error('Selecione pelo menos uma mensagem.');
  return { ids: valid };
}
export function filterLeads(rows: Lead[], query: string, unread: boolean) {
  const term = query.trim().toLocaleLowerCase('pt-BR');
  return rows.filter(
    (l) =>
      (!unread || !l.read_at) &&
      [l.name, l.phone, l.message, l.property?.title, l.property?.id]
        .join(' ')
        .toLocaleLowerCase('pt-BR')
        .includes(term),
  );
}
export function normalizeCoupon(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
export function money(value: number | string) {
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
export const statusLabels: Record<string, string> = {
  pending: 'Aguardando pagamento',
  approved: 'Aprovado',
  refunded: 'Estornado',
  rejected: 'Recusado',
  cancelled: 'Cancelado',
  expired: 'Expirado',
  in_process: 'Em processamento',
  processed: 'Processado',
};
export function terminal(status: string) {
  return ['approved', 'refunded', 'rejected', 'cancelled', 'expired'].includes(status);
}
export function portalCheckout(base: string, plan: number) {
  const url = new URL(base);
  if (url.protocol !== 'https:' || !Number.isSafeInteger(plan) || plan < 1)
    throw new Error('Checkout indisponível.');
  return url.origin + '/painel/assinatura?plan=' + plan;
}
export function ticket(url: string | null) {
  if (!url) return null;
  try {
    const { protocol, hostname, username, password } = new URL(url);
    return protocol === 'https:' &&
      !username &&
      !password &&
      /(^|\.)mercadopago\.com(\.br)?$/.test(hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}
export function searchKey(owner: number) {
  return 'bsb:search:v1:' + owner;
}
export function newIds(current: number[], seen: number[]) {
  return [...new Set(current)].filter((id) => !seen.includes(id));
}

export function validateOrder(
  data: { id: number; property_id?: number },
  id: number,
  property?: number,
) {
  if (data.id !== id || (property !== undefined && data.property_id !== property))
    throw new Error('O pedido retornado não corresponde à seleção.');
}
export function pendingOrder(rows: { order_id: number | null; status: string }[]) {
  return rows.find((r) => r.order_id && !terminal(r.status))?.order_id ?? null;
}
export function retryKey(keys: Map<string, string>, intent: string, generate: () => string) {
  const key = keys.get(intent) ?? generate();
  keys.set(intent, key);
  return key;
}
