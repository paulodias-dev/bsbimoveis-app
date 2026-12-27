export function documentText(html: string) {
  const entities: Record<string, string> = {
    nbsp: ' ',
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    ndash: '–',
    mdash: '—',
    aacute: 'á',
    agrave: 'à',
    atilde: 'ã',
    acirc: 'â',
    eacute: 'é',
    ecirc: 'ê',
    iacute: 'í',
    oacute: 'ó',
    otilde: 'õ',
    ocirc: 'ô',
    uacute: 'ú',
    ccedil: 'ç',
    ordm: 'º',
    ordf: 'ª',
  };
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<li\b[^>]*>/gi, '\n• ')
    .replace(/<\/(?:p|div|h[1-6]|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (raw, key: string) => {
      if (key.startsWith('#')) {
        const n = Number(key.slice(1).replace(/^x/i, '0x'));
        return Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : raw;
      }
      const value = entities[key.toLowerCase()];
      if (typeof value !== 'string') return raw;
      return value ? (key[0] === key[0]?.toUpperCase() ? value.toUpperCase() : value) : raw;
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
export function acceptedVersion(current?: number, accepted?: number) {
  return !!current && Number.isSafeInteger(current) && current > 0 && accepted === current;
}
export function deletionPayload(reason: string, password: string) {
  if (!password || !reason.trim() || reason.trim().length > 1000)
    throw new Error('Informe sua senha atual e o motivo da solicitação.');
  return { reason: reason.trim(), current_password: password };
}
