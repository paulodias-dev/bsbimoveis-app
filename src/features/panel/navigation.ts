export function panelRouteTitle(pathname: string): string {
  if (pathname.endsWith('/destaque')) return 'Destaque do imóvel';
  if (pathname.includes('/imoveis/novo')) return 'Cadastrar imóvel';
  if (pathname.includes('/imoveis/') && pathname.includes('/editar')) return 'Editar imóvel';
  if (pathname === '/painel/imoveis') return 'Meus imóveis';
  if (pathname.startsWith('/painel/desempenho')) return 'Desempenho';
  if (pathname.startsWith('/painel/favoritos')) return 'Favoritos';
  if (pathname.startsWith('/painel/assinatura')) return 'Assinatura';
  if (pathname.startsWith('/painel/indique-ganhe')) return 'Indique e ganhe';
  if (pathname.startsWith('/painel/mensagens')) return 'Mensagens';
  if (pathname.startsWith('/painel/perfil')) return 'Meu perfil';
  if (pathname.startsWith('/painel/seguranca')) return 'Segurança';
  return 'Visão geral';
}
