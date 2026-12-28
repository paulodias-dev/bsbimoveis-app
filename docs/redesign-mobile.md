# Redesign do BSB Imóveis para React Native

## Como testar

Na raiz do aplicativo, execute `npm ci` e `npm run verify`. As fontes Inter são empacotadas com o aplicativo. A inclusão do módulo nativo `expo-haptics` requer reconstruir o cliente de desenvolvimento anterior. Para Android, use JDK 17, valide com `npm run java:check` e execute `npm run android`. No macOS com Xcode configurado, execute `npm run ios`. Siga as orientações de ambiente e mapas do README.

## Comportamento esperado

| Destino | Verificação |
| --- | --- |
| Explorar | Alterne entre compra, aluguel e temporada. Pesquise, aplique filtros, abra o mapa e retorne à lista. Recuse a localização e confira a alternativa manual. |
| Imóvel | Confira galeria com e sem imagens, tela cheia, anúncio longo, comparação, despesas, imóveis semelhantes quando disponíveis, compartilhamento e contato com o teclado aberto. |
| Favoritos | Entre a partir de uma tela pública e confirme o destino de retorno. Teste incluir e remover favoritos, salvar e substituir uma busca e abrir um alerta de preço. Troque de conta e confira o isolamento. |
| Meus anúncios | Crie um rascunho, retome a edição, revise fotos e dados, confira limites e teste filtros de situação. Verifique mensagens por imóvel, leitura e desempenho. |
| Conta | Confira perfil, segurança, ajuda, resposta tátil, créditos e planos. Em ambiente de teste valide Pix, o retorno do portal de cartão e a atualização da assinatura. |

A barra tem quatro destinos para visitantes e usuários autenticados. Busca e mapa pertencem a Explorar. A área interna mantém rotas de compatibilidade para links antigos. O azul #182741 identifica textos principais e o verde #06824A indica ações e seleção.

A última busca da sessão pode ser retomada em Explorar. A busca salva permanece no aparelho, uma por conta. Os alertas usam o cadastro por e-mail existente. O pagamento com cartão continua no portal. A preferência de vibração é do aparelho.

## Homologação nativa

Conferir em Android e iOS com fonte ampliada e telas estreitas. Validar áreas seguras, botão físico de voltar, gestos, permissões, mapa com chave da plataforma, seletor de fotos, WhatsApp e recuperação de sessão. Exportar os pacotes JavaScript com o Expo não valida instalação, assinatura de loja ou integrações externas.
