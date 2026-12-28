# Redesign do BSB Imóveis para React Native

## Como testar

Na raiz do aplicativo, execute `npm ci` e `npm run verify`. As fontes Inter são empacotadas com o aplicativo. Para clientes de desenvolvimento anteriores, reconstruir o aplicativo quando necessário para incluir os módulos nativos `expo-haptics` e `expo-glass-effect`. Para Android, use JDK 17, valide com `npm run java:check` e execute `npm run android`. No macOS com Xcode configurado, execute `npm run ios`. Siga as orientações de ambiente e mapas do README.

## Comportamento esperado

| Destino | Verificação |
| --- | --- |
| Buscar e Mapa | Alternar diretamente pela barra, conferir a busca por texto, seleção e estado dos filtros. |
| Anunciar e Entrar/Painel | Como visitante, tocar em Anunciar, cancelar o login e testar Entrar. Após autenticar, conferir a troca para Painel, o retorno ao cadastro e os atalhos internos. |
| Explorar | Alterne entre compra, aluguel e temporada. Pesquise, aplique filtros, abra o mapa e retorne à lista. Recuse a localização e confira a alternativa manual. |
| Imóvel | Confira galeria com e sem imagens, tela cheia, anúncio longo, comparação, despesas, imóveis semelhantes quando disponíveis, compartilhamento e contato com o teclado aberto. |
| Favoritos | Entre a partir de uma tela pública e confirme o destino de retorno. Teste incluir e remover favoritos, salvar e substituir uma busca e abrir um alerta de preço. Troque de conta e confira o isolamento. |
| Meus anúncios | Crie um rascunho, retome a edição, revise fotos e dados, confira limites e teste filtros de situação. Verifique mensagens por imóvel, leitura e desempenho. |
| Conta | Confira perfil, segurança, ajuda, resposta tátil, créditos e planos. Em ambiente de teste valide Pix, o retorno do portal de cartão e a atualização da assinatura. |

A barra flutuante segue a ordem **Explorar, Buscar, Anunciar, Mapa, Entrar/Painel**. Anunciar é a ação central, redonda, que abre o cadastro de imóvel e solicita autenticação quando necessário. Entrar abre a autenticação e retorna ao painel; Painel abre o resumo do usuário. Favoritos, Meus anúncios e Conta continuam disponíveis por atalhos. As rotas anteriores de painel são mantidas para compatibilidade.

No iOS com suporte ao Liquid Glass, o material usa `expo-glass-effect`. Versões anteriores usam `expo-blur`. No Android 12+ o desfoque do conteúdo utiliza `BlurTargetView` nas telas comuns; no mapa e em versões sem suporte, a barra recorre à superfície translúcida. A web usa o desfoque disponível no navegador. A seleção desliza entre os destinos e a tela muda com uma transição suave. As preferências de redução de movimento e transparência são respeitadas quando disponibilizadas pelo sistema.

A escala tipográfica é compartilhada: títulos principais de 20, seções de 17, códigos de indicação de 16 e preços principais de 22 unidades lógicas. A ampliação acessível das fontes continua ativa. O azul #182741 identifica textos principais e o verde #06824A indica ações e seleção.

A última busca da sessão pode ser retomada em Explorar. A busca salva permanece no aparelho, uma por conta. Os alertas usam o cadastro por e-mail existente. O pagamento com cartão continua no portal. A preferência de vibração é do aparelho.

## Homologação nativa

Conferir em Android e iOS com fonte ampliada e telas estreitas. Validar áreas seguras, botão físico de voltar, gestos, permissões, mapa com chave da plataforma, seletor de fotos, WhatsApp e recuperação de sessão. Exportar os pacotes JavaScript com o Expo não valida instalação, assinatura de loja ou integrações externas.
