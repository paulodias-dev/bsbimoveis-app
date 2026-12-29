# Macroentrega 04 — Validação e distribuição

## O que muda para o usuário

- Na aba Conta, o usuário pode repetir a validação de uma sessão salva após perder a conexão. O app mantém o painel protegido até a validação. A saída limpa a sessão local mesmo quando a revogação remota falha.
- Cadastro e Conta abrem os Termos de Uso de `GET /legal-documents/terms-of-use`. O cadastro envia a versão aceita. A mudança de versão invalida a seleção anterior. O texto é exibido sem executar HTML. O campo opcional de indicação aceita também o parâmetro `referral_code` na rota de cadastro.
- Em Painel → Segurança, a solicitação de exclusão exige motivo, senha atual e confirmação separada. `POST /profile/deactivate` registra o pedido para análise e devolve protocolo e prazo. A API exige senha também para contas criadas pelo Google. Quando necessário, use a recuperação de senha antes do pedido.
- O detalhe do imóvel adapta a galeria à largura disponível e carrega as fotos em uma janela virtualizada. Toque em uma foto para ampliar. No navegador e em builds Android sem chave de mapa, a alternativa é a lista filtrada.
- Os ícones e a abertura do app usam o símbolo de `public/favicon.svg` do portal bsb-nacional.

## Configuração

Use Node 22.15+ ou 24 e instale as dependências com `npm ci`. Consulte `.env.example`. As variáveis EXPO_PUBLIC estão acessíveis ao aplicativo. Mantenha credenciais privadas de assinatura e de pagamento fora delas.

| Configuração | Verificação |
|---|---|
| EXPO_PUBLIC_API_BASE_URL, EXPO_PUBLIC_FRONTEND_URL | URLs HTTPS do mesmo ambiente. A URL da API inclui /api. |
| EXPO_PUBLIC_PRIVACY_URL | Endereço HTTPS da política publicada pela BSB Imóveis. Conferir o conteúdo no aparelho. |
| EXPO_PUBLIC_ACCOUNT_DELETION_URL | Endereço HTTPS da página pública de solicitação de exclusão de conta. Conferir o formulário em navegador anônimo. |
| EXPO_PUBLIC_EAS_PROJECT_ID | UUID do projeto Expo vinculado a bsbimoveis-app. |
| EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY | Restringir ao pacote br.com.bsbimoveis.app e à assinatura de cada distribuição. No iOS o mapa usa o provedor padrão. |
| EXPO_PUBLIC_GOOGLE_AUTH_MODE=native | Client ID web e, no iOS, client ID iOS e esquema invertido correspondente. Configurar o cliente Android para as assinaturas de teste e da loja. |
| EXPO_PUBLIC_GOOGLE_AUTH_MODE=authsession | Client ID da plataforma e retorno OAuth cadastrado. |
| EXPO_PUBLIC_GOOGLE_AUTH_MODE=disabled | Entrada por e-mail sem botão Google. |

## Testes locais

1. Execute `npm run verify` para o TypeScript e as suítes de descoberta, carteira, comércio, conta, distribuição e cliente HTTP. Os testes HTTP usam um servidor de loopback temporário.
2. Execute `npx expo export --platform all`. O resultado contém pacotes JavaScript e recursos.
3. Com as variáveis disponíveis no processo, rode `npm run release:check`. Para verificar só uma plataforma, use `npm run release:check -- android` ou `npm run release:check -- ios`. Com Node 22.15+, `node --env-file=.env scripts/release.cjs` lê um arquivo local. A verificação examina a configuração e os ícones, sem autenticar nos serviços. O perfil production executa as mesmas validações durante a avaliação do app.config.ts.
4. Para Android local use JDK 17, SDK Android e `npm run java:check`. Para iOS local use macOS com Xcode. O prebuild gera projetos nativos e deve ser executado em uma cópia limpa.

## Homologação pendente em aparelhos

| Cenário | Resultado esperado |
|---|---|
| Entrar, reiniciar offline e reconectar | Área pública disponível e recuperação pela aba Conta. Sem acesso privado antes da validação. |
| Expirar token com consultas simultâneas e trocar de usuário | Uma renovação compartilhada. Dados, mensagens e pagamentos da primeira conta não aparecem na segunda. |
| Cadastro, termos e indicação | Aceite da versão atual, indicação vinculada e mensagens de validação legíveis. |
| Google, localização e câmera | Retorno ao app, cancelamento e permissões negadas tratados em ambos os sistemas. |
| Imóveis e favoritos | Verificar filtros, galeria pequena e grande, fotos indisponíveis, mapa, comparação, publicação e moderação. |
| Pagamentos | Seguir o roteiro da Macroentrega 03 com contas de teste e Mercado Pago sandbox. Conferir retorno do navegador e atualização do plano. |
| Exclusão | Usar conta de teste, validar cancelamento, senha incorreta e protocolo após confirmação. Conferir pedido no administrativo. |
| Acessibilidade | Testar teclado, fontes grandes, leitor de tela e áreas seguras nos aparelhos. |

## Distribuição

O perfil preview é interno e gera APK no Android. O perfil production usa versões remotas com incremento automático, AAB para Android e build iOS para aparelho. Validar o vínculo EAS, a assinatura, o identificador br.com.bsbimoveis.app, os textos e capturas das lojas, as declarações de dados e os fluxos de autenticação e pagamento antes da submissão. Nenhum comando de teste realiza publicação automática.
