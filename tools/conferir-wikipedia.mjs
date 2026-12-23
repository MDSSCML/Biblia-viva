// Confere na Wikipédia em português se os artigos de src/wiki-topics.mjs existem e servem.
// Precisa de internet. Na pasta do projeto:
//
//   node tools/conferir-wikipedia.mjs
//
// Mostra, para cada nome, o artigo que o app usaria. "SEM ARTIGO" não quebra nada: o estudo só segue
// sem aquele apoio. Para corrigir, procure o artigo em pt.wikipedia.org e troque o título na lista.
import { readWikiResponse, wikiRequestUrl } from '../src/wiki.mjs';
import { WIKI_BOOKS, WIKI_TOPICS } from '../src/wiki-topics.mjs';

const groups = [
  ...Object.entries(WIKI_BOOKS).map(([id, titles]) => ({ name: `livro ${id}`, titles: titles.split('|') })),
  ...WIKI_TOPICS.map(([titles, forms]) => ({ name: forms.split(',')[0], titles: titles.split('|') })),
];
const titles = [...new Set(groups.flatMap((group) => group.titles))];
const articles = new Map();

// De 20 em 20 (o máximo da API para resumos), com uma pausa entre os pedidos.
for (let start = 0; start < titles.length; start += 20) {
  const part = titles.slice(start, start + 20);
  // Fora do navegador, a Wikipédia pede que o programa se identifique.
  const response = await fetch(wikiRequestUrl(part), {
    headers: { 'User-Agent': 'BibliaViva-conferencia/1.0 (https://github.com/MDSSCML/Biblia-viva)' },
  });
  if (!response.ok) {
    console.error(`A Wikipédia respondeu ${response.status}. Espere um pouco e rode de novo.`);
    process.exit(1);
  }
  const data = await response.json();
  // Sem esta conferência, uma resposta de erro pareceria "nenhum artigo existe".
  if (data.error || !data.query) {
    console.error(`A Wikipédia não aceitou o pedido: ${data.error?.info ?? 'resposta vazia'}.`);
    process.exit(1);
  }
  for (const [title, article] of readWikiResponse(data, part)) articles.set(title, article);
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

const missing = [];
for (const { name, titles: options } of groups) {
  const article = options.map((title) => articles.get(title)).find(Boolean);
  if (article) console.log(`ok          ${name} → ${article.title}: ${article.extract.slice(0, 90)}…`);
  else missing.push(`SEM ARTIGO  ${name} (tentou: ${options.join(', ')})`);
}
console.log(`\n${groups.length - missing.length} de ${groups.length} com artigo.`);
if (missing.length) console.log(missing.join('\n'));
