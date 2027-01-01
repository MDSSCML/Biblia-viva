// Monta todas as páginas que o Google lê e o mapa do site, a partir dos textos do app e dos de tools/paginas/.
// Só devolve texto: quem grava é tools/gerar-paginas.mjs, e o teste (test/paginas.test.mjs) compara com os arquivos.
import { readFileSync, readdirSync } from 'node:fs';
import { DIA_LIVRE, arquivoDaFolha, diaDoMes, medidasDaLista, montarFolha, periodoPorExtenso, versoesDaFolha } from '../../folhas/folha.mjs';
import { LETRAS, lerLetra } from '../../folhas/pdf.mjs';
import { readBpmCorpus } from '../../test/usfx-corpus.mjs';
import { INTRO_GROUPS, countBookWords, introRangeLabel, introReadingTime, readBookIntros, splitIntroText } from '../../src/book-intros.mjs';
import { emotions } from '../../src/emotions.mjs';
import { GLOSSARY_ENTRIES, glossaryEquivalences } from '../../src/glossary.mjs';
import { pickDailyVerse } from '../../src/notify.mjs';
import { PLAN_PAGES, YEAR_PLAN_ID, addDays, planCalendar } from '../../src/plans.mjs';
import { FOTOS } from '../fotos.mjs';
import { DEVOCIONAIS_BUSCA } from './devocionais.mjs';
import { EXPLICACOES } from './explicacoes.mjs';
import { INDICES } from './indices.mjs';
import { FOTO_DO_GRUPO, LIVROS } from './livros.mjs';
import { convite, html, linha, oracao, pagina, paragrafos, PARTES } from './modelo.mjs';
import { PALAVRAS } from './palavras.mjs';
import { PASSAGENS } from './passagens.mjs';
import { PLANOS } from './planos.mjs';
import { CRIADOR, EMAIL, LINK_CONTATO, SOBRE } from './sobre.mjs';
import { GRUPOS_DE_TEMAS, TEMAS } from './temas.mjs';

/** Tamanho do título e da descrição no Google, em letras: mais do que isso, ele corta. */
export const LIMITES = { busca: [20, 50], descricao: [110, 160] };
/** Páginas publicadas antes de este gerador existir (as dos devocionais, em 28/12/2026). */
const PRIMEIRA_DATA = { devocional: '2026-12-28' };
/** Versículos conhecidos que, na BPM, são o meio de uma frase. */
const CITADOS_SOZINHOS = new Set(['ROM.3.23', 'ROM.10.9', 'EPH.2.8-9']);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const dois = (n) => String(n).padStart(2, '0');
const maiuscula = (text) => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
const minuscula = (text) => text.charAt(0).toLocaleLowerCase('pt-BR') + text.slice(1);
const milhar = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const juntar = (lista) => (lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`);
const semAcento = (text) => text.normalize('NFD').replace(/\p{M}/gu, '');

/**
 * Deixa as aspas em pares num trecho tirado do meio de uma fala. Não muda nenhuma palavra.
 * - A BPM repete a aspa de abertura a cada parágrafo da mesma fala (os Dez Mandamentos têm uma por mandamento): só a
 *   primeira fica.
 * - No trecho cortado pode sobrar uma de um lado só. A que sobra no fim sai; a que fecha no meio ("a respeito de
 *   vocês”, diz o SENHOR") ganha a de abertura no começo; a que abre e não fecha ganha a do fim.
 * @param {string[]} pedacos Textos dos versículos, em ordem.
 * @returns {string[]} Os mesmos textos, com as aspas em pares.
 */
export function acertaAspas(pedacos) {
  const PARES = { '”': '“', '’': '‘' };
  const abertas = []; // da de fora para a de dentro
  let noComeco = '';
  const textos = pedacos.map(aspasCurvas).map((text, indice, todos) => [...text].map((letra, posicao, letras) => {
    if (letra === '“' || letra === '‘') {
      // Já estava aberta: é só o começo de outro parágrafo da mesma fala.
      if (posicao === 0 && abertas.includes(letra)) return '';
      abertas.push(letra);
      return letra;
    }
    // Apóstrofo no meio de uma palavra ("d’água") não é aspas.
    if (!PARES[letra] || (letra === '’' && /\p{L}/u.test(letras[posicao + 1] ?? ''))) return letra;
    const onde = abertas.lastIndexOf(PARES[letra]);
    if (onde >= 0) {
      abertas.splice(onde);
      return letra;
    }
    // Fecha uma fala que começou antes do trecho.
    const resto = letras.slice(posicao + 1).join('') + todos.slice(indice + 1).join('');
    if (!/\p{L}/u.test(resto)) return '';
    noComeco = PARES[letra] + noComeco;
    return letra;
  }).join(''));
  if (abertas.length) {
    // A fala continua depois do trecho: saem as aspas do começo ou entram as que faltam no fim.
    const primeiras = abertas.join('');
    if (textos[0].startsWith(primeiras) && textos.join('').replace(/[^“‘]/g, '') === primeiras) textos[0] = textos[0].slice(primeiras.length);
    else textos[textos.length - 1] += abertas.reverse().map((letra) => (letra === '“' ? '”' : '’')).join('');
  }
  textos[0] = noComeco + textos[0];
  return textos;
}

/** Aspas retas e viradas da BPM no desenho certo: 'Assim diz' vira ‘Assim diz’, e “Eu sou o Alfa, “ diz fecha a fala. */
const aspasCurvas = (text) => text
  .replace(/ “(?= )/g, '”')
  .replace(/(^|[\s“‘(])'/g, '$1‘')
  .replace(/'(?!\p{L})/gu, '’');

/**
 * Lê os dados do projeto uma vez só.
 * @param {URL} root Pasta do projeto, terminada em barra.
 * @returns {object} Tudo o que as páginas usam.
 */
export function lerDados(root) {
  const texto = (path) => readFileSync(new URL(path, root), 'utf8').replace(/^\uFEFF/, '');
  const xml = texto('corpus/por-bpm.usfx.xml');
  const nomes = new Map([...xml.matchAll(/<book id="([^"]+)">[\s\S]*?<toc level="2">([^<]+)<\/toc>/g)].map((m) => [m[1], m[2].trim()]));
  const corpus = readBpmCorpus(xml);
  const livros = [...corpus].map(([id, capitulos]) => ({
    id, name: nomes.get(id), chapters: [...capitulos].map(([chapter, verses]) => ({ chapter, verses })),
  }));
  return {
    site: /<meta property="og:url" content="([^"]+)">/.exec(texto('index.html'))[1],
    corpus,
    nomes,
    livros,
    introducoes: readBookIntros(JSON.parse(texto('data/introducoes.json'))),
    devocionais: JSON.parse(texto('data/devocionais.json')),
    planos: JSON.parse(texto('data/planos.json')).plans,
    versiculos: JSON.parse(texto('data/versiculos-notificacao.json')),
    letrasDaFolha: Object.fromEntries(Object.entries(LETRAS).map(([apelido, nome]) => [apelido, lerLetra(new Uint8Array(readFileSync(new URL(`folhas/${apelido}.ttf`, root))), nome)])),
    miniaturas: new Set(readdirSync(new URL('folhas/mini/', root))),
  };
}

/**
 * Monta o site.
 * @param {ReturnType<typeof lerDados>} dados Dados do projeto.
 * @param {{hoje: string, calendario?: string, atual: (path: string) => (Uint8Array|null)}} opcoes
 *   hoje: AAAA-MM-DD; calendario: o dia que decide o ano dos planos (por padrão, hoje); atual: lê o arquivo que já
 *   existe (para a data só mudar quando o conteúdo muda).
 * @returns {{arquivos: Map<string, string|Uint8Array>, enderecos: Array<{caminho: string, alterada: string|null}>}}
 *   Páginas, em texto, e folhas em PDF, em bytes.
 */
export function montarSite(dados, { hoje, calendario = hoje, atual }) {
  const { site, corpus, nomes, livros, introducoes, devocionais, planos, versiculos, letrasDaFolha, miniaturas } = dados;
  const emTexto = new TextDecoder();
  const prontos = new Map(versiculos.map((item) => [item.code, item]));
  const arquivos = new Map();
  const enderecos = [{ caminho: '', alterada: null }];

  /* ---------- Bíblia ---------- */

  /** Versículos de um trecho; para com um aviso se algum não existir. */
  function trecho(livro, capitulo, inicio, fim = inicio) {
    const achados = (corpus.get(livro)?.get(capitulo) ?? []).filter(({ number }) => number >= inicio && number <= fim);
    if (achados.length !== fim - inicio + 1) throw new Error(`Trecho que não existe na BPM: ${livro}.${capitulo}.${inicio}-${fim}`);
    const textos = acertaAspas(achados.map(({ text }) => text));
    return achados.map(({ number }, index) => ({ number, text: textos[index] }));
  }
  /** "PHP.4.6-7" em partes. */
  function lerRef(ref) {
    const partes = /^([1-3A-Z][A-Z0-9]{2})\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(ref);
    if (!partes) throw new Error(`Referência inválida: ${ref}`);
    const [, livro, capitulo, inicio, fim] = partes;
    return { livro, capitulo: Number(capitulo), inicio: Number(inicio), fim: Number(fim ?? inicio) };
  }
  const referencia = ({ livro, capitulo, inicio, fim }) => `${nomes.get(livro)} ${corpus.get(livro).size === 1 ? '' : `${capitulo}:`}${inicio}${fim > inicio ? `–${fim}` : ''}`;
  /** "João 3", "Salmo 91" (um salmo só é "Salmo") e "Judas" (o livro tem um capítulo só). */
  const capituloPorExtenso = ({ livro, capitulo }) => (corpus.get(livro).size === 1 ? nomes.get(livro) : `${livro === 'PSA' ? 'Salmo' : nomes.get(livro)} ${capitulo}`);
  /** O capítulo no meio de uma frase: "Ler o Salmo 91", "Ler João 3". */
  const oCapitulo = (partes) => `${partes.livro === 'PSA' ? 'o ' : ''}${capituloPorExtenso(partes)}`;
  /** Referências que vêm prontas do app: um salmo inteiro é "Salmo 103", e não "Salmos 103". */
  const umSalmo = (texto) => texto.replace(/\bSalmos (?=\d+(?![\d:–]| a \d))/g, 'Salmo ');
  /** Endereço que abre o aplicativo no versículo. */
  const noApp = ({ livro, capitulo, inicio }) => `../?versiculo=${livro}.${capitulo}.${inicio}`;
  const linkApp = (href, texto) => `<a href="${html(href)}" rel="nofollow">${html(texto)}</a>`;
  /** Põe link nas referências citadas no meio de um texto ("Romanos 4:1-5"). */
  const comLinks = (texto) => splitIntroText(texto, livros).map((pedaco) => (pedaco.type === 'ref'
    ? linkApp(noApp({ livro: pedaco.bookId, capitulo: pedaco.chapter, inicio: pedaco.verse }), pedaco.text)
    : html(pedaco.text))).join('');
  /** Versículos com o número na frente, um por linha. */
  const versos = (lista) => lista.map(({ number, text }) => `<p><span class="n">${number}</span> ${html(text)}</p>`).join('\n              ');

  /* ---------- Páginas ---------- */

  /** Guarda a página: mantém as datas quando nada mudou, e troca só a data de alteração quando mudou. */
  function guardar(caminho, monta) {
    const arquivo = caminho.endsWith('/') ? `${caminho}index.html` : caminho;
    const bytes = atual(arquivo);
    const antiga = bytes && emTexto.decode(bytes).replace(/\r\n/g, '\n');
    const lida = (campo) => new RegExp(`"${campo}":"(\\d{4}-\\d{2}-\\d{2})"`).exec(antiga ?? '')?.[1];
    const publicada = lida('datePublished') ?? PRIMEIRA_DATA[caminho.split('/')[0]] ?? hoje;
    let datas = { publicada: arquivo.endsWith('index.html') && !antiga ? hoje : publicada, alterada: lida('dateModified') ?? hoje };
    let texto = monta(datas);
    if (miolo(texto) !== miolo(antiga)) {
      datas = { ...datas, alterada: hoje };
      texto = monta(datas);
    }
    arquivos.set(arquivo, texto);
    enderecos.push({ caminho, alterada: datas.alterada });
  }

  /** Guarda uma folha em PDF. A data da última mudança fica na ficha do próprio arquivo e só muda junto com a folha. */
  function guardarFolha(caminho, monta) {
    const antiga = atual(caminho);
    const lida = antiga && /\/ModDate \(D:(\d{4})(\d{2})(\d{2})\)/.exec(new TextDecoder('latin1').decode(antiga));
    let data = lida ? lida.slice(1).join('-') : hoje;
    let folha = monta(data);
    if (antiga && (folha.length !== antiga.length || folha.some((byte, i) => byte !== antiga[i]))) {
      data = hoje;
      folha = monta(data);
    }
    arquivos.set(caminho, folha);
    enderecos.push({ caminho, alterada: data });
  }

  /* ---------- Ano das datas ---------- */

  /** As datas de cada plano que valem hoje; null para os que começam em qualquer dia. */
  const datasDe = new Map(planos.map((item) => [item.id, planCalendar(item, calendario)]));
  /** {ano} no título da busca, na descrição e nos dados para buscadores: só o número. */
  const comAno = (texto, id) => texto.replaceAll('{ano}', datasDe.get(id)?.year);
  /** {ano} no corpo da página: com uma marca que diz até quando ele vale. Passado o dia, folhas/ano.mjs põe o novo. */
  const anoMarcado = (id) => `<span data-ano="${id}" data-ate="${datasDe.get(id).until}">${datasDe.get(id).year}</span>`;
  const htmlComAno = (texto, id) => html(texto).replaceAll('{ano}', () => anoMarcado(id));

  const temas = new Map(TEMAS.map((tema) => [tema.id, tema]));
  const passagens = new Map(PASSAGENS.map((item) => [item.id, item]));
  const devocional = new Map(devocionais.items.map((item) => [item.id, item]));
  const plano = new Map(planos.map((item) => [item.id, item]));
  const situacao = (item) => devocionais.situations.find(({ id }) => id === item.situation).name;
  const quantos = (tema) => (tema.versiculos ?? tema.blocos.flatMap(([, itens]) => itens)).length;
  const achar = (mapa, id, tipo) => mapa.get(id) ?? (() => { throw new Error(`${tipo} que não existe: ${id}`); })();
  const tempoDoPlano = (item) => `${item.days.length} dias, uns ${item.minutesPerDay} minutos por dia`;

  /** Uma linha de lista: link e uma explicação curta. */
  const itemLista = (href, nome, texto = '') => `<li><a href="${html(href)}">${html(nome)}</a>${texto ? `<span>${html(texto)}</span>` : ''}</li>`;
  /** A linha de um plano: o nome pode ter o ano. */
  const itemPlano = (id, texto) => `<li><a href="../planos/${PLANOS[id].id}.html">${htmlComAno(PLANOS[id].titulo, id)}</a><span>${html(texto)}</span></li>`;
  const lista = (itens) => `<ul class="lista">
              ${itens.join('\n              ')}
            </ul>`;

  /** "Leia também": as páginas mais próximas desta. */
  function veja({ passagens: p = [], temas: t = [], devocionais: d = [], planos: l = [] }, extra = []) {
    const itens = [
      ...extra,
      ...d.map((id) => { const item = achar(devocional, id, 'Devocional'); return itemLista(`../devocional/${id}.html`, item.title, `Devocional: “${situacao(item)}”`); }),
      ...p.map((id) => itemLista(`../passagens/${id}.html`, achar(passagens, id, 'Passagem').titulo)),
      ...t.map((id) => { const tema = achar(temas, id, 'Tema'); return itemLista(`../versiculos/${id}.html`, tema.titulo, `${quantos(tema)} versículos`); }),
      ...l.map((id) => itemPlano(id, tempoDoPlano(achar(plano, id, 'Plano')))),
    ];
    return linha({ margem: '<h2>Leia também</h2>', texto: lista(itens), classe: 'veja' });
  }

  /** Perguntas e respostas, com a pergunta na margem. */
  const perguntas = (titulo, itens) => [
    `        <h2 class="bloco">${html(titulo)}</h2>`,
    ...itens.map(([pergunta, resposta]) => linha({ margem: `<h3>${html(pergunta)}</h3>`, texto: `<p>${comLinks(resposta)}</p>` })),
  ];

  /** Explicação de um versículo numa página de tema: a da página, a de explicacoes.mjs ou a do app. */
  function explicacao(ref, por) {
    if (por) return por;
    const base = ref.replace(/-\d+$/, '');
    const doApp = prontos.get(base);
    const achada = EXPLICACOES[ref] ?? EXPLICACOES[base] ?? (doApp && [doApp.context, doApp.word]);
    if (!achada) throw new Error(`Versículo sem explicação: ${ref}`);
    return achada;
  }

  /** Um versículo da página de tema: referência e cena na margem, texto e explicação ao lado. */
  function versiculoDoTema(item) {
    const ref = item.ref ?? item;
    let partes = lerRef(ref);
    const [cena, palavra] = explicacao(ref, item.por);
    // Quando o app já tem o versículo, vale o trecho de lá, que vai até o fim da frase ("Salmos 103:2–5").
    const doApp = !item.por && !EXPLICACOES[ref] && prontos.get(ref);
    if (doApp) {
      const fim = /–(\d+)$/.exec(doApp.reference);
      partes = { ...partes, fim: fim ? Number(fim[1]) : partes.inicio };
    }
    let texto = trecho(partes.livro, partes.capitulo, partes.inicio, partes.fim).map(({ text }) => text).join(' ');
    // Frase inteira: não começa no meio nem termina em vírgula. As três que todo mundo cita sozinhas passam.
    if (CITADOS_SOZINHOS.has(ref)) texto = texto.replace(/[,;:]$/, '');
    else if (/^\p{Ll}/u.test(texto.replace(/^[“‘]/, '')) || /[,;:][”’]?$/.test(texto)) pelaMetade.push(`${ref}: ${texto}`);
    return linha({
      classe: 'versiculo',
      margem: `<h2>${html(referencia(partes))}</h2><p>${html(cena)}</p>`,
      texto: `<blockquote class="biblia">${html(texto)}</blockquote>
            <p>${html(palavra)}</p>
            <p class="acoes">${linkApp(noApp(partes), `Ler ${oCapitulo(partes)} no aplicativo`)}</p>`,
    });
  }

  /** Versículos que não formam uma frase inteira: o gerador para e mostra a lista. */
  const pelaMetade = [];
  const conviteDoTema = { texto: 'No aplicativo você escolhe como está hoje e recebe um versículo, uma palavra e uma oração. É grátis, sem anúncio e sem cadastro.' };

  for (const tema of TEMAS) {
    const corpo = [linha({ classe: 'abertura', margem: `<p>${quantos(tema)} versículos</p>`, texto: paragrafos(tema.abertura.map(comLinks)) })];
    if (tema.blocos) {
      for (const [titulo, itens] of tema.blocos) {
        corpo.push(linha({
          margem: `<h2>${html(titulo)}</h2>`,
          texto: `<ul class="curtos">
              ${itens.map(([ref, nota]) => {
                const partes = lerRef(ref);
                const texto = trecho(partes.livro, partes.capitulo, partes.inicio)[0].text;
                if ([...texto].length > 90) throw new Error(`Versículo longo demais para a página de curtos: ${ref}`);
                return `<li class="versiculo"><blockquote class="biblia">${html(texto)}</blockquote><p><cite>${html(referencia(partes))}</cite> ${html(nota)}</p><p class="acoes">${linkApp(noApp(partes), 'Ler no aplicativo')}</p></li>`;
              }).join('\n              ')}
            </ul>`,
        }));
      }
    } else {
      corpo.push(...tema.versiculos.map(versiculoDoTema));
    }
    const doApp = tema.emocao && emotions.find(({ id }) => id === tema.emocao).prayers.slice(0, 2);
    if (doApp) corpo.push(oracao('Duas orações', doApp));
    else if (tema.oracao) corpo.push(oracao('Oração', [tema.oracao]));
    corpo.push(veja(tema.veja), convite(conviteDoTema));
    guardar(`versiculos/${tema.id}.html`, (datas) => pagina({
      ...tema, site, datas, caminho: `versiculos/${tema.id}.html`, trilha: [[INDICES.versiculos.nome, 'versiculos/']], corpo: corpo.join('\n'),
    }));
  }

  if (pelaMetade.length) throw new Error(`Versículos pela metade nas páginas de tema (aumente o trecho):\n- ${pelaMetade.join('\n- ')}`);

  for (const item of PASSAGENS) {
    const [livro, capitulo, inicio, fim] = item.trecho;
    const partes = { livro, capitulo, inicio, fim };
    const inteiro = trecho(livro, capitulo, inicio, fim);
    const capituloInteiro = inicio === 1 && fim === corpus.get(livro).get(capitulo).length;
    const nomeDoTrecho = capituloInteiro ? capituloPorExtenso(partes) : referencia(partes);
    const corpo = [linha({ classe: 'abertura', margem: '', texto: paragrafos(item.abertura.map(comLinks)) })];
    if (item.destaque) {
      const alvo = { ...partes, inicio: item.destaque, fim: item.destaque };
      corpo.push(linha({
        classe: 'versiculo destaque',
        margem: `<h2>${html(referencia(alvo))}</h2>`,
        texto: `<blockquote class="biblia">${html(trecho(livro, capitulo, item.destaque)[0].text)}</blockquote>
            <p class="acoes">${linkApp(noApp(alvo), `Ler ${oCapitulo(partes)} no aplicativo`)}</p>`,
      }));
    }
    corpo.push(linha({
      classe: item.destaque ? '' : 'versiculo',
      margem: `<h2>${item.destaque ? 'O versículo no contexto' : 'Texto completo'}</h2><p>${html(nomeDoTrecho)}</p>`,
      texto: `<div class="biblia versos">
              ${versos(inteiro)}
            </div>${item.destaque ? '' : `
            <p class="acoes">${linkApp(noApp(partes), `Ler e ouvir ${oCapitulo(partes)} no aplicativo`)}</p>`}`,
    }));
    const salmo = livro === 'PSA';
    corpo.push(`        <h2 class="bloco">${html(item.id === 'dez-mandamentos' ? 'Os mandamentos, um por um' : `Explicação ${salmo ? 'do' : 'de'} ${item.nome}`)}</h2>`);
    for (const [quais, titulo, texto] of item.partes) {
      const [de, ate = de] = quais.split('-').map(Number);
      trecho(livro, capitulo, de, ate);
      if (de < inicio || ate > fim) throw new Error(`${item.id}: parte fora do trecho (${quais})`);
      corpo.push(linha({
        margem: `<p>${ate > de ? `Versículos ${de} ${ate === de + 1 ? 'e' : 'a'} ${ate}` : `Versículo ${de}`}</p>`,
        texto: `<h3>${html(titulo)}</h3>
            <p>${comLinks(texto)}</p>`,
      }));
    }
    corpo.push(...perguntas(`Perguntas sobre ${salmo ? 'o ' : ''}${/^Os /.test(item.nome) ? minuscula(item.nome) : item.nome}`, item.perguntas), oracao('Oração', [item.oracao]));
    corpo.push(veja(item.veja, [itemLista(`../livros/${LIVROS[livro][0]}.html`, LIVROS[livro][1], 'Quem escreveu, resumo e contexto')]));
    corpo.push(convite({
      titulo: `Ouça ${oCapitulo(partes)} no aplicativo`,
      texto: 'O aplicativo lê o capítulo em voz alta, explica as palavras difíceis e mostra outras passagens ligadas a cada versículo. É grátis e sem cadastro.',
      botao: `Abrir ${oCapitulo(partes)}`,
      href: noApp(partes),
    }));
    guardar(`passagens/${item.id}.html`, (datas) => pagina({
      ...item, site, datas, caminho: `passagens/${item.id}.html`, trilha: [[INDICES.passagens.nome, 'passagens/']], corpo: corpo.join('\n'),
    }));
  }

  /** Os devocionais de um momento, na ordem em que o app mostra. */
  const doMomento = (id) => devocionais.items.filter((item) => item.situation === id).sort((a, b) => a.round - b.round);
  /** "Leia também" de um devocional: primeiro, os outros do mesmo momento (até dois, a partir do seguinte). */
  const irmaos = (item) => {
    const todos = doMomento(item.situation);
    const aqui = todos.indexOf(item);
    return [...todos.slice(aqui + 1), ...todos.slice(0, aqui)].slice(0, 2).map(({ id }) => id);
  };

  for (const item of devocionais.items) {
    const busca = DEVOCIONAIS_BUSCA[item.id];
    if (!busca) throw new Error(`Devocional sem título para o Google (tools/paginas/devocionais.mjs): ${item.id}`);
    const partes = { livro: item.bookId, capitulo: item.chapter, inicio: item.start, fim: item.end };
    // Cada faixa mostrada é um trecho seguido: as aspas se acertam dentro dela.
    const mostrados = item.shown.flatMap(([de, ate]) => trecho(item.bookId, item.chapter, de, ate));
    const inteira = mostrados.length === item.end - item.start + 1;
    const salmo = item.bookId === 'PSA';
    const corpo = [
      linha({
        margem: `<h2>${html(umSalmo(item.reference))}</h2>${inteira ? '' : `<p>Os versículos principais${salmo ? '' : ' da história'}.</p>`}`,
        texto: `<div class="biblia versos">
              ${versos(mostrados)}
            </div>
            <p class="acoes">${linkApp(noApp(partes), inteira || salmo ? `Ler ${oCapitulo(partes)} no aplicativo` : 'Ler a história inteira no aplicativo')}</p>`,
      }),
      linha({ classe: 'leitura', margem: `<p>${html(situacao(item))}</p>`, texto: paragrafos(item.text.map(html)) }),
      linha({ classe: 'passo', margem: '<h2>Para fazer hoje</h2>', texto: paragrafos(item.step.map(html)) }),
      oracao('Oração', [item.prayer]),
      veja({ ...busca.veja, devocionais: irmaos(item) }, [itemLista(`../livros/${LIVROS[item.bookId][0]}.html`, LIVROS[item.bookId][1], 'Quem escreveu, resumo e contexto')]),
      convite({
        titulo: 'Ouça e guarde este devocional',
        texto: 'No aplicativo você escuta o texto, guarda no coração os que mais ajudaram e leva o passo de hoje para a página inicial. É grátis e sem cadastro.',
        botao: 'Abrir no aplicativo',
        href: `../?devocional=${item.id}`,
      }),
    ];
    guardar(`devocional/${item.id}.html`, (datas) => pagina({
      ...busca,
      site,
      datas,
      nome: item.title,
      titulo: item.title,
      sub: `${umSalmo(item.reference)}, leitura de ${item.minutes} minutos`,
      foto: item.photo,
      caminho: `devocional/${item.id}.html`,
      trilha: [[INDICES.devocional.nome, 'devocional/']],
      corpo: corpo.join('\n'),
    }));
  }

  /* ---------- Livros da Bíblia ---------- */

  const ordem = [...corpus.keys()];
  const novo = ordem.indexOf('MAT');
  /** "Livro de Gênesis" no meio de uma frase: "o livro de Gênesis"; "Carta aos Romanos": "a carta aos Romanos". */
  const comArtigo = (nome) => {
    const curto = nome.replace(/ \(.*\)$/, '');
    if (/^(Carta|Primeira|Segunda|Terceira) /.test(curto)) return `a ${minuscula(curto)}`;
    return /^(Livro|Evangelho) /.test(curto) ? `o ${curto.replace(/^Livro/, 'livro')}` : `o ${curto}`;
  };
  const deArtigo = (nome) => comArtigo(nome).replace(/^o /, 'do ').replace(/^a /, 'da ');

  for (const [indice, id] of ordem.entries()) {
    const [endereco, nome, foto] = LIVROS[id];
    const intro = introducoes.get(id);
    const livro = livros[indice];
    const capitulos = livro.chapters.length;
    const totalVersiculos = livro.chapters.reduce((soma, { verses }) => soma + verses.length, 0);
    const tempo = introReadingTime(countBookWords(livro));
    const curto = nomes.get(id);
    const testamento = indice < novo ? 'Antigo Testamento' : 'Novo Testamento';
    const titulos = [': resumo, quem escreveu e contexto', ': resumo, autor e contexto', ': resumo e contexto'];
    const base = `${nome}${titulos[0]}`.length <= LIMITES.busca[1] || !/carta/i.test(nome) ? nome : curto;
    const busca = titulos.map((fim) => `${base}${fim}`).find((text) => [...text].length <= LIMITES.busca[1]);
    const finais = [`Resumo de ${curto}, quem escreveu, época, contexto e dicas para ler.`, `Resumo de ${curto}, quem escreveu e como ler.`, `Resumo, autor e contexto de ${curto}.`, `Resumo de ${curto}.`];
    const descricao = finais.map((fim) => `${intro.frase} ${fim}`).find((text) => [...text].length <= LIMITES.descricao[1]);
    if (!busca || !descricao) throw new Error(`Livro sem título ou descrição que caiba: ${id}`);
    // "Capítulos 4 e 5", e não "4 a 5", quando são só dois seguidos.
    const faixa = (range) => introRangeLabel(range, capitulos).replace(/ (\d+) a (\d+)$/, (inteiro, de, ate) => (Number(ate) === Number(de) + 1 ? ` ${de} e ${ate}` : inteiro));
    const divisao = intro.sections.map(({ range, title }) => `<li>${linkApp(`../?versiculo=${id}.${range.chapter}.${range.verse ?? 1}`, faixa(range))}<span>${html(title)}</span></li>`);
    const conhecidos = intro.verses.map((ref) => {
      const partes = { livro: id, capitulo: ref.chapter, inicio: ref.verse, fim: ref.endVerse ?? ref.verse };
      // Vai até o fim da frase ("Salmos 103:2–5") quando ela acaba em até três versículos; se não, sai só a vírgula do fim.
      const ultimo = livro.chapters[ref.chapter - 1].verses.length;
      const ate = (fim) => trecho(id, partes.capitulo, partes.inicio, fim).map(({ text }) => text).join(' ');
      const fim = [0, 1, 2, 3].map((mais) => partes.fim + mais).find((qual) => qual <= ultimo && /[.!?…][”’')]*$/.test(ate(qual)));
      partes.fim = fim ?? partes.fim;
      const texto = ate(partes.fim).replace(/[,;:]$/, '');
      return `<blockquote class="biblia">${html(texto)}</blockquote>
            <p class="acoes"><cite>${html(referencia(partes))}</cite> ${linkApp(noApp(partes), 'Ler no aplicativo')}</p>`;
    });
    const doLivro = [
      ...devocionais.items.filter((item) => item.bookId === id).map((item) => itemLista(`../devocional/${item.id}.html`, item.title, `Devocional: ${umSalmo(item.reference)}`)),
      ...PASSAGENS.filter((item) => item.trecho[0] === id).map((item) => itemLista(`../passagens/${item.id}.html`, item.titulo)),
      ...planos.filter((item) => item.id !== 'biblia-1-ano' && item.days.filter(({ readings }) => readings.every((ref) => ref.startsWith(`${id}.`))).length === item.days.length)
        .map((item) => itemLista(`../planos/${PLANOS[item.id].id}.html`, PLANOS[item.id].titulo, tempoDoPlano(item))),
    ];
    const vizinho = (posicao, texto) => {
      const outro = ordem[posicao];
      return outro ? [itemLista(`../livros/${LIVROS[outro][0]}.html`, LIVROS[outro][1], texto)] : [];
    };
    const corpo = [
      linha({
        classe: 'fatos',
        margem: '<h2>Em poucas palavras</h2>',
        texto: `<p>${html(intro.frase)}</p>
            <ul>
              <li>${capitulos === 1 ? '1 capítulo' : `${capitulos} capítulos`} e ${milhar(totalVersiculos)} versículos</li>
              <li>Cerca de ${tempo} de leitura</li>
              <li>${testamento}, ${html(INTRO_GROUPS[intro.grupo])}</li>
            </ul>`,
      }),
      ...[
        [`Quem escreveu ${comArtigo(nome)}?`, [intro.autor]],
        ['Quando foi escrito?', [intro.epoca]],
        ['Para quem?', [intro.destino]],
        ['O que estava acontecendo', [intro.contexto]],
        [`Resumo ${deArtigo(nome)}`, intro.resumo],
      ].map(([titulo, textos]) => linha({ margem: `<h2>${html(titulo)}</h2>`, texto: paragrafos(textos.map(comLinks)) })),
      linha({ margem: '<h2>Como o livro é dividido</h2>', texto: `<ul class="lista">
              ${divisao.join('\n              ')}
            </ul>` }),
      linha({ classe: 'conhecidos', margem: '<h2>Versículos conhecidos</h2>', texto: conhecidos.join('\n            ') }),
      linha({ margem: '<h2>Dica para ler</h2>', texto: `<p>${comLinks(intro.dica)}</p>` }),
      linha({ margem: '<h2>Ligação com o resto da Bíblia</h2>', texto: `<p>${comLinks(intro.ligacao)}</p>` }),
      linha({
        classe: 'veja',
        margem: '<h2>Leia também</h2>',
        texto: lista([...doLivro, ...vizinho(indice - 1, 'Livro anterior'), ...vizinho(indice + 1, 'Próximo livro'), itemLista('../livros/', 'Todos os livros da Bíblia em ordem', 'Lista dos 66 livros')]),
      }),
      convite({
        titulo: `Leia ${curto} no aplicativo`,
        texto: 'Leia ou ouça os capítulos, veja as palavras difíceis explicadas e guarde onde você parou. É grátis, sem anúncio e sem cadastro, e funciona até sem internet.',
        botao: `Começar ${curto}`,
        href: `../?versiculo=${id}.1.1`,
      }),
    ];
    guardar(`livros/${endereco}.html`, (datas) => pagina({
      site,
      datas,
      busca,
      descricao,
      titulo: nome,
      nome: curto,
      foto: foto ?? FOTO_DO_GRUPO[intro.grupo],
      caminho: `livros/${endereco}.html`,
      trilha: [[INDICES.livros.nome, 'livros/']],
      corpo: corpo.join('\n'),
    }));
  }

  /* ---------- Planos de leitura ---------- */

  /**
   * Link para uma folha em PDF. Nas folhas com data, leva também o que folhas/ano.mjs precisa para montar a do ano novo.
   * @param {object} item Plano.
   * @param {'datas'|'sem-datas'|'letra-grande'|'lista'} versao Desenho.
   * @param {string} texto O que está escrito no link, em HTML.
   * @param {string} [classe] Classe do link.
   * @returns {string} HTML.
   */
  function linkDaFolha(item, versao, texto, classe = '') {
    const datas = versao === 'sem-datas' ? null : datasDe.get(item.id);
    const titulo = tituloDaFolha(item, versao);
    const extras = datas ? ` data-folha="${item.id}" data-versao="${versao}" data-ate="${datas.until}" data-titulo="${html(titulo)}"` : '';
    return `<a${classe ? ` class="${classe}"` : ''} href="../${arquivoDaFolha(PLANOS[item.id].id, versao)}" download="${html(nomeDoArquivo(titulo, versao))}"${extras}>${texto}</a>`;
  }
  /** Título escrito na folha. */
  const tituloDaFolha = (item, versao) => (item.id === YEAR_PLAN_ID
    ? (versao === 'sem-datas' ? 'Plano de leitura da Bíblia em 1 ano' : comAno('Plano de leitura da Bíblia {ano}', item.id))
    : comAno(PLANOS[item.id].titulo, item.id));
  /** Nome do arquivo na pasta de downloads da pessoa: sem os sinais que o Windows não aceita. */
  const nomeDoArquivo = (titulo, versao) => `${titulo.replace(/:/g, ',')}${{ 'sem-datas': ', sem datas', 'letra-grande': ', letra grande' }[versao] ?? ''}.pdf`;

  for (const item of planos) {
    const texto = PLANOS[item.id];
    if (!texto || texto.id !== PLAN_PAGES[item.id]) throw new Error(`Plano sem página (tools/paginas/planos.mjs e PLAN_PAGES, em src/plans.mjs): ${item.id}`);
    const datas = datasDe.get(item.id);
    if (Boolean(texto.datas) !== Boolean(datas)) throw new Error(`O campo datas não combina com o plano: ${item.id}`);
    for (const versao of versoesDaFolha(item)) {
      guardarFolha(arquivoDaFolha(texto.id, versao), (data) => montarFolha({
        plano: item, versao, hoje: calendario, titulo: tituloDaFolha(item, versao), site, autor: CRIADOR, letras: letrasDaFolha, data,
      }));
    }

    const dias = item.days.map((dia, index) => {
      const [livro, capitulo] = dia.readings[0].split('.');
      const data = datas?.dates[index];
      return {
        mes: data?.slice(5, 7),
        texto: `<li><span class="dia">${data ? `<time datetime="${data}">${diaDoMes(data)}</time>` : `Dia ${index + 1}`}</span> ${linkApp(`../?versiculo=${livro}.${capitulo}.1`, umSalmo(dia.label.replace(/–/g, ' a ')))}${dia.about ? `<span class="assunto">${html(dia.about)}</span>` : ''}</li>`,
      };
    });
    const listaDeDias = (itens, inicio = 1) => `<ol class="dias"${inicio > 1 ? ` start="${inicio}"` : ''}${datas ? ` data-plano="${item.id}" data-ate="${datas.until}"` : ''}>
              ${itens.map(({ texto: linhaDoDia }) => linhaDoDia).join('\n              ')}
            </ol>`;
    const doAno = texto.datas === 'ano';
    const corpo = [
      linha({
        id: 'imprimir',
        classe: 'baixar',
        margem: '<h2>Baixe em PDF para imprimir</h2>',
        texto: `<img class="folha" src="../folhas/mini/${texto.id}.webp" alt="Folha do plano de leitura, com um quadradinho para cada dia" width="300" height="424">
            <p>${doAno ? 'Uma folha, frente e verso, com um quadradinho para cada dia. Dobrada nas marcas, cabe dentro da Bíblia.' : `Uma folha, com um quadradinho para cada dia${medidasDaLista(item).linhas ? ' e linhas para anotar a frase que mais falou com você' : ''}.`}</p>
            <p class="baixar-botao">${linkDaFolha(item, versoesDaFolha(item)[0], datas ? `Baixar o plano de ${anoMarcado(item.id)}` : 'Baixar o plano em PDF', 'botao')}</p>${doAno ? `
            <p class="acoes">${linkDaFolha(item, 'sem-datas', 'Sem datas, para começar em qualquer dia')} ${linkDaFolha(item, 'letra-grande', 'Com letra grande, em três folhas')}</p>` : ''}`,
      }),
      linha({ classe: 'abertura', margem: `<p>${html(maiuscula(tempoDoPlano(item)))}</p>`, texto: `${paragrafos(texto.abertura.map(comLinks))}
            <p class="acoes" data-imprimir>${linkApp(`../?plano=${item.id}`, 'Seguir este plano no aplicativo')}</p>` }),
    ];
    if (doAno) {
      for (const mes of new Set(dias.map((dia) => dia.mes))) {
        const doMes = dias.filter((dia) => dia.mes === mes);
        const inicio = dias.indexOf(doMes[0]) + 1;
        // Ano bissexto: 29 de fevereiro não tem leitura (planCalendar).
        const bissexto = `${datas.year}-02-29`;
        if (mes === '02' && addDays(`${datas.year}-02-28`, 1) === bissexto) doMes.push({ texto: `<li class="livre"><span class="dia"><time datetime="${bissexto}">${diaDoMes(bissexto)}</time></span> ${DIA_LIVRE}</li>` });
        corpo.push(linha({ classe: 'mes', margem: `<h2>${maiuscula(MESES[Number(mes) - 1])} de ${anoMarcado(item.id)}</h2>`, texto: listaDeDias(doMes, inicio) }));
      }
    } else {
      corpo.push(linha({ classe: 'mes', margem: `<h2>As leituras de cada dia</h2>${datas ? `<p data-periodo="${item.id}" data-ate="${datas.until}">${periodoPorExtenso(datas)}</p>` : ''}`, texto: listaDeDias(dias) }));
    }
    corpo.push(veja(texto.veja), convite({
      titulo: 'Siga este plano no aplicativo',
      texto: 'O aplicativo marca o que você já leu, mostra a leitura do dia e pode avisar na hora que você escolher. Dá até para ler em grupo com os amigos. É grátis e sem cadastro.',
      botao: 'Começar este plano',
      href: `../?plano=${item.id}`,
    }));
    guardar(`planos/${texto.id}.html`, (quando) => pagina({
      ...texto,
      titulo: comAno(texto.titulo, item.id),
      tituloMarcado: htmlComAno(texto.titulo, item.id),
      busca: comAno(texto.busca, item.id),
      descricao: comAno(texto.descricao, item.id),
      anoDoTitulo: texto.busca.includes('{ano}') ? item.id : '',
      site,
      datas: quando,
      nome: item.title,
      caminho: `planos/${texto.id}.html`,
      trilha: [[INDICES.planos.nome, 'planos/']],
      classe: 'plano',
      corpo: corpo.join('\n'),
      anexos: versoesDaFolha(item).map((versao) => ({
        '@type': 'MediaObject', name: nomeDoArquivo(tituloDaFolha(item, versao), versao), encodingFormat: 'application/pdf', contentUrl: `${site}${arquivoDaFolha(texto.id, versao)}`,
      })),
    }));
  }

  /* ---------- Palavras difíceis e medidas ---------- */

  /** Todas as palavras, com a página em que cada uma está. */
  const termos = [];
  for (const grupo of PALAVRAS) {
    const caminho = `palavras/${grupo.id}.html`;
    const doApp = GLOSSARY_ENTRIES.filter((item) => item.categoria === grupo.grupo);
    const daPagina = [...(grupo.extras ?? []), ...doApp];
    const primeiro = new Map(daPagina.map((item) => [item.id, item]));
    for (const item of daPagina) termos.push({ termo: item.termo, resumo: item.resumo, href: `${caminho}#${item.id}` });
    const verbetes = daPagina.map((item) => {
      const partes = lerRef(item.ler);
      const contas = glossaryEquivalences(item).map(({ rotulo, texto }) => `<p class="conta">${rotulo ? `${html(rotulo)}: ` : ''}${html(rotulo ? minuscula(texto) : texto)}</p>`);
      const ligadas = (item.veja ?? []).map((id) => GLOSSARY_ENTRIES.find((outro) => outro.id === id)).filter((outro) => outro && primeiro.has(outro.id));
      return linha({
        id: item.id,
        margem: `<h3>${html(item.termo)}</h3>`,
        texto: [
          `<p>${comLinks(item.resumo)}</p>`,
          ...contas,
          ...(item.nota ? [`<p class="nota">${comLinks(item.nota)}</p>`] : []),
          `<p class="acoes">${linkApp(noApp(partes), `Ler ${referencia(partes)}`)}${ligadas.length ? ` <span>Veja também: ${juntar(ligadas.map((outro) => `<a href="#${outro.id}">${html(outro.termo)}</a>`))}.</span>` : ''}</p>`,
        ].join('\n            '),
      });
    });
    const corpo = [
      linha({
        classe: 'abertura',
        margem: `<p>${daPagina.length} palavras</p>`,
        texto: `${paragrafos(grupo.abertura.map(comLinks))}
            <p class="atalhos">${daPagina.map((item) => `<a href="#${item.id}">${html(item.termo.replace(/ \(.*\)$/, ''))}</a>`).join(' ')}</p>`,
      }),
      ...perguntas('Perguntas mais comuns', grupo.perguntas),
      '        <h2 class="bloco">Todas as palavras desta página</h2>',
      ...verbetes,
      linha({
        classe: 'veja',
        margem: '<h2>Leia também</h2>',
        texto: lista([
          ...PALAVRAS.filter((outro) => outro !== grupo).map((outro) => itemLista(`../palavras/${outro.id}.html`, outro.titulo)),
          itemLista('../palavras/', INDICES.palavras.titulo, 'Todas as palavras, de A a Z'),
        ]),
      }),
      convite({ titulo: 'As palavras difíceis, explicadas durante a leitura', texto: 'No aplicativo, é só tocar numa palavra difícil do versículo para ver o que ela quer dizer. As medidas já aparecem convertidas. É grátis e sem cadastro.' }),
    ];
    guardar(caminho, (datas) => pagina({
      ...grupo,
      site,
      datas,
      nome: grupo.titulo.split(':')[0],
      caminho,
      trilha: [[INDICES.palavras.nome, 'palavras/']],
      corpo: corpo.join('\n'),
      grafo: [{
        '@type': 'DefinedTermSet',
        '@id': `${site}${caminho}#palavras`,
        name: grupo.titulo,
        inLanguage: 'pt-BR',
        hasDefinedTerm: daPagina.map((item) => ({ '@type': 'DefinedTerm', name: item.termo, description: item.resumo, url: `${site}${caminho}#${item.id}` })),
      }],
    }));
  }

  /* ---------- Versículo do dia ---------- */

  {
    // O versículo de cada dia do ano é o mesmo do aviso diário do app (pickDailyVerse). Quando o ano vira, o paginas.js
    // refaz a lista com a mesma conta.
    const ano = Number(calendario.slice(0, 4));
    const comeco = `${ano}-01-01`;
    const total = (Date.UTC(ano + 1, 0, 1) - Date.UTC(ano, 0, 1)) / 86400000;
    const dias = Array.from({ length: total }, (_, index) => {
      const data = addDays(comeco, index);
      return { data, item: pickDailyVerse(versiculos, new Date(ano, Number(data.slice(5, 7)) - 1, Number(data.slice(8)))) };
    });
    const corpo = [
      linha({
        classe: 'abertura',
        margem: '<p>Um por dia, o ano inteiro</p>',
        texto: paragrafos(INDICES['versiculo-do-dia'].abertura.map(html)),
      }),
      `        <div id="hoje" data-versiculos="./versiculos.json" aria-live="polite"></div>`,
      `        <h2 class="bloco">Um versículo para cada dia de <span id="ano-da-lista">${ano}</span></h2>`,
      ...MESES.map((mes, index) => {
        const doMes = dias.filter(({ data }) => Number(data.slice(5, 7)) === index + 1);
        return linha({
          classe: 'mes',
          margem: `<h3>${maiuscula(mes)}</h3>`,
          texto: `<details data-mes="${ano}-${dois(index + 1)}">
              <summary>Ver os ${doMes.length} versículos de ${mes}</summary>
              <ol class="dias">
              ${doMes.map(({ data, item }) => `<li><span class="dia"><time datetime="${data}">${diaDoMes(data)}</time></span> <span class="biblia">${html(acertaAspas([item.text])[0])}</span> ${linkApp(`../?versiculo=${item.code}`, item.reference)}</li>`).join('\n              ')}
              </ol>
            </details>`,
        });
      }),
      veja({ temas: ['curtos', 'gratidao', 'esperanca'], passagens: ['salmo-91'], planos: ['biblia-1-ano'] }, [itemLista('../devocional/', INDICES.devocional.titulo, 'Um texto para cada situação')]),
      convite({
        titulo: 'Receba o versículo do dia no celular',
        texto: 'No aplicativo você escolhe a hora e recebe o versículo do dia num aviso. É grátis, sem anúncio e sem cadastro.',
      }),
    ];
    guardar('versiculo-do-dia/', (datas) => pagina({
      ...INDICES['versiculo-do-dia'], descricao: INDICES['versiculo-do-dia'].descricao.replace('{ano}', ano), site, datas, caminho: 'versiculo-do-dia/', trilha: [], tipo: 'website', corpo: corpo.join('\n'),
    }));
    arquivos.set('versiculo-do-dia/versiculos.json', `${JSON.stringify(versiculos.map((item) => [item.code, item.reference, acertaAspas([item.text])[0], item.context, item.word]))}\n`);
  }

  /* ---------- Páginas de entrada ---------- */

  /** Guarda a página de entrada de uma parte, com a lista das páginas dela para os buscadores. */
  function entrada(pasta, corpo, itens, final = convite({})) {
    // Só a página dos planos cita o ano, que é o da Bíblia em 1 ano.
    const comAnoDoPlano = (texto) => comAno(texto, YEAR_PLAN_ID);
    const indice = { ...INDICES[pasta], busca: comAnoDoPlano(INDICES[pasta].busca), descricao: comAnoDoPlano(INDICES[pasta].descricao) };
    const inteiro = [
      linha({ classe: 'abertura', margem: '', texto: paragrafos(indice.abertura.map(html)) }),
      ...corpo,
      final,
    ];
    guardar(`${pasta}/`, (datas) => pagina({
      ...indice,
      site,
      datas,
      caminho: `${pasta}/`,
      trilha: [],
      tipo: 'website',
      anoDoTitulo: INDICES[pasta].busca.includes('{ano}') ? YEAR_PLAN_ID : '',
      corpo: inteiro.join('\n'),
      grafo: [{
        '@type': 'ItemList',
        itemListElement: itens.map(([name, caminho], index) => ({ '@type': 'ListItem', position: index + 1, name, url: `${site}${caminho}` })),
      }],
    }));
  }

  entrada('versiculos', GRUPOS_DE_TEMAS.map(([id, nome]) => linha({
    margem: `<h2>${html(nome)}</h2>`,
    texto: lista(TEMAS.filter((tema) => tema.grupo === id).map((tema) => itemLista(`../versiculos/${tema.id}.html`, tema.titulo, `${quantos(tema)} versículos`))),
  })), TEMAS.map((tema) => [tema.titulo, `versiculos/${tema.id}.html`]), convite(conviteDoTema));

  const salmos = PASSAGENS.filter((item) => item.trecho[0] === 'PSA');
  entrada('passagens', [
    linha({ margem: '<h2>Salmos</h2>', texto: lista(salmos.map((item) => itemLista(`../passagens/${item.id}.html`, item.titulo, item.partes[0][1]))) }),
    linha({ margem: '<h2>Outras passagens</h2>', texto: lista(PASSAGENS.filter((item) => !salmos.includes(item)).map((item) => itemLista(`../passagens/${item.id}.html`, item.titulo))) }),
  ], PASSAGENS.map((item) => [item.titulo, `passagens/${item.id}.html`]));

  entrada('devocional', [
    `        <div id="hoje" data-devocionais aria-live="polite"></div>`,
    // Uma linha por momento: paginas.js escolhe daqui o de hoje, um por dia.
    `        <h2 class="bloco">Um devocional para cada situação</h2>
        <div id="devocionais">`,
    ...devocionais.situations.map(({ id, name }) => linha({
      margem: `<h3>${html(name)}</h3>`,
      texto: lista(doMomento(id).map((item) => itemLista(`../devocional/${item.id}.html`, item.title, `${umSalmo(item.reference)}, ${item.minutes} minutos`))),
    })),
    '        </div>',
  ], devocionais.situations.flatMap(({ id }) => doMomento(id)).map((item) => [item.title, `devocional/${item.id}.html`]), convite({
    titulo: 'Os devocionais também estão no aplicativo',
    texto: 'Lá você escuta o texto, guarda os que mais ajudaram e leva o passo do dia para a página inicial. É grátis e sem cadastro.',
  }));

  const linhaDoLivro = (id) => itemLista(`../livros/${LIVROS[id][0]}.html`, nomes.get(id), introducoes.get(id).frase);
  const gruposDe = (ids) => [...new Set(ids.map((id) => introducoes.get(id).grupo))]
    .map((grupo) => linha({ margem: `<h3>${html(INTRO_GROUPS[grupo])}</h3>`, texto: `<ol class="lista numerada" start="${ordem.indexOf(ids.find((id) => introducoes.get(id).grupo === grupo)) + 1}">
              ${ids.filter((id) => introducoes.get(id).grupo === grupo).map(linhaDoLivro).join('\n              ')}
            </ol>` }));
  const letra = (id) => semAcento(nomes.get(id).replace(/^[1-3] /, '')).charAt(0).toUpperCase();
  const letras = [...new Set(ordem.map(letra))].sort();
  entrada('livros', [
    `        <h2 class="bloco">Antigo Testamento: ${novo} livros</h2>`,
    ...gruposDe(ordem.slice(0, novo)),
    `        <h2 class="bloco">Novo Testamento: ${ordem.length - novo} livros</h2>`,
    ...gruposDe(ordem.slice(novo)),
    `        <h2 class="bloco">Livros da Bíblia por letra</h2>`,
    ...letras.map((qual) => linha({
      classe: 'letra',
      margem: `<h3>Livros da Bíblia com a letra ${qual}</h3>`,
      texto: `<p class="atalhos">${ordem.filter((id) => letra(id) === qual).sort((a, b) => nomes.get(a).replace(/^[1-3] /, '').localeCompare(nomes.get(b).replace(/^[1-3] /, ''), 'pt-BR')).map((id) => `<a href="../livros/${LIVROS[id][0]}.html">${html(nomes.get(id))}</a>`).join(' ')}</p>`,
    })),
    ...perguntas('Perguntas mais comuns', [
      ['Quantos livros tem a Bíblia?', `A Bíblia usada pelas igrejas evangélicas tem ${ordem.length} livros: ${novo} no Antigo Testamento e ${ordem.length - novo} no Novo Testamento.`],
      ['Quantos capítulos tem a Bíblia?', `São ${milhar(livros.reduce((soma, { chapters }) => soma + chapters.length, 0))} capítulos. O livro com mais capítulos é Salmos, com 150. Obadias, Filemom, 2 João, 3 João e Judas têm um capítulo só.`],
      ['Por onde começar a ler?', 'Muita gente começa pelo Evangelho de Marcos, que é curto e conta a vida de Jesus num ritmo rápido. Depois, Gênesis e Salmos são bons próximos passos.'],
    ]),
  ], ordem.map((id) => [LIVROS[id][1], `livros/${LIVROS[id][0]}.html`]), convite({ texto: 'Leia ou ouça os 66 livros no aplicativo, com as palavras difíceis explicadas e o mapa do que você já leu. É grátis, sem anúncio e sem cadastro, e funciona até sem internet.' }));

  const grupoDePlanos = (titulo, quais) => linha({ margem: `<h2>${html(titulo)}</h2>`, texto: lista(quais.map((id) => itemPlano(id, maiuscula(tempoDoPlano(achar(plano, id, 'Plano')))))) });
  /** Todas as folhas, para quem só quer baixar: as da Bíblia em 1 ano e as dos outros planos, com o nome curto. */
  const todasAsFolhas = [...planos].sort((a, b) => b.days.length - a.days.length).flatMap((item) => versoesDaFolha(item).map((versao) => {
    const detalhe = { datas: `, com as datas de ${item.id === YEAR_PLAN_ID ? anoMarcado(item.id) : ''}`, 'sem-datas': ', sem datas', 'letra-grande': ', com letra grande', lista: datasDe.get(item.id) ? `, ${anoMarcado(item.id)}` : '' }[versao];
    return `<li>${linkDaFolha(item, versao, `${html(item.title)}${detalhe}`)}</li>`;
  }));
  entrada('planos', [
    linha({ id: 'imprimir', margem: '<h2>Baixe em PDF para imprimir</h2><p>Folhas A4, com um quadradinho para marcar cada dia.</p>', texto: lista(todasAsFolhas) }),
    grupoDePlanos('Ler a Bíblia inteira', ['biblia-1-ano', 'nt-90']),
    grupoDePlanos('Para começar', ['marcos-16', 'proverbios-31', 'salmos-30']),
    grupoDePlanos('Para um momento', ['ansiedade-7', 'esperanca-7']),
    grupoDePlanos('Para uma data', ['quaresma-40', 'semana-santa-8', 'pentecostes-7', 'maes-7', 'pais-7', 'natal-7']),
  ], planos.map((item) => [comAno(PLANOS[item.id].titulo, item.id), `planos/${PLANOS[item.id].id}.html`]), convite({
    titulo: 'Siga um plano no aplicativo',
    texto: 'O aplicativo marca o que você já leu e pode avisar na hora que você escolher. Dá até para ler em grupo com os amigos. É grátis e sem cadastro.',
  }));

  const porLetra = new Map();
  for (const item of [...termos].sort((a, b) => a.termo.localeCompare(b.termo, 'pt-BR'))) {
    const qual = semAcento(item.termo).charAt(0).toUpperCase();
    porLetra.set(qual, [...(porLetra.get(qual) ?? []), item]);
  }
  entrada('palavras', [
    linha({ margem: '<h2>Por assunto</h2>', texto: lista(PALAVRAS.map((grupo) => itemLista(`../palavras/${grupo.id}.html`, grupo.titulo))) }),
    `        <h2 class="bloco">De A a Z</h2>`,
    ...[...porLetra].map(([qual, itens]) => linha({
      classe: 'letra',
      margem: `<h3>${qual}</h3>`,
      texto: `<p class="atalhos">${itens.map((item) => `<a href="../${item.href}">${html(item.termo)}</a>`).join(' ')}</p>`,
    })),
  ], PALAVRAS.map((grupo) => [grupo.titulo, `palavras/${grupo.id}.html`]), convite({ titulo: 'As palavras difíceis, explicadas durante a leitura', texto: 'No aplicativo, é só tocar numa palavra difícil do versículo para ver o que ela quer dizer. É grátis e sem cadastro.' }));

  /* ---------- Quem criou e contato ---------- */

  {
    const email = `${EMAIL.antes}@${EMAIL.depois}`;
    /** Endereço que abre o e-mail da pessoa com o assunto pronto e, no aviso de erro, com as perguntas. */
    const escrever = (assunto, perguntas = []) => emCodigo(`mailto:${email}?subject=${encodeURIComponent(assunto)}${perguntas.length ? `&body=${encodeURIComponent(`${perguntas.join('\r\n\r\n\r\n')}\r\n`)}` : ''}`);
    /** "[palavras](endereço)" vira link; o resto é texto. */
    const comEnderecos = (texto) => html(texto).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
    const criador = `${site}sobre/#criador`;
    guardar('sobre/', (datas) => pagina({
      site,
      datas,
      caminho: 'sobre/',
      trilha: [],
      tipo: 'website',
      classe: 'sobre',
      nome: SOBRE.nome,
      titulo: SOBRE.titulo,
      busca: SOBRE.busca,
      descricao: SOBRE.descricao,
      foto: SOBRE.foto,
      corpo: [
        linha({ id: 'criador', margem: `<h2>${html(CRIADOR)}</h2>`, texto: `<p>${comEnderecos(SOBRE.quem)}</p>` }),
        linha({
          id: 'contato',
          margem: `<h2>${html(LINK_CONTATO)}</h2>`,
          texto: `<p>${html(SOBRE.contato)}</p>
            <p class="email"><a id="email" href="${escrever('Bíblia Viva')}">${emCodigo(email)}</a></p>
            <p class="acoes" data-copiar="email">${SOBRE.mensagens.map(({ botao, assunto, perguntas }) => `<a href="${escrever(assunto, perguntas)}">${html(botao)}</a>`).join(' ')}</p>`,
        }),
        linha({
          id: 'erro',
          margem: `<h2>${html(SOBRE.erro.titulo)}</h2>`,
          texto: `<p>${html(SOBRE.erro.abertura)}</p>
            <ul>${SOBRE.erro.itens.map((item) => `<li>${html(item)}</li>`).join('')}</ul>
            <p>${html(SOBRE.erro.final)}</p>`,
        }),
        linha({ id: 'aplicativo', margem: `<h2>${html(SOBRE.aplicativo.titulo)}</h2>`, texto: `<p>${comEnderecos(SOBRE.aplicativo.texto)}</p>` }),
      ].join('\n'),
      grafo: [{ '@type': 'Person', '@id': criador, name: CRIADOR, description: 'Criador do aplicativo Bíblia Viva, formado em Sistemas de Informação.', url: `${site}sobre/` }],
      sobre: { '@type': 'AboutPage', mainEntity: { '@id': criador } },
    }));
  }

  /* ---------- Mapa do site e página não encontrada ---------- */

  arquivos.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<!-- Mapa do site para os buscadores. Gerado por tools/gerar-paginas.mjs. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${enderecos.map(({ caminho, alterada }) => `  <url><loc>${site}${caminho}</loc>${alterada ? `<lastmod>${alterada}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
  arquivos.set('404.html', paginaNaoEncontrada(site));

  conferir({ arquivos, enderecos, site, corpus, devocional, plano, miniaturas });
  return { arquivos, enderecos };
}

/** Página que o GitHub mostra quando o endereço não existe. Usa endereços completos: ela aparece em qualquer pasta. */
function paginaNaoEncontrada(site) {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <!-- Gerada por tools/gerar-paginas.mjs. -->
    <title>Página não encontrada | Bíblia Viva</title>
    <meta name="robots" content="noindex">
    <meta name="theme-color" content="#f5f2e9">
    <link rel="icon" type="image/png" sizes="32x32" href="${site}assets/icons/favicon-32.png">
    <script src="${site}src/theme-boot.js"></script>
    <link rel="stylesheet" href="${site}paginas.css">
  </head>
  <body>
    <header class="topo">
      <div class="topo-dentro">
        <a class="marca" href="${site}"><span aria-hidden="true">✳</span> Bíblia<span class="marca-leve">Viva</span></a>
        <a class="topo-abrir" href="${site}">Abrir o aplicativo</a>
      </div>
    </header>
    <main id="conteudo" class="nao-achou">
      <h1>Esta página não existe</h1>
      <p>O endereço pode ter mudado ou ter sido copiado pela metade. Escolha por onde continuar:</p>
      <ul class="lista">
        <li><a href="${site}">Abrir o aplicativo Bíblia Viva</a></li>
        ${PARTES.map((pasta) => `<li><a href="${site}${pasta}/">${html(INDICES[pasta].nome)}</a></li>`).join('\n        ')}
        <li><a href="${site}sobre/">${html(LINK_CONTATO)}</a></li>
      </ul>
    </main>
  </body>
</html>
`;
}

/**
 * O conteúdo da página, sem o topo e o rodapé, que são iguais em todas: mudar só neles não muda a data de ninguém.
 * @param {string|null} texto HTML da página.
 * @returns {string|null} HTML sem essas partes.
 */
function miolo(texto) {
  return texto?.replace(/<header class="topo">[\s\S]*?<\/header>|<footer class="rodape">[\s\S]*?<\/footer>/g, '') ?? null;
}

/** Escreve cada letra como código do HTML: o navegador mostra igual, e robôs simples não reconhecem um e-mail. */
const emCodigo = (texto) => [...texto].map((letra) => `&#${letra.codePointAt(0)};`).join('');
/** O contrário, para conferir. */
const semCodigo = (texto) => texto.replace(/&#(\d+);/g, (_, numero) => String.fromCodePoint(Number(numero)));

/**
 * Confere o site inteiro: títulos e descrições únicos e do tamanho certo, um título grande por página, links que
 * existem, fotos que existem. Para com a lista do que está errado.
 */
function conferir({ arquivos, enderecos, site, corpus, devocional, plano, miniaturas }) {
  const erros = [];
  const vistos = { titulo: new Map(), descricao: new Map() };
  const paginas = [...arquivos].filter(([path]) => path.endsWith('.html') && path !== '404.html');
  const ancoras = new Map(paginas.map(([path, texto]) => [path, new Set([...texto.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));
  for (const [path, texto] of paginas) {
    const erro = (motivo) => erros.push(`${path}: ${motivo}`);
    const titulo = /<title>([^<]+)<\/title>/.exec(texto)[1].replace(/ \| Bíblia Viva$/, '').replace(/&quot;/g, '"');
    const descricao = /<meta name="description" content="([^"]+)">/.exec(texto)[1].replace(/&quot;/g, '"');
    for (const [campo, valor, [minimo, maximo]] of [['titulo', titulo, LIMITES.busca], ['descricao', descricao, LIMITES.descricao]]) {
      const tamanho = [...valor].length;
      if (tamanho < minimo || tamanho > maximo) erro(`${campo} com ${tamanho} letras`);
      if (vistos[campo].has(valor)) erro(`${campo} igual ao de ${vistos[campo].get(valor)}`);
      vistos[campo].set(valor, path);
    }
    if (texto.split('<h1>').length !== 2) erro('precisa de um título grande, e só um');
    const ids = [...texto.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    if (new Set(ids).size !== ids.length) erro('id repetido');
    for (const [, escrito] of texto.matchAll(/ href="([^"]+)"/g)) {
      const href = semCodigo(escrito);
      if (/^(https:\/\/|mailto:)/.test(href)) continue;
      const alvo = new URL(href.replace(/&amp;/g, '&'), new URL(path, 'https://x.invalid/'));
      const destino = decodeURIComponent(alvo.pathname.slice(1));
      if (alvo.search) {
        const [[chave, valor]] = [...alvo.searchParams];
        const [livro, capitulo, versiculo] = valor.split('.');
        const existe = { versiculo: () => corpus.get(livro)?.get(Number(capitulo))?.some(({ number }) => number === Number(versiculo)), devocional: () => devocional.has(valor), plano: () => plano.has(valor) }[chave]?.();
        if (destino !== '' || !existe) erro(`link para o app que não existe: ${href}`);
        continue;
      }
      if (destino === '' || /^(assets\/icons\/[a-z0-9-]+\.png|src\/theme-boot\.js|paginas\.css|manifest\.webmanifest)$/.test(destino)) continue;
      const arquivo = destino.endsWith('/') ? `${destino}index.html` : destino;
      if (!arquivos.has(arquivo)) erro(`link quebrado: ${href}`);
      else if (alvo.hash && !ancoras.get(arquivo)?.has(alvo.hash.slice(1))) erro(`link para um ponto que não existe: ${href}`);
    }
    for (const [, foto] of texto.matchAll(/assets\/fotos\/(?:link\/)?([a-z-]+)\.(?:webp|jpg)/g)) if (!FOTOS[foto]) erro(`foto que não existe: ${foto}`);
    for (const [, miniatura] of texto.matchAll(/folhas\/mini\/([a-z0-9-]+\.webp)/g)) if (!miniaturas.has(miniatura)) erro(`miniatura da folha que não existe: ${miniatura}`);
    if (/\{ano\}|undefined/.test(texto)) erro('ano que não foi preenchido');
    if (!texto.includes(`<link rel="canonical" href="${site}`)) erro('sem endereço oficial');
  }
  if (new Set(enderecos.map(({ caminho }) => caminho)).size !== enderecos.length) erros.push('endereço repetido no mapa do site');
  if (erros.length) throw new Error(`Páginas com problema:\n- ${erros.join('\n- ')}`);
}
