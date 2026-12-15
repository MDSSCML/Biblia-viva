# Coração dos temas

Sintoma: ao favoritar um versículo em temas, ele é salvo, mas o coração permanece vazio.

Reprodução: `node --test test\topics-favorites-sync.test.mjs` falhou com `♡ !== ♥`; o teste de falha de persistência passou.

## Hipóteses

1. [CONFIRMADA] O evento de clique salva o favorito, mas não atualiza o botão de tema. O diff mostra que a atualização do ícone, da classe e dos atributos foi removida.
2. [DESCARTADA] O favorito não é gravado. No teste de reprodução, o estado de favoritos contém o versículo após o clique.

## Experimentos

- O teste existente reproduziu a regressão sem rede e mostrou que o estado foi salvo antes de falhar no ícone.
- A atualização do coração e dos atributos acessíveis foi restaurada após a persistência; os dois testes de favoritos e os demais testes selecionados passaram.
- A página que permaneceu aberta ainda executava o JavaScript anterior: o contador mudava, mas o botão continuava `♡` e cinza. Após recarregar e voltar ao mesmo tema, o clique mudou o botão para `♥`, `aria-pressed=true` e cor `rgb(163, 79, 73)`; o clique seguinte restaurou o estado e removeu o favorito de teste.
