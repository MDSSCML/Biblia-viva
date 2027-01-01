# Folhas para imprimir

O que desenha os PDFs dos planos de leitura (`planos/plano-de-leitura-*.pdf`) e o que troca o ano deles sozinho.

| Arquivo | O que faz |
| --- | --- |
| `folha.mjs` | o desenho das folhas: meses, dias, quadradinhos, linhas para escrever e rodapé |
| `pdf.mjs` | escreve o arquivo PDF, sem depender de programa nenhum |
| `qr.mjs` | faz o código QR que abre o plano no aplicativo |
| `ano.mjs` | quando o ano vira, põe o ano novo na página e monta o PDF no aparelho de quem baixa |
| `texto.ttf`, `forte.ttf`, `titulo.ttf` | as letras que vão dentro dos PDFs |
| `mini/` | a figura pequena de cada folha, que aparece na página do plano |

## Mudar uma folha

1. Mude o desenho em `folha.mjs`. As leituras vêm de `data/planos.json`, e os títulos, de `tools/paginas/planos.mjs`.
2. Rode `node tools/gerar-paginas.mjs`, que refaz os PDFs, e `node --test`, que confere dias, capítulos, margens e datas.
3. Abra os PDFs e imprima um. Se o desenho mudou muito, refaça a figura em `mini/`: a primeira página, com 300 pontos de largura, em WebP. A da Bíblia em 1 ano é a da folha sem datas, e as de época vão sem o ano no título, para não ficarem velhas quando o ano virar.

## Letras

São letras livres, com a licença em `OFL.txt`: **Open Sans** (texto, largura 90%, pesos 400 e 700) e **Gelasio** (títulos, peso 500). Cada arquivo tem só os sinais do português, e por isso ficou com menos de 20 KB. Um sinal que não esteja lá faz o gerador parar com um aviso.
