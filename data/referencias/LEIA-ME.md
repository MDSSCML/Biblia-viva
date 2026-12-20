# Passagens ligadas (referências cruzadas)

Estes arquivos alimentam o botão de elo de cada versículo ("Passagens ligadas") e a lista que vai
para a IA no "versículo a fundo".

## Fonte e licença

- Base: **OpenBible.info Cross References** — https://www.openbible.info/labs/cross-references/
- Origem da base: o *Treasury of Scripture Knowledge* (domínio público), com pontuação dada pela
  comunidade da OpenBible.info.
- Licença: **Creative Commons Attribution (CC BY)** — https://creativecommons.org/licenses/by/4.0/
- O crédito aparece no próprio app, no painel das passagens ligadas e no estudo por IA.

## O que foi mudado na base

Os arquivos são uma versão **filtrada e adaptada** da base original, gerada por
`tools/gerar-referencias.mjs`:

- os livros em inglês (Gen, Exod...) viram os códigos do app (GEN, EXO...);
- cada referência é conferida com o texto da Bíblia Portuguesa Mundial (BPM) do projeto, e as que
  não existem nela são descartadas;
- ficam só as ligações com pontuação 3 ou mais, no máximo 15 por versículo, das mais fortes para
  as mais fracas;
- um trecho que passa de um livro para outro fica só com o primeiro versículo.

O texto mostrado no app é sempre o da BPM; a base só diz quais versículos se ligam.

## Formato

Um arquivo por livro (`GEN.json`, `EXO.json`...):

```json
{
 "versao": 1,
 "livro": "GEN",
 "fonte": "OpenBible.info (CC BY), a partir do Treasury of Scripture Knowledge",
 "ligacoes": {
  "1:1": ["HEB 11:3","ISA 45:18","JHN 1:1-3"]
 }
}
```

`"JHN 1:1-3"` é um trecho dentro do capítulo; `"GEN 1:1-2:3"` passa de um capítulo para outro.

## Como gerar de novo

1. Baixe o zip em https://www.openbible.info/labs/cross-references/ e extraia `cross_references.txt`
   (não coloque esse arquivo no repositório: ele tem 8 MB).
2. Na pasta do projeto: `node tools/gerar-referencias.mjs caminho/para/cross_references.txt`
3. Rode `npm test`: `test/cross-refs.test.mjs` confere todos os arquivos com a BPM.
