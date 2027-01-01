// Gera as páginas que o Google lê (livros/, versiculos/, passagens/, devocional/, planos/, palavras/,
// versiculo-do-dia/ e sobre/), o mapa do site (sitemap.xml) e a página de endereço não encontrado (404.html).
// Os textos estão nos dados do app e em tools/paginas/. O texto bíblico vem sempre da BPM.
//
// Uso (na pasta do projeto):  node tools/gerar-paginas.mjs
//
// Rode de novo quando mudar um devocional, uma introdução, um plano, o glossário ou um texto de tools/paginas/.
// O gerador para com um aviso quando algo está errado (título comprido, link quebrado, versículo que não existe) e
// só troca a data de uma página quando o conteúdo dela mudou.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { PARTES } from './paginas/modelo.mjs';
import { lerDados, montarSite } from './paginas/site.mjs';

const root = new URL('../', import.meta.url);
/** Hoje, no fuso do computador; dá para passar outra data (AAAA-MM-DD) para testar. */
const agora = new Date();
const hoje = process.argv[2] ?? `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
if (!/^\d{4}-\d{2}-\d{2}$/.test(hoje)) throw new Error('A data precisa estar no formato AAAA-MM-DD.');

const atual = (path) => (existsSync(new URL(path, root)) ? readFileSync(new URL(path, root), 'utf8') : null);
const { arquivos, enderecos } = montarSite(lerDados(root), { hoje, atual });

let gravados = 0;
for (const pasta of [...PARTES, 'sobre']) {
  mkdirSync(new URL(`${pasta}/`, root), { recursive: true });
  // Página que saiu dos dados não fica para trás.
  for (const file of readdirSync(new URL(`${pasta}/`, root))) {
    if (!arquivos.has(`${pasta}/${file}`)) rmSync(new URL(`${pasta}/${file}`, root));
  }
}
for (const [path, texto] of arquivos) {
  // Todos os arquivos do projeto terminam as linhas do mesmo jeito (CRLF).
  const conteudo = texto.replace(/\r?\n/g, '\r\n');
  if (atual(path) === conteudo) continue;
  writeFileSync(new URL(path, root), conteudo);
  gravados += 1;
}
console.log(`${enderecos.length} endereços no mapa do site, ${gravados} arquivos gravados.`);
