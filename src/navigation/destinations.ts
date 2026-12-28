export const tabs = [
  { name: 'index', label: 'Explorar', icon: 'compass-outline', path: '/' },
  { name: 'buscar', label: 'Buscar', icon: 'search-outline', path: '/buscar' },
  { name: 'announce', label: 'Anunciar', icon: 'add', path: '/painel/imoveis/novo' },
  { name: 'ver-no-mapa', label: 'Mapa', icon: 'map-outline', path: '/ver-no-mapa' },
  {
    name: 'area-do-usuario',
    label: 'Painel',
    icon: 'person-outline',
    path: '/area-do-usuario',
  },
] as const;

export function panelLabel(authenticated: boolean) {
  return authenticated ? 'Painel' : 'Entrar';
}
export function panelDestination(authenticated: boolean) {
  return authenticated ? '/area-do-usuario' : '/entrar';
}
export function afterLogin(value: unknown) {
  if (typeof value !== 'string') return '/area-do-usuario';
  if (
    [
      '/',
      '/buscar',
      '/ver-no-mapa',
      '/favoritos',
      '/anuncios',
      '/conta',
      '/comparar',
      '/area-do-usuario',
    ].includes(value) ||
    /^\/imoveis\/[1-9]\d*$/.test(value) ||
    /^\/painel(?:\/(?:mensagens|desempenho|perfil|seguranca|assinatura|indique-ganhe|favoritos|imoveis(?:\/novo|\/[1-9]\d*\/(?:editar|destaque))?))?$/.test(
      value,
    )
  )
    return value;
  return '/area-do-usuario';
}
export function activeTab(name: string, authenticated = true) {
  return ['favoritos', 'anuncios', 'conta'].includes(name)
    ? authenticated
      ? 'area-do-usuario'
      : 'index'
    : name;
}
