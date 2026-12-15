# Navegação inferior

Sintoma: as setas inferiores não mudam o capítulo e o botão de subir não responde. Elas devem navegar e rolar para o seletor de livro somente após sucesso; o botão de subir deve ir ao topo.

Reprodução: `node --test test\navegacao-final.test.mjs` apresentou cinco falhas antes da correção; a navegação superior passou.

## Hipóteses

1. [CONFIRMADA] As referências aos botões e seus eventos foram removidos do módulo do leitor. Seria falsa se os eventos estivessem registrados em outro ponto; a busca no módulo e o diff mostram a remoção.
2. [DESCARTADA] Os botões ou estilos móveis não existem mais. O HTML ainda contém os controles e o CSS mantém a margem para a barra fixa.

## Experimentos

- O teste simulado confirma que o clique inferior mantém Gênesis 1, em vez de navegar para Gênesis 2.
- O diff mostra que a sincronização dos estados, os eventos de clique e o retorno de sucesso foram removidos; a navegação superior permanece presente.
- Após restaurar as conexões dos controles, os seis testes da navegação e os nove testes de layout responsivo passaram, incluindo a verificação de movimento reduzido.
