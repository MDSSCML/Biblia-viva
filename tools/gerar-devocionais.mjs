// Gera data/devocionais.json (os devocionais, com os versículos exatos da BPM), as páginas de devocional/ (para o
// link enviado mostrar a foto e o título) e assets/fotos/LEIA-ME.md (de quem é cada foto).
// Os textos estão em tools/devocionais.mjs e as fotos em tools/fotos.mjs.
//
// Uso (na pasta do projeto):  node tools/gerar-devocionais.mjs
//
// O gerador para com um aviso quando algo está errado: passagem que não existe, texto fora do tamanho, sinal ou
// palavra que não entra, foto que falta, endereço repetido.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readBpmCorpus } from '../test/usfx-corpus.mjs';
import { DEVOCIONAIS, SITUACOES } from './devocionais.mjs';
import { FOTOS, LICENCAS, REGISTROS } from './fotos.mjs';

const root = new URL('../', import.meta.url);

/** Tamanho de cada parte, em palavras: a leitura fica entre 3 e 4 minutos. */
const LIMITES = { texto: [300, 460], direcao: [25, 60], oracao: [35, 70], trecho: [40, 160] };
/** Letras da frase que vai para a página "Hoje": cabe em duas linhas no celular. */
const MAX_DIRECAO_CURTA = 46;
/** Palavras por minuto numa leitura calma. */
const PALAVRAS_POR_MINUTO = 200;
/** Sinais que atrapalham a leitura em voz alta e não fazem parte do jeito destes textos. */
const SINAIS = /[—–;…]|\.\.\./;
/** Nenhum devocional manda a pessoa procurar serviço, site ou telefone: a direção nasce da própria história. */
const DE_FORA = /m[ée]dic|psic[óo]log|psiqui|terap|hospital|profission|cl[íi]nic|procure ajuda|telefone|disque|https?:|www\.|\.org|\.com/i;

const xml = readFileSync(new URL('corpus/por-bpm.usfx.xml', root), 'utf8');
// Nome do livro como o app mostra (o mesmo <toc level="2"> que o app lê).
const names = new Map([...xml.matchAll(/<book id="([^"]+)">[\s\S]*?<toc level="2">([^<]+)<\/toc>/g)]
  .map((match) => [match[1], match[2].trim()]));
const corpus = readBpmCorpus(xml);
const order = [...corpus.keys()];
/** Os livros antes de Mateus são do Antigo Testamento. */
const novoTestamento = order.indexOf('MAT');
/** Endereço do site publicado, o mesmo da página inicial. */
const site = /<meta property="og:url" content="([^"]+)">/.exec(readFileSync(new URL('index.html', root), 'utf8'))[1];

const palavras = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const html = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Todos os arquivos do projeto terminam as linhas do mesmo jeito (CRLF). */
const grava = (path, text) => writeFileSync(new URL(path, root), text.replace(/\r?\n/g, '\r\n'));

/** Confere um devocional e monta o registro com os versículos da BPM. */
function montar(item) {
  const { id, situacao, titulo, passagem: [bookId, chapter, start, end], mostra, foto, fotoOracao, texto, direcao, direcaoCurta, oracao } = item;
  const falha = (motivo) => { throw new Error(`${id}: ${motivo}`); };
  if (!/^[a-z]+(-[a-z]+)*$/.test(id) || id.length > 40) falha('o endereço só pode ter letras minúsculas sem acento e hífen.');
  if (!SITUACOES.some(([situation]) => situation === situacao)) falha(`situação desconhecida (${situacao}).`);

  const verses = corpus.get(bookId)?.get(chapter) ?? [];
  const passage = verses.filter(({ number }) => number >= start && number <= end);
  if (passage.length !== end - start + 1 || passage.some(({ text }) => !text)) falha('a passagem não existe inteira na BPM.');
  const inside = mostra.every(([from, to], index) => from >= start && to <= end && from <= to && (index === 0 || from > mostra[index - 1][1]));
  if (!inside) falha('o trecho mostrado precisa estar dentro da passagem e em ordem.');
  const shown = passage.filter(({ number }) => mostra.some(([from, to]) => number >= from && number <= to));

  const partes = { texto, direcao, oracao, trecho: shown.map(({ text }) => text) };
  for (const [parte, [min, max]] of Object.entries(LIMITES)) {
    const total = palavras(partes[parte].join(' '));
    if (total < min || total > max) falha(`${parte} com ${total} palavras (de ${min} a ${max}).`);
  }
  if (direcaoCurta.length > MAX_DIRECAO_CURTA) falha(`a direção curta tem ${direcaoCurta.length} letras (o limite é ${MAX_DIRECAO_CURTA}).`);
  if (oracao.length < 4 || oracao.length > 6 || !/Amém\.$/.test(oracao.at(-1))) falha('a oração tem de 4 a 6 linhas e termina em "Amém."');
  for (const text of [titulo, direcaoCurta, ...texto, ...direcao, ...oracao]) {
    if (SINAIS.test(text)) falha(`sinal que não entra: "${text.slice(0, 60)}"`);
    if (DE_FORA.test(text)) falha(`frase de fora: "${text.slice(0, 60)}"`);
    if (/\s{2,}|^\s|\s$/.test(text)) falha(`espaço sobrando: "${text.slice(0, 60)}"`);
  }
  for (const text of [...texto, ...direcao, ...oracao]) if (!/[.?!]$/.test(text)) falha(`parágrafo sem ponto: "${text.slice(-40)}"`);
  for (const [name, folders] of [[foto, ['', 'mini/']], [fotoOracao, ['']]]) {
    if (!FOTOS[name]) falha(`foto sem registro em tools/fotos.mjs (${name}).`);
    for (const folder of folders) if (!existsSync(new URL(`assets/fotos/${folder}${name}.webp`, root))) falha(`falta assets/fotos/${folder}${name}.webp`);
  }
  if (!existsSync(new URL(`assets/fotos/link/${foto}.jpg`, root))) falha(`falta assets/fotos/link/${foto}.jpg`);

  const bookName = names.get(bookId);
  const whole = start === 1 && end === verses.at(-1).number;
  const total = palavras([...partes.trecho, ...texto, ...direcao, ...oracao].join(' '));
  return {
    id,
    situation: situacao,
    title: titulo,
    reference: `${bookName} ${chapter}${whole ? '' : `:${start}–${end}`}`,
    bookId,
    bookName,
    testament: order.indexOf(bookId) < novoTestamento ? 'at' : 'nt',
    chapter,
    start,
    end,
    shown: mostra,
    minutes: Math.ceil(total / PALAVRAS_POR_MINUTO),
    photo: foto,
    prayerPhoto: fotoOracao,
    passage: passage.map(({ number, text }) => ({ number, text })),
    text: texto,
    step: direcao,
    stepShort: direcaoCurta,
    prayer: oracao,
  };
}

const items = DEVOCIONAIS.map(montar);
for (const campo of ['id', 'title']) {
  if (new Set(items.map((item) => item[campo])).size !== items.length) throw new Error(`Há devocional com ${campo} repetido.`);
}
for (const [id, name] of SITUACOES) if (!items.some((item) => item.situation === id)) throw new Error(`Nenhum devocional para "${name}".`);
// Ordem da lista "Pela Bíblia": a mesma dos livros, capítulos e versículos.
const inOrder = [...items].sort((a, b) => order.indexOf(a.bookId) - order.indexOf(b.bookId) || a.chapter - b.chapter || a.start - b.start);

const photos = Object.fromEntries(Object.entries(FOTOS).map(([name, [shows, author, license, url]]) => {
  if (!(license in LICENCAS)) throw new Error(`Licença desconhecida na foto ${name}: ${license}`);
  return [name, { shows, author, license, licenseUrl: LICENCAS[license], url }];
}));

mkdirSync(new URL('data/', root), { recursive: true });
// Um registro por linha: arquivo menor, e cada mudança aparece sozinha no git.
const linhas = (list) => list.map((value) => `    ${JSON.stringify(value)}`).join(',\n');
grava('data/devocionais.json', `{
  "version": 1,
  "situations": [
${linhas(SITUACOES.map(([id, name]) => ({ id, name })))}
  ],
  "photos": {
${Object.entries(photos).map(([name, photo]) => `    ${JSON.stringify(name)}: ${JSON.stringify(photo)}`).join(',\n')}
  },
  "items": [
${linhas(inOrder)}
  ]
}
`);

/** Página do link: o WhatsApp lê a foto e o título daqui; quem toca vai direto para o devocional no app. */
function pagina({ id, title, reference, situation, text, photo }) {
  const address = `${site}devocional/${id}.html`;
  const name = SITUACOES.find(([key]) => key === situation)[1];
  const description = `${name}. ${text[0]}`;
  const [shows, author, license] = FOTOS[photo];
  const credit = `Foto: ${author ?? 'acervo Budgie Backgrounds'} (${license}${/^CC BY/.test(license) ? ', com corte' : ''})`;
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <!-- Gerada por tools/gerar-devocionais.mjs. Serve para a prévia do link; o texto inteiro abre no app. -->
    <title>${html(title)} · Bíblia Viva</title>
    <meta name="description" content="${html(description)}">
    <meta name="theme-color" content="#294b3b">
    <link rel="canonical" href="${address}">
    <meta property="og:type" content="article">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:site_name" content="Bíblia Viva">
    <meta property="og:title" content="${html(title)}">
    <meta property="og:description" content="${html(description)}">
    <meta property="og:url" content="${address}">
    <meta property="og:image" content="${site}assets/fotos/link/${photo}.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${html(`${shows}. ${credit}`)}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" type="image/png" sizes="32x32" href="../assets/icons/favicon-32.png">
    <script>location.replace('../?devocional=${id}');</script>
    <style>
      body { display: grid; min-height: 100vh; box-sizing: border-box; margin: 0; padding: 32px 24px; place-content: center; background: #294b3b; color: #fffefa; font-family: Georgia, "Times New Roman", serif; text-align: center; }
      h1 { margin: 0 0 8px; font-size: 34px; font-weight: 400; line-height: 1.2; }
      p { max-width: 520px; margin: 0 auto 22px; font-size: 19px; line-height: 1.6; }
      a { color: #fffefa; font-size: 19px; }
      small { display: block; margin-top: 36px; font-size: 14px; }
    </style>
  </head>
  <body>
    <main>
      <h1>${html(title)}</h1>
      <p>${html(reference)}</p>
      <p>${html(text[0])}</p>
      <a href="../?devocional=${id}">Ler o devocional</a>
      <small>${html(credit)}</small>
    </main>
  </body>
</html>
`;
}

mkdirSync(new URL('devocional/', root), { recursive: true });
// Devocional que saiu ou mudou de endereço não deixa página velha para trás.
for (const file of readdirSync(new URL('devocional/', root))) {
  if (!items.some(({ id }) => file === `${id}.html`)) rmSync(new URL(`devocional/${file}`, root));
}
for (const item of items) grava(`devocional/${item.id}.html`, pagina(item));

// Créditos das fotos, para quem abrir a pasta.
const usos = (name) => [
  ...items.filter(({ photo }) => photo === name).map(({ title }) => `abre "${title}"`),
  ...items.filter(({ prayerPhoto }) => prayerPhoto === name).map(({ title }) => `oração de "${title}"`),
].join(', ');
grava('assets/fotos/LEIA-ME.md', `# Fotos do app

Arquivo gerado por \`tools/gerar-devocionais.mjs\` a partir de \`tools/fotos.mjs\`. Todas as fotos são livres para usar, mudar e publicar. Cada licença foi conferida no registro do acervo indicado.

- \`<nome>.webp\`: 1200 × 800, para a tela inteira. O aparelho baixa e guarda quando ela aparece pela primeira vez.
- \`mini/<nome>.webp\`: 480 × 320, para os cartões. Vem na instalação e fica no lugar da grande quando não há internet.
- \`link/<nome>.jpg\`: 1200 × 630, para a prévia do link enviado.

As fotos foram cortadas e diminuídas. A da plantação teve a cor suavizada. A do rio Nilo é CC BY-SA 4.0: o crédito dela aparece no fim do devocional, e as cópias mudadas daqui seguem a mesma licença.

| Foto | O que mostra | Autor | Licença | Endereço | Registro da licença | Onde aparece |
| --- | --- | --- | --- | --- | --- | --- |
${Object.entries(FOTOS).map(([name, [shows, author, license, url, record]]) => {
    const link = LICENCAS[license] ? `[${license}](${LICENCAS[license]})` : license;
    return `| \`${name}\` | ${shows} | ${author ?? 'não identificado'} | ${link} | [foto](${url}) | [${record}](${REGISTROS[record]}) | ${usos(name)} |`;
  }).join('\n')}
`);

console.log(`${items.length} devocionais em data/devocionais.json, ${items.length} páginas em devocional/ e os créditos em assets/fotos/LEIA-ME.md`);
