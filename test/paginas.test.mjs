// Páginas que o Google lê (livros/, versiculos/, passagens/, devocional/, planos/, palavras/, versiculo-do-dia/), o mapa
// do site e o que a página inicial mostra na busca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { emotions } from '../src/emotions.mjs';
import { GLOSSARY_CATEGORIES, findGlossaryEntry } from '../src/glossary.mjs';
import { pickDailyVerse } from '../src/notify.mjs';
import { SEASON_ANCHORS, addDays } from '../src/plans.mjs';
import { checkRequest } from '../src/study-server.mjs';
import { DEVOCIONAIS_BUSCA } from '../tools/paginas/devocionais.mjs';
import { EXPLICACOES } from '../tools/paginas/explicacoes.mjs';
import { INDICES } from '../tools/paginas/indices.mjs';
import { LIVROS } from '../tools/paginas/livros.mjs';
import { PARTES } from '../tools/paginas/modelo.mjs';
import { PALAVRAS } from '../tools/paginas/palavras.mjs';
import { PASSAGENS } from '../tools/paginas/passagens.mjs';
import { ANO, PLANOS } from '../tools/paginas/planos.mjs';
import { LIMITES, acertaAspas, lerDados, montarSite } from '../tools/paginas/site.mjs';
import { CRIADOR, EMAIL, LINK_CONTATO, SOBRE } from '../tools/paginas/sobre.mjs';
import { GRUPOS_DE_TEMAS, TEMAS } from '../tools/paginas/temas.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').replace(/\r\n/g, '\n');
const existe = (path) => existsSync(new URL(path, root));
const dados = lerDados(root);
const inicio = read('index.html');
const { site } = dados;
const atual = (path) => (existe(path) ? readFileSync(new URL(path, root), 'utf8') : null);
// Uma data bem na frente: se alguma página mudasse, a data dela mudaria junto e o teste veria.
const { arquivos, enderecos } = montarSite(dados, { hoje: '2099-01-01', atual });
const paginas = [...arquivos].filter(([path]) => path.endsWith('.html') && path !== '404.html');
const semHtml = (text) => text.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** Só as palavras, para comparar textos sem ligar para aspas, pontos e maiúsculas. */
const soPalavras = (text) => text.toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const capitulo = (livro, numero) => dados.corpus.get(livro).get(numero).map(({ text }) => text).join(' ');

/* ---------- Arquivos ---------- */

test('as páginas publicadas são as que o gerador faz (se falhar, rode: node tools/gerar-paginas.mjs)', () => {
  for (const [path, texto] of arquivos) assert.equal(existe(path) && read(path), texto, path);
  for (const pasta of [...PARTES, 'sobre']) {
    for (const nome of readdirSync(new URL(`${pasta}/`, root))) assert.ok(arquivos.has(`${pasta}/${nome}`), `sobrou ${pasta}/${nome}`);
  }
});

test('nada ficou de fora: livros, planos, devocionais, grupos de palavras e emoções têm página', () => {
  assert.deepEqual(Object.keys(LIVROS), [...dados.corpus.keys()]);
  assert.deepEqual(Object.keys(PLANOS).sort(), dados.planos.map(({ id }) => id).sort());
  assert.deepEqual(Object.keys(DEVOCIONAIS_BUSCA).sort(), dados.devocionais.items.map(({ id }) => id).sort());
  assert.deepEqual(PALAVRAS.map(({ grupo }) => grupo), GLOSSARY_CATEGORIES.map(({ id }) => id));
  assert.deepEqual(Object.keys(INDICES).sort(), [...PARTES].sort());
  // "Com gratidão" divide a página com o tema da gratidão.
  assert.deepEqual([...TEMAS.map(({ emocao }) => emocao).filter(Boolean), 'grato'].sort(), emotions.map(({ id }) => id).sort());
  for (const { id, grupo } of TEMAS) assert.ok(GRUPOS_DE_TEMAS.some(([nome]) => nome === grupo), id);
  assert.equal(enderecos.length, 1 + 66 + PALAVRAS.length + dados.planos.length + dados.devocionais.items.length + TEMAS.length + PASSAGENS.length + PARTES.length + 1);
  assert.ok(arquivos.has('sobre/index.html'), 'quem criou e contato');
});

/* ---------- O que o Google e a prévia do link leem ---------- */

test('cada página: um título, uma descrição, um endereço oficial, uma foto e dados que dá para ler', () => {
  for (const [path, texto] of paginas) {
    const caminho = path.replace(/index\.html$/, '');
    const um = (padrao) => {
      const achados = [...texto.matchAll(padrao)];
      assert.equal(achados.length, 1, `${path}: ${padrao}`);
      return achados[0][1];
    };
    assert.match(um(/<title>([^<]+)<\/title>/g), / \| Bíblia Viva$/, path);
    const descricao = um(/<meta name="description" content="([^"]+)">/g);
    assert.equal(um(/<link rel="canonical" href="([^"]+)">/g), `${site}${caminho}`);
    assert.equal(um(/<meta property="og:url" content="([^"]+)">/g), `${site}${caminho}`);
    assert.equal(um(/<meta property="og:description" content="([^"]+)">/g), descricao);
    const foto = um(/<meta property="og:image" content="([^"]+)">/g);
    assert.ok(foto.startsWith(site) && existe(foto.slice(site.length)), foto);
    um(/<h1>([^<]+)<\/h1>/g);
    um(/<main id="(conteudo)">/g);
    const { '@graph': grafo } = JSON.parse(um(/<script type="application\/ld\+json">(.+?)<\/script>/gs));
    const trilha = grafo.find((item) => item['@type'] === 'BreadcrumbList').itemListElement;
    assert.deepEqual(trilha.map(({ position }) => position), trilha.map((_, index) => index + 1), path);
    assert.equal(trilha.at(-1).item, `${site}${caminho}`);
    const conteudo = grafo.find((item) => ['Article', 'CollectionPage', 'AboutPage'].includes(item['@type']));
    assert.ok(conteudo.datePublished <= conteudo.dateModified && conteudo.dateModified < '2099-01-01', path);
    for (const [, endereco] of JSON.stringify(grafo).matchAll(/"(?:url|item)":"([^"]+)"/g)) assert.ok(endereco.startsWith(site), `${path}: ${endereco}`);
    // Nada manda a pessoa embora sozinho, e os links que abrem o app não viram páginas repetidas na busca.
    assert.doesNotMatch(texto, /http-equiv="refresh"|noindex/, path);
    for (const [link] of texto.matchAll(/<a [^>]*href="\.\.\/\?[^"]*"[^>]*>/g)) assert.match(link, /rel="nofollow"/, `${path}: ${link}`);
  }
});

test('mapa do site: a página inicial e todas as páginas, uma vez cada, com o endereço oficial', () => {
  const mapa = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((item) => item[1]);
  assert.equal(mapa[0], site);
  assert.deepEqual(mapa.slice(1).sort(), paginas.map(([path]) => `${site}${path.replace(/index\.html$/, '')}`).sort());
  assert.match(read('404.html'), /<meta name="robots" content="noindex">/);
  assert.ok(!mapa.some((endereco) => endereco.includes('404')));
});

test('página inicial: o nome continua Bíblia Viva, com o que as pessoas procuram, e leva às páginas', () => {
  const titulo = /<title>([^<]+)<\/title>/.exec(inicio)[1];
  const descricao = /<meta name="description" content="([^"]+)">/.exec(inicio)[1];
  assert.match(titulo, /^Bíblia Viva: .*Bíblia Sagrada online grátis/);
  assert.ok([...titulo].length <= 60, `${[...titulo].length} letras`);
  assert.ok([...descricao].length >= LIMITES.descricao[0] && [...descricao].length <= LIMITES.descricao[1], `${[...descricao].length} letras`);
  for (const palavra of ['versículo do dia', 'devocionais', 'planos de leitura']) assert.ok(descricao.includes(palavra), palavra);
  assert.ok(inicio.includes(`<link rel="canonical" href="${site}">`));
  const dadosDoSite = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/s.exec(inicio)[1]);
  assert.deepEqual([dadosDoSite['@type'], dadosDoSite.name, dadosDoSite.url, dadosDoSite.description], ['WebSite', 'Bíblia Viva', site, descricao]);
  const nav = /<nav class="site-pages"[^>]*data-advanced>(.+?)<\/nav>/s.exec(inicio)[1];
  assert.deepEqual([...nav.matchAll(/<a href="\.\/([^"]+)\/">([^<]+)<\/a>/g)].map((item) => [item[1], item[2]]), PARTES.map((pasta) => [pasta, INDICES[pasta].nome]));
});

/* ---------- Quem criou e contato ---------- */

const email = `${EMAIL.antes}@${EMAIL.depois}`;
const semCodigo = (text) => text.replace(/&#(\d+);/g, (_, numero) => String.fromCodePoint(Number(numero)));

test('quem criou: nome, e-mail certo e mensagens com o assunto pronto', () => {
  const pagina = arquivos.get('sobre/index.html');
  assert.match(email, /^[a-z0-9._-]+@[a-z0-9-]+(?:\.[a-z]+)+$/);
  assert.match(pagina, new RegExp(`<h2>${CRIADOR}</h2>`));
  assert.equal(semCodigo(/<a id="email" href="[^"]+">([^<]+)<\/a>/.exec(pagina)[1]), email);
  const enviar = [...pagina.matchAll(/<a (?:id="email" )?href="(&#[^"]+)">/g)].map((item) => new URL(semCodigo(item[1])));
  assert.equal(enviar.length, 1 + SOBRE.mensagens.length);
  for (const endereco of enviar) {
    assert.deepEqual([endereco.protocol, endereco.pathname], ['mailto:', email]);
    assert.match(endereco.searchParams.get('subject'), /Bíblia Viva$/);
  }
  const erro = SOBRE.mensagens.findIndex(({ perguntas }) => perguntas);
  for (const pergunta of SOBRE.mensagens[erro].perguntas) assert.ok(enviar[1 + erro].searchParams.get('body').split('\r\n').includes(pergunta), pergunta);
  // O código de recuperação abre a cópia na nuvem: a página pede para não mandar.
  assert.match(pagina, /não mande o seu código de recuperação/);
});

test('quem criou: o e-mail inteiro não fica escrito em nenhum arquivo do projeto', () => {
  const escritos = new Map([...arquivos, ...['index.html', 'paginas.js', 'tools/paginas/sobre.mjs', 'README.md', 'AGENTS.md', 'CHANGELOG.md'].map((path) => [path, read(path)])]);
  for (const [path, texto] of escritos) assert.ok(!texto.includes(email) && !/mailto:(?!\$|seu@|x@)/.test(texto.replace(/`[^`]*`/g, '')), path);
});

test('quem criou: o link está no fim de toda tela do app e de toda página, com o mesmo nome', () => {
  const rodape = /<footer class="main-footer">(.+?)<\/footer>/s.exec(inicio)[1];
  const assinatura = /<p class="main-footer-author">(.+?)<\/p>/s.exec(rodape);
  assert.equal(assinatura[1], `Criado por ${CRIADOR}. <a href="./sobre/">${LINK_CONTATO}</a>`);
  // Também no modo simples: nada de data-advanced nem de escondido por tela.
  assert.doesNotMatch(assinatura[0], /data-advanced|hidden/);
  assert.doesNotMatch(read('styles.css'), /\.main-footer(?:-author)?[^{,]*\{[^}]*display: none/);
  for (const [path, texto] of paginas) assert.match(texto, new RegExp(`<p class="autoria">Criado por ${CRIADOR}\\. <a href="\\.\\./sobre/"(?: aria-current="page")?>${LINK_CONTATO}</a></p>`), path);
  assert.ok(read('404.html').includes(`<a href="${site}sobre/">${LINK_CONTATO}</a>`));
  // A parte da página em que está o e-mail tem o mesmo nome do link.
  assert.match(arquivos.get('sobre/index.html'), new RegExp(`id="contato">\\s*<div class="margem"><h2>${LINK_CONTATO}</h2>`));
});

test('quem criou: os dados para o Google dizem o mesmo na página e no app', () => {
  const { '@graph': grafo } = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/s.exec(arquivos.get('sobre/index.html'))[1]);
  const pessoa = grafo.find((item) => item['@type'] === 'Person');
  assert.equal(pessoa.name, CRIADOR);
  assert.equal(grafo.find((item) => item['@type'] === 'AboutPage').mainEntity['@id'], pessoa['@id']);
  assert.equal(grafo.find((item) => item['@type'] === 'Organization').founder['@id'], pessoa['@id']);
  const doApp = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/s.exec(inicio)[1]).publisher.founder;
  assert.deepEqual([doApp['@id'], doApp.name, doApp.url], [pessoa['@id'], CRIADOR, `${site}sobre/`]);
});

test('mudar só o rodapé ou o topo não muda a data de nenhuma página; mudar o texto muda', () => {
  const doMapa = (mapa) => new Map([...mapa.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)</g)].map((item) => [item[1], item[2]]));
  const antes = doMapa(read('sitemap.xml'));
  const rodape = montarSite(dados, { hoje: '2099-01-01', atual: (path) => atual(path)?.replace(/Criado por/g, 'Obra de').replace(/Abrir o aplicativo<\/a>/, 'Entrar</a>') ?? null });
  assert.deepEqual(doMapa(rodape.arquivos.get('sitemap.xml')), antes);
  const texto = montarSite(dados, { hoje: '2099-01-01', atual: (path) => (path === 'livros/rute.html' ? atual(path).replace('<h2>', '<h2>Outro ') : atual(path)) });
  assert.deepEqual([...doMapa(texto.arquivos.get('sitemap.xml'))].filter(([, data]) => data === '2099-01-01'), [[`${site}livros/rute.html`, '2099-01-01']]);
});

/* ---------- Textos ---------- */

test('texto bíblico das páginas de tema: igual ao da BPM, na referência que está ao lado', () => {
  const livro = new Map([...dados.nomes].map(([id, nome]) => [nome, id]));
  let conferidos = 0;
  for (const tema of TEMAS) {
    const pagina = arquivos.get(`versiculos/${tema.id}.html`);
    const blocos = tema.blocos
      ? [...pagina.matchAll(/<blockquote class="biblia">([^<]+)<\/blockquote><p><cite>([^<]+)<\/cite>/g)].map((item) => [item[2], item[1]])
      : [...pagina.matchAll(/<h2>([^<]+)<\/h2><p>[^<]+<\/p><\/div>\s*<div class="texto"><blockquote class="biblia">([^<]+)<\/blockquote>/g)].map((item) => [item[1], item[2]]);
    assert.equal(blocos.length, (tema.versiculos ?? tema.blocos.flatMap(([, itens]) => itens)).length, tema.id);
    for (const [referencia, texto] of blocos) {
      const [, nome, cap, de, ate = de] = /^(.+?) (?:(\d+):)?(\d+)(?:–(\d+))?$/.exec(semHtml(referencia));
      const versos = dados.corpus.get(livro.get(nome)).get(Number(cap ?? 1)).filter(({ number }) => number >= Number(de) && number <= Number(ate));
      assert.equal(soPalavras(semHtml(texto)), soPalavras(versos.map(({ text }) => text).join(' ')), `${tema.id}: ${referencia}`);
      conferidos += 1;
    }
  }
  assert.ok(conferidos > 350, String(conferidos));
});

test('passagens: o texto inteiro está na página, e cada parte da explicação cobre versículos dela', () => {
  for (const { id, trecho: [livro, cap, de, ate], destaque, partes, perguntas } of PASSAGENS) {
    const pagina = soPalavras(semHtml(arquivos.get(`passagens/${id}.html`)));
    for (const { number, text } of dados.corpus.get(livro).get(cap)) {
      if (number >= de && number <= ate) assert.ok(pagina.includes(`${number} ${soPalavras(text)}`), `${id}: versículo ${number}`);
    }
    const cobertos = partes.flatMap(([quais]) => { const [a, b = a] = quais.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, index) => a + index); });
    assert.deepEqual(cobertos, [...new Set(cobertos)].sort((a, b) => a - b), `${id}: partes em ordem e sem repetir`);
    if (id !== 'dez-mandamentos') assert.deepEqual([cobertos[0], cobertos.at(-1), cobertos.length], [de, ate, ate - de + 1], id);
    if (destaque) assert.ok(destaque >= de && destaque <= ate, id);
    assert.ok(perguntas.length >= 2, id);
  }
});

test('o que está entre aspas nas explicações está mesmo no capítulo', () => {
  // Expressões que não são citação do capítulo: o apelido de um jogo de palavras, outra tradução, outro livro.
  const livres = new Set(['as dez palavras', 'sou o que', 'por nós', 'todas essas coisas', 'perfeita paz']);
  const citado = (texto) => [...texto.matchAll(/“([^”]+)”/g)].map((item) => soPalavras(item[1])).filter((frase) => !livres.has(frase));
  for (const [ref, [cena, palavra]] of Object.entries(EXPLICACOES)) {
    const [livro, cap] = ref.split('.');
    for (const frase of citado(`${cena} ${palavra}`)) assert.ok(soPalavras(capitulo(livro, Number(cap))).includes(frase), `${ref}: ${frase}`);
  }
  for (const { id, trecho: [livro, cap], abertura, partes, perguntas } of PASSAGENS) {
    const texto = [...abertura, ...partes.map((parte) => parte[2]), ...perguntas.flat()].join(' ');
    for (const frase of citado(texto)) assert.ok(soPalavras(capitulo(livro, cap)).includes(frase), `${id}: ${frase}`);
  }
});

test('textos escritos para as páginas: sem indicação de fora, sem sinal que atrapalha e com tamanho de leitura curta', () => {
  const deFora = /m[ée]dic|psic[óo]log|psiqui|terap|hospital|profission|cl[íi]nic|procure ajuda|telefone|disque|https?:|www\.|\.org|\.com/i;
  const sinais = /[—–;…]|\.\.\./;
  const textos = new Map();
  const junta = (nome, valor) => {
    if (typeof valor === 'string') textos.set(`${nome} "${valor.slice(0, 40)}"`, valor);
    else if (Array.isArray(valor)) valor.forEach((item) => junta(nome, item));
    else if (valor && typeof valor === 'object') Object.values(valor).forEach((item) => junta(nome, item));
  };
  for (const [nome, valor] of Object.entries({ TEMAS, PASSAGENS, EXPLICACOES, PALAVRAS, PLANOS, DEVOCIONAIS_BUSCA, INDICES })) junta(nome, valor);
  assert.ok(textos.size > 900, String(textos.size));
  for (const [nome, texto] of textos) {
    assert.doesNotMatch(texto, deFora, nome);
    assert.doesNotMatch(texto, sinais, nome);
  }
  for (const [ref, [cena, palavra]] of Object.entries(EXPLICACOES)) {
    const conta = (text) => text.split(/\s+/).length;
    assert.ok(conta(cena) >= 3 && conta(cena) <= 16, `${ref}: cena com ${conta(cena)} palavras`);
    assert.ok(conta(palavra) >= 18 && conta(palavra) <= 48, `${ref}: explicação com ${conta(palavra)} palavras`);
  }
  // Toda explicação escrita aqui aparece em alguma página.
  const usadas = new Set(TEMAS.flatMap(({ versiculos = [] }) => versiculos.map((item) => item.ref ?? item)));
  assert.deepEqual(Object.keys(EXPLICACOES).filter((ref) => !usadas.has(ref)), []);
});

test('texto da Bíblia nas páginas: aspas sempre em pares, e nenhum versículo solto termina em vírgula', () => {
  const limpo = (texto) => texto.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  let quantos = 0;
  for (const [path, texto] of paginas) {
    const blocos = [
      ...[...texto.matchAll(/<blockquote class="biblia">([\s\S]*?)<\/blockquote>/g)].map((item) => item[1]),
      ...[...texto.matchAll(/<span class="biblia">([\s\S]*?)<\/span>/g)].map((item) => item[1]),
      ...[...texto.matchAll(/<div class="biblia versos">([\s\S]*?)<\/div>/g)].map((item) => item[1]),
    ].map(limpo);
    for (const bloco of blocos) {
      quantos += 1;
      const abertas = [];
      for (const [posicao, letra] of [...bloco].entries()) {
        if (letra === '“' || letra === '‘') abertas.push(letra);
        else if (letra === '”') assert.equal(abertas.pop(), '“', `${path}: ${bloco.slice(0, 80)}`);
        else if (letra === '’' && !/\p{L}/u.test([...bloco][posicao + 1] ?? '')) assert.equal(abertas.pop(), '‘', `${path}: ${bloco.slice(0, 80)}`);
      }
      assert.deepEqual(abertas, [], `${path}: ${bloco.slice(0, 80)}`);
      assert.doesNotMatch(bloco, /[,;:][”’]?\s*$/, `${path}: ${bloco.slice(-80)}`);
    }
  }
  assert.ok(quantos > 900, String(quantos));
});

test('um salmo é "Salmo 91", e não "Salmos 91"', () => {
  for (const [path, texto] of paginas) assert.doesNotMatch(texto.replace(/<script[\s\S]*?<\/script>/g, ''), /Salmos \d+(?![\d:–]| a \d| e \d)/, path);
  assert.match(arquivos.get('passagens/salmo-91.html'), /Explicação do Salmo 91[\s\S]*Perguntas sobre o Salmo 91[\s\S]*Ouça o Salmo 91 no aplicativo/);
});

test('aspas em pares quando o trecho corta uma fala', () => {
  assert.deepEqual(acertaAspas(['“Um.', '“Dois.', '“Três.”']), ['“Um.', 'Dois.', 'Três.”']);
  assert.deepEqual(acertaAspas(['fim da fala.”']), ['fim da fala.']);
  assert.deepEqual(acertaAspas(['Fim da fala.” E saiu.']), ['“Fim da fala.” E saiu.']);
  assert.deepEqual(acertaAspas(['o que penso de vocês”, diz o SENHOR, “é paz,', 'e não mal.']), ['“o que penso de vocês”, diz o SENHOR, “é paz,', 'e não mal.”']);
  assert.deepEqual(acertaAspas(['“Começa aqui,']), ['Começa aqui,']);
  assert.deepEqual(acertaAspas(['Ele disse: “Venha']), ['Ele disse: “Venha”']);
  assert.deepEqual(acertaAspas(['“Eu sou, “ diz o Senhor, “o primeiro.”']), ['“Eu sou,” diz o Senhor, “o primeiro.”']);
  assert.deepEqual(acertaAspas(['Levante-se, invocando o nome do Senhor.’']), ['Levante-se, invocando o nome do Senhor.']);
  assert.deepEqual(acertaAspas(['Disse: ‘Venha à casa d’água.’']), ['Disse: ‘Venha à casa d’água.’']);
  // Aspa simples reta da BPM, fala dentro de fala e duas abertas de uma vez no começo.
  assert.deepEqual(acertaAspas(["Disse: 'Venha à casa d'água.'"]), ['Disse: ‘Venha à casa d\'água.’']);
  assert.deepEqual(acertaAspas(["“Volte e diga: 'Assim diz o SENHOR: “Ouvi a sua oração.”"]), ['“Volte e diga: ‘Assim diz o SENHOR: “Ouvi a sua oração.”’”']);
  assert.deepEqual(acertaAspas(["“'Ame o seu próximo."]), ['Ame o seu próximo.']);
  assert.deepEqual(acertaAspas(["Seu trono será para sempre.'"]), ['Seu trono será para sempre.']);
});

/* ---------- Contas e datas ---------- */

test('medidas e dinheiro: as contas das perguntas usam os valores do glossário', () => {
  const valor = (id) => findGlossaryEntry(id).medida.at(-1).valor;
  const pergunta = (grupo, inicioDela) => PALAVRAS.find((item) => item.grupo === grupo).perguntas.find(([texto]) => texto.startsWith(inicioDela))[1];
  const perto = (a, b, folga) => assert.ok(Math.abs(a - b) <= folga, `${a} e ${b}`);
  assert.match(pergunta('comprimento', 'Quanto mede um côvado'), /45 centímetros/);
  perto(valor('covado'), 0.45, 0);
  assert.match(pergunta('comprimento', 'Qual era o tamanho'), /135 metros de comprimento, 22,5 de largura e 13,5 de altura/);
  assert.deepEqual([300, 50, 30].map((n) => Math.round(n * valor('covado') * 10) / 10), [135, 22.5, 13.5]);
  perto(6 * valor('covado') + valor('palmo'), 2.9, 0.05);
  perto(4 * valor('covado') + valor('palmo'), 2, 0.05);
  assert.match(pergunta('volume', 'Quanto é um efa'), /22 litros.*dez ômeres/);
  perto(valor('efa'), 10 * valor('omer'), 0.001);
  assert.match(pergunta('volume', 'Quanto vinho'), /80 a 120 litros por talha, perto de 470 a 700 litros/);
  perto(6 * 2 * valor('metreta'), 470, 5);
  perto(6 * 3 * valor('metreta'), 700, 5);
  assert.equal(findGlossaryEntry('talento').medida[0].valor, 6000);
  assert.match(pergunta('dinheiro', 'Quanto é um talento em reais'), /100 reais, dá 600 mil reais/);
  assert.match(pergunta('dinheiro', 'Quanto vale um siclo'), /11,4 gramas/);
  perto(valor('siclo'), 11.4, 0);
});

test('planos com data: o ano inteiro vai de 1º de janeiro a 31 de dezembro, e os de época terminam no dia certo', () => {
  const datas = (id) => [...arquivos.get(`planos/${PLANOS[id].id}.html`).matchAll(/<time datetime="([^"]+)">/g)].map((item) => item[1]);
  const doAno = datas('biblia-1-ano');
  assert.deepEqual([doAno.length, doAno[0], doAno.at(-1)], [365, `${ANO}-01-01`, `${ANO}-12-31`]);
  for (const plano of dados.planos) {
    const texto = PLANOS[plano.id];
    assert.equal(texto.datas === 'epoca', Boolean(plano.season), plano.id);
    if (!plano.season) continue;
    const ancora = SEASON_ANCHORS[plano.season.anchor].date(ANO);
    assert.equal(datas(plano.id)[0], addDays(ancora, plano.season.start), plano.id);
  }
  assert.equal(datas('maes-7').at(-1), SEASON_ANCHORS.maes.date(ANO));
  assert.equal(datas('pais-7').at(-1), SEASON_ANCHORS.pais.date(ANO));
  assert.equal(datas('semana-santa-8').at(-1), SEASON_ANCHORS.pascoa.date(ANO));
  assert.equal(datas('pentecostes-7').at(-1), addDays(SEASON_ANCHORS.pascoa.date(ANO), 49));
  // Os títulos que citam o ano estão com o ano das datas.
  for (const texto of [...Object.values(PLANOS), ...Object.values(INDICES)]) {
    for (const [ano] of JSON.stringify(texto).matchAll(/\b20\d{2}\b/g)) assert.equal(Number(ano), ANO, texto.titulo);
  }
});

test('versículo do dia: a lista do ano e o de hoje são os mesmos do aviso diário do app', async () => {
  const pagina = arquivos.get('versiculo-do-dia/index.html');
  const linhas = [...pagina.matchAll(/<time datetime="(\d{4})-(\d{2})-(\d{2})">[^<]+<\/time><\/span> <span class="biblia">[^<]+<\/span> <a href="\.\.\/\?versiculo=([^"]+)"/g)];
  assert.equal(linhas.length, 365);
  for (const [, ano, mes, dia, codigo] of linhas) {
    assert.equal(codigo, pickDailyVerse(dados.versiculos, new Date(Number(ano), Number(mes) - 1, Number(dia))).code, `${ano}-${mes}-${dia}`);
  }
  const lista = JSON.parse(arquivos.get('versiculo-do-dia/versiculos.json'));
  assert.deepEqual(lista.map(([codigo]) => codigo), dados.versiculos.map(({ code }) => code));

  // O paginas.js escolhe o de hoje sozinho, também depois que a lista do ano acabar.
  for (const data of [new Date(2026, 11, 29), new Date(2027, 5, 1), new Date(2031, 1, 28)]) {
    const mostrado = [];
    const no = () => ({ dataset: {}, style: {}, classList: { add() {} }, append(...itens) { mostrado.push(...itens); }, prepend() {}, replaceChildren(...itens) { mostrado.push(...itens); }, addEventListener() {}, setAttribute() {}, set textContent(texto) { mostrado.push(texto); } });
    const lugar = Object.assign(no(), { dataset: { versiculos: './versiculos.json' } });
    const contexto = vm.createContext({
      Date: class extends Date { constructor(...partes) { super(...(partes.length ? partes : [data])); } },
      document: { getElementById: () => lugar, querySelector: () => null, querySelectorAll: () => [], createElement: no, body: no() },
      window: {}, navigator: {}, location: { origin: '', pathname: '' }, setTimeout, clearTimeout,
      fetch: async () => ({ ok: true, json: async () => lista }),
    });
    vm.runInContext(read('paginas.js'), contexto);
    await new Promise((resolve) => { setTimeout(resolve, 5); });
    assert.ok(mostrado.includes(pickDailyVerse(dados.versiculos, data).reference), data.toDateString());
  }
});

/* ---------- Visual, servidor local e service worker ---------- */

test('visual das páginas: tema claro e escuro, papel e nada buscado de fora', () => {
  const css = read('paginas.css');
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /@media print/);
  assert.match(css, /var\(--reading-scale, 1\)/);
  assert.doesNotMatch(css + read('paginas.js'), /https?:\/\/|@import|innerHTML/);
  for (const [path, texto] of paginas) {
    // Fora os créditos das fotos (links de texto), a página só usa arquivos do próprio site.
    for (const [, endereco] of texto.matchAll(/<(?:img|script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)) assert.ok(endereco.startsWith(site), `${path}: ${endereco}`);
  }
});

test('servidor local: abre as páginas e nega o que não é delas', () => {
  const status = (url) => checkRequest({ method: 'GET', url, headers: { host: 'localhost:4173' } }, 4173);
  for (const url of ['/livros/', '/livros/1-samuel.html', '/versiculos/gratidao.html', '/passagens/joao-3-16.html', '/planos/biblia-em-1-ano.html', '/palavras/', '/versiculo-do-dia/', '/sobre/', '/versiculo-do-dia/versiculos.json', '/paginas.css', '/paginas.js', '/sitemap.xml']) assert.equal(status(url), 200, url);
  for (const url of ['/livros', '/sobre', '/livros/../.env', '/livros/..%2f.env', '/livros/genesis', '/livros/a/b.html', '/tools/paginas/temas.mjs', '/tools/', '/versiculo-do-dia/outro.json', '/outra/']) assert.equal(status(url), 404, url);
});

test('service worker: página para ler abre da rede; sem internet vale a cópia ou, sem cópia, o app', async () => {
  const scope = 'https://exemplo.com/Biblia-viva/';
  const abrir = async (path, { rede, copias = {} }) => {
    const ouvintes = new Map();
    const contexto = vm.createContext({
      self: { location: new URL('sw.js', scope), registration: { scope }, clients: {}, addEventListener: (nome, funcao) => ouvintes.set(nome, funcao) },
      URL, Date, Math, Promise,
      // O limite de 4 s passa na hora: é como uma rede lenta.
      setTimeout: (funcao) => setTimeout(funcao, 1), clearTimeout,
      Response: { redirect: (url, code) => ({ url, code }) },
      caches: { open: async () => ({ match: async (pedido) => copias[typeof pedido === 'string' ? pedido : pedido.url.slice(scope.length)], put: async () => {} }) },
      fetch: rede,
    });
    vm.runInContext(read('sw.js'), contexto);
    let resposta;
    ouvintes.get('fetch')({ request: { method: 'GET', mode: 'navigate', url: new URL(path, scope).href }, respondWith: (valor) => { resposta = valor; }, waitUntil() {} });
    return resposta;
  };
  const semRede = async () => { throw new Error('sem rede'); };
  const pagina = { ok: true, type: 'basic', nome: 'da rede', clone() { return this; } };
  assert.equal((await abrir('livros/rute.html', { rede: async () => pagina })).nome, 'da rede');
  // Rede lenta: espera a página, em vez de abrir outra coisa no lugar.
  assert.equal((await abrir('livros/rute.html', { rede: () => new Promise((resolve) => { setTimeout(() => resolve(pagina), 30); }) })).nome, 'da rede');
  assert.equal((await abrir('livros/rute.html', { rede: semRede, copias: { 'livros/rute.html': { nome: 'cópia' }, './': { nome: 'app' } } })).nome, 'cópia');
  assert.deepEqual({ ...(await abrir('livros/rute.html', { rede: semRede, copias: { './': { nome: 'app' } } })) }, { url: scope, code: 302 });
  assert.deepEqual({ ...(await abrir('devocional/', { rede: semRede, copias: { './': { nome: 'app' } } })) }, { url: scope, code: 302 });
  // O próprio app continua abrindo sem internet, com qualquer parâmetro.
  for (const path of ['', 'index.html', '?versiculo=JHN.3.16']) assert.equal((await abrir(path, { rede: semRede, copias: { './': { nome: 'app' } } })).nome, 'app', path);
});
