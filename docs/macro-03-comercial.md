# Macroentrega 03 — Contatos, benefícios e pagamentos

O app utiliza os contratos existentes da API Laravel. Configure EXPO_PUBLIC_API_BASE_URL e EXPO_PUBLIC_FRONTEND_URL para o mesmo ambiente. Use HTTPS para o portal. O navegador abre /painel/assinatura?plan=ID sem credenciais do app. O usuário deve entrar com a mesma conta e selecionar cartão no portal.

## Regras e limites

- O envio de contato registra nome, telefone e mensagem antes de oferecer o WhatsApp quando o anunciante tiver um número compatível. A caixa carrega as páginas da conta em lotes de 100. A leitura em lote envia os IDs filtrados. Uma lista vazia poderia marcar a caixa inteira na API e é rejeitada no app.
- O alerta de preço é por e-mail e exige autorização. A busca salva é local, uma por conta e aparelho. Início e Favoritos comparam os 20 resultados mais recentes com a última lista vista. Abrir a busca atualiza a referência. Não há entrega em segundo plano ou push.
- O PIX de plano usa os dados do formulário. O de destaque usa o cadastro do anunciante. A chave de idempotência é reutilizada nas tentativas da mesma operação enquanto a tela permanece montada. O acompanhamento consulta o pedido a cada dez segundos até o estado final ou o limite de 18 atualizações automáticas. Há consulta manual.
- O histórico de destaques permite reabrir o pedido. Arquivar remove a entrada da lista e não cancela a cobrança. O PIX de assinatura permanece em memória na tela. Se sair dela, confira a situação do plano antes de solicitar novo pagamento.
- A API decide elegibilidade, preço, aprovação e liberação de benefícios. O fechamento do navegador e a geração do PIX não ativam benefícios localmente.

## Roteiro de homologação em Android e iOS

1. Usar duas contas de teste e um anúncio publicado. Enviar contato como visitante e como cliente, conferir a mensagem no painel do anunciante e testar ligação, WhatsApp, filtro por imóvel e leitura individual e em lote. Alternar contas e conferir isolamento.
2. Recusar e aceitar o alerta de preço. Verificar entrega pelo serviço de e-mail de teste após alteração. Salvar busca com mapa, publicar outro anúncio compatível, voltar ao início, consultar novidades e remover a busca.
3. Validar cupom inválido, próprio e de terceiro. Conferir prévia, aplicação e saldo com uma conta elegível. Comparar os limites no painel e na assinatura.
4. Usar Mercado Pago em ambiente de testes. Conferir centavos, CPF/CNPJ, QR, cópia, compartilhamento e retorno do cartão pelo portal. Simular perda de rede e repetir a mesma operação. Confirmar apenas um pedido e verificar aprovação, recusa e estorno com a API.
5. Verificar bloqueio de imóvel alheio e rascunho. Consumir crédito de teste em anúncio publicado, conferir validade e histórico. Em outro anúncio testar PIX pendente, reabertura, arquivamento permitido e atualização após confirmação.

## Verificações locais

Executar `npm run typecheck`, `node --experimental-strip-types --test tests/*.mjs`, `git diff --cached --check` e `npx expo export --platform all`. A exportação gera os pacotes JavaScript e os recursos. Para o build Android, usar JDK 17 e o SDK Android.
