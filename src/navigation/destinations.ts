export const tabs = [
  { name: 'index', label: 'Explorar', icon: 'compass-outline', path: '/' },
  { name: 'favoritos', label: 'Favoritos', icon: 'heart-outline', path: '/favoritos' },
  { name: 'anuncios', label: 'Meus anúncios', icon: 'layers-outline', path: '/anuncios' },
  { name: 'conta', label: 'Conta', icon: 'person-outline', path: '/conta' },
] as const;
export function afterLogin(value: unknown) {
  if (typeof value !== 'string') return '/conta';
  if (
    ['/', '/buscar', '/ver-no-mapa', '/favoritos', '/anuncios', '/conta', '/comparar'].includes(
      value,
    ) ||
    /^\/imoveis\/[1-9]\d*$/.test(value) ||
    /^\/painel(?:\/(?:mensagens|desempenho|perfil|seguranca|assinatura|indique-ganhe|favoritos|imoveis(?:\/novo|\/[1-9]\d*\/(?:editar|destaque))?))?$/.test(
      value,
    )
  )
    return value;
  return '/conta';
}
export function activeTab(name: string) {
  return name === 'buscar' || name === 'ver-no-mapa' ? 'index' : name;
}
