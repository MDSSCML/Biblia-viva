# Versões da Bíblia (além da BPM)

Arquivos lidos pelo app quando a pessoa escolhe outra versão no seletor do leitor. Cada um tem a Bíblia inteira (66 livros) no formato compacto descrito em `src/bible-versions.mjs`. Foram gerados por `tools/gerar-versoes.mjs`; não edite à mão.

Só entram aqui textos que podem ser publicados: domínio público ou licença aberta. Versões com direitos de editora (ARA, ARC atual, NAA, NTLH, NVI, NVT, ACF e outras) só com autorização por escrito da editora.

## Proveniência

Todos vêm do mesmo projeto e do mesmo commit fixado do corpus da BPM (veja `corpus/README.md`):

- Projeto: [seven1m/open-bibles](https://github.com/seven1m/open-bibles)
- Commit: [`3c3298f0e12b14f279c3080851e07745d8403d0a`](https://github.com/seven1m/open-bibles/tree/3c3298f0e12b14f279c3080851e07745d8403d0a), de 27/11/2026.

| Arquivo | Versão | Fonte (open-bibles) | Hash do Git (blob) da fonte | Licença |
|---|---|---|---|---|
| `ONBV.json` | Biblica® Open Nova Bíblia Viva 2007 | `por-onbv.usfx.xml` (exportação do eBible.org, id `poronbv`) | `49f47705b52d7115fc95400c5f8a2a607e88ba4d` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br) |
| `BLIVRE.json` | Bíblia Livre, edição de fevereiro de 2018 (Textus Receptus) | `por-blivre.usfx.xml` (exportação do eBible.org, id `porbr2018`) | `dd44e10c20a710ab20e2acc5ac390d14e1dff1b9` | [CC BY 3.0 BR](https://creativecommons.org/licenses/by/3.0/br/) |
| `ARC1911.json` | Almeida Revista e Corrigida, Lisboa, 1911 | `por-arc1911.usfx.xml` (transcrição [mazza/biblia-arc1911](https://github.com/mazza/biblia-arc1911/tree/eda2823f85894a2b09f5c191186325467410739f)) | `f2834fc8a578bcab0aa0789fff38d45ec907f675` | Domínio público |

## Créditos

- **Biblica® Open Nova Bíblia Viva™.** Copyright © 2007, 2010 by Biblica, Inc. Licença Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional (CC BY-SA 4.0). O original está disponível gratuitamente em [biblica.com](https://www.biblica.com/) e [open.bible](https://open.bible/). “Biblica” é uma marca registrada na Oficina de Patentes e Marcas dos Estados Unidos por Biblica, Inc. Usado com permissão.
- **Bíblia Livre (BLIVRE).** © 2018 Diego Santos, Mario Sérgio e Marco Teles, [projeto Bíblia Livre](https://sites.google.com/site/biblialivre/). Licença Creative Commons Atribuição 3.0 Brasil (o pacote do eBible.org também traz o aviso da CC BY 4.0).
- **Almeida Revista e Corrigida (1911).** Edição do Depósito das Escripturas Sagradas, Lisboa, 1911. Domínio público, com a grafia da época.

O app mostra o crédito completo de cada versão no fim do capítulo, e o nome (com a licença, quando ela pede) no texto e no cartão compartilhados.

## O que foi mudado (adaptação)

O gerador faz só isto com cada arquivo de origem:

- tira as notas de rodapé, as referências, os títulos de seção e de livro, e junta o texto de cada versículo (o mesmo que o app faz com a BPM);
- fica só com os 66 livros do leitor, na ordem da Bíblia;
- na Bíblia Livre, põe o espaço que faltava depois da pontuação entre duas palavras (“seguinte.O” → “seguinte. O”, cerca de 330 lugares) e entre duas palavras coladas (“sobrenomeTadeu”). Nenhuma letra foi trocada.

Pela licença CC BY-SA 4.0, o arquivo adaptado `ONBV.json` continua sob a mesma licença (CC BY-SA 4.0), com os créditos acima. `BLIVRE.json` segue a CC BY 3.0 BR, e `ARC1911.json` continua em domínio público.

## Numeração

Os livros e capítulos são os mesmos da BPM. Cada versão tem alguns versículos que a BPM não tem (ex.: Lucas 17:36, Atos 8:37, Romanos 16:25-27), e a BPM tem Romanos 14:24-26 (a doxologia, que nas outras fica em Romanos 16). A Nova Bíblia Viva também numera Juízes 5:32 e 1 Samuel 20:43. O app mostra a numeração de cada versão.

## Gerar de novo

```powershell
node tools\gerar-versoes.mjs caminho\da\pasta\com\os\usfx
```

O script confere o hash de cada arquivo de origem e não grava nada se for outra cópia.
