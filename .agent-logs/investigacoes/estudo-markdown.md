# Resultado do estudo sem separação

Sintoma: a página carrega o CSS, mas a resposta da IA mostra marcadores Markdown e fica inteira em um único cartão genérico.

Reprodução: página aberta em `http://localhost:4173/`; stylesheet carregado com 215 regras e `.study-result` em `display: grid`; a resposta contém títulos como `## 1. Contexto Histórico e Literário` e `### A. Cuidado...`, mas o renderizador cria somente o cartão `Estudo`. O teste focado reproduz a falha antes da correção.

## Hipóteses

1. [DESCARTADA] A folha de estilos não está carregando. Evidência: `http://localhost:4173/styles.css` aparece em `document.styleSheets`, com 215 regras CSS.
2. [CONFIRMADA] O parser reconhece apenas títulos exatos do formato novo, não os títulos Markdown descritivos de respostas já geradas. Evidência: o resultado real usa títulos com prefixos e complementos, como `Contexto Histórico e Literário`.
3. [DESCARTADA] A página está usando apenas o renderizador antigo. Evidência: o DOM já contém o cabeçalho `Seu estudo bíblico`; o retorno antigo é que cai no cartão de compatibilidade `Estudo`.

## Experimentos

- Captura e inspeção do DOM: stylesheet e estilos do cartão carregados; resposta exibida sem converter `#`, `**` e `---`.
- Teste de regressão criado com os títulos e subtítulos do formato real: falha reproduzível, pois devolve somente `Estudo` em vez de separar as seções.
- Correção: o parser agora reconhece níveis de título Markdown e variações descritivas, organiza subtítulos dentro do cartão principal e remove marcas Markdown simples; o teste de regressão passou.
