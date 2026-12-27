# Wizard mobile de imóveis

Este incremento implementa o fluxo nativo de cadastro e edição em cinco etapas:

1. dados, finalidade, preço, categoria e características;
2. endereço, consulta de CEP, geocodificação e pino arrastável;
3. comodidades;
4. fotos, limite do plano, capa, exclusão e reordenação;
5. revisão e solicitação de publicação.

## Endpoints preservados

- `POST /properties`
- `PATCH /properties/{id}`
- `POST /properties/{id}/photos`
- `DELETE /properties/{id}/photos/{photoId}`
- `PATCH /properties/{id}/photos/order`
- `POST /properties/{id}/request-publication`
- `POST /geocoding/nominatim`
- `GET /property-categories`
- `GET /amenities`

## Carteira e retomada

A carteira percorre as páginas de GET /me/properties e distingue um anúncio aprovado oculto de um anúncio pausado pela moderação. Ocultar ou exibir envia somente is_published. Excluir usa DELETE /properties/{id} após confirmação. Alterar dados de um aprovado pode retirá-lo da vitrine para análise.

Cada etapa salva os dados no Laravel. O AsyncStorage guarda por conta somente o identificador do último rascunho e a etapa confirmada. O app ignora a antiga chave global sem proprietário. Os anúncios já salvos continuam acessíveis em Meus imóveis. Ao retomar, GET /me/properties/{id} fornece os dados atuais. A edição exige que o proprietário corresponda à sessão. A abertura de um anúncio não envia alterações.

## Homologação

Execute npm run test:portfolio, npm run test:discovery e npm run typecheck. Para Android, use o JDK 17 e confirme com npm run java:check.

- Com duas contas no mesmo aparelho, salve um rascunho com a primeira e confira que a segunda não pode retomá-lo. Teste também um link com ID de outro proprietário.
- Confira busca e contagens com mais de 15 anúncios. Oculte e reexiba um aprovado. Confira se a edição de dados avisa sobre revisão e se a recusa mostra o motivo.
- Salve endereço com complemento, valide CEP e pino e reabra a edição. A posição inicial do mapa não é enviada como coordenada selecionada.
- Teste recorte individual antes do envio, câmera, lote de até dez fotos por vez sujeito ao plano, troca de capa, ordenação, cancelamento e remoção.
- Confira a publicação sem foto, sem áreas, com assinatura indisponível e com plano válido. O Laravel decide a disponibilidade de vagas e o estado final.
