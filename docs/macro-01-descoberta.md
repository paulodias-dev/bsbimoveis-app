# Busca e comparação de imóveis

A vitrine usa destaques públicos, categorias e anúncios recentes em consultas independentes. Escolher uma categoria inicia uma busca com a cidade e a finalidade da vitrine. Na aba Buscar, abra Filtros para refinar os resultados. Cancelar descarta o rascunho. Limpar e aplicar desfaz as restrições.

## Integração

- A lista e o mapa consultam GET /properties com view=card, page e per_page. O mapa usa 60 resultados por página e a lista usa 20. A opção por cards permite enviar todos os filtros, incluindo amenity_ids[], e obter o estado de favorito da conta.
- O mapa enquadra os primeiros resultados com coordenadas válidas. Mover o mapa altera o agrupamento local. Buscar nesta área aplica os quatro limites à lista e ao mapa. Alterar cidade, UF ou bairro libera os limites anteriores. A permissão de localização só é solicitada ao tocar em Perto de mim.
- Favoritos usam GET /me/favorites?page=N e meta.last_page. O total do painel vem de meta.total. As métricas de fotos, visualizações e disponibilidade abrangem os itens carregados. Salvar e remover usam POST e DELETE em /properties/{id}/favorite. As consultas são separadas por usuário.
- O comparador guarda até três IDs em memória. Cada coluna consulta GET /properties/{id} e permite retirar um item indisponível. O valor por m² usa a área útil e o preço da finalidade do anúncio.

## Verificação

Com Node 22.13+ ou 24, execute npm ci, npm run test:discovery, npm run typecheck e npx expo export --platform all. A exportação valida os pacotes JavaScript e os recursos. Para a homologação nativa, configure a API e as chaves descritas no README e use um build de desenvolvimento.

| Cenário manual | Resultado esperado |
| --- | --- |
| Combinar UF, cidade, categoria, finalidade, preço, área, cômodos e duas comodidades | A consulta mantém os filtros na segunda página e ao abrir o mapa. |
| Negar localização e mover o mapa | A busca manual continua disponível. A lista mostra a restrição da área e permite removê-la. |
| Tocar em um grupo de imóveis no mesmo endereço | É possível percorrer os cartões e abrir cada detalhe. |
| Salvar, remover, abrir mais de 15 favoritos e trocar de conta | Painel e aba refletem a conta atual e o total da API. |
| Comparar três anúncios de páginas distintas, tentar um quarto e remover um | O limite preserva os três anteriores até a remoção. |
| Interromper a rede e tentar novamente | A tela permite repetir a consulta e mantém as páginas anteriores quando falha o carregamento de mais resultados. |
