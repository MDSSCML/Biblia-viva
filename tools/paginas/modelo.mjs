// Modelo das páginas que o Google lê (livros/, versiculos/, passagens/, devocional/, planos/, palavras/,
// versiculo-do-dia/ e sobre/): cabeça da página, topo, capa com foto, rodapé e os dados que os buscadores entendem.
// Só monta texto: quem lê os dados e grava os arquivos é tools/paginas/site.mjs e tools/gerar-paginas.mjs.
import { FOTOS, LICENCAS } from '../fotos.mjs';
import { INDICES } from './indices.mjs';
import { CRIADOR, LINK_CONTATO } from './sobre.mjs';

/** Letras de sinais que têm significado no HTML. */
export const html = (text) => String(text)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Ordem das partes do site no topo e no rodapé. */
export const PARTES = ['versiculos', 'passagens', 'devocional', 'livros', 'planos', 'palavras', 'versiculo-do-dia'];

/** Dados para buscadores (JSON-LD). O "<" vira código para o texto nunca fechar a etiqueta script. */
const dados = (grafo) => JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c');

/** Quem publica as páginas. A página sobre/ diz também quem criou (fundador). */
const organizacao = (site, fundador) => ({
  '@type': 'Organization',
  '@id': `${site}#organizacao`,
  name: 'Bíblia Viva',
  url: site,
  logo: { '@type': 'ImageObject', url: `${site}assets/icons/icon-512.png`, width: 512, height: 512 },
  ...(fundador ? { founder: fundador } : {}),
});

/**
 * Crédito de uma foto, com a licença quando ela pede.
 * @param {string} nome Nome da foto em tools/fotos.mjs.
 * @returns {string} HTML do crédito.
 */
export function credito(nome) {
  const [mostra, autor, licenca, endereco] = FOTOS[nome];
  const corte = /^CC BY/.test(licenca) ? ', com corte' : '';
  const onde = LICENCAS?.[licenca];
  const texto = onde ? `<a href="${html(onde)}" rel="license noopener">${html(licenca)}</a>` : html(licenca);
  return `Foto: ${html(mostra)}. <a href="${html(endereco)}" rel="noopener">${html(autor ?? 'Acervo Budgie Backgrounds')}</a> (${texto}${corte}).`;
}

/**
 * Bloco com o nome na margem e o texto ao lado, como as notas de uma Bíblia de estudo.
 * @param {{margem: string, texto: string, id?: string, classe?: string}} partes HTML de cada lado.
 * @returns {string} HTML.
 */
export function linha({ margem, texto, id = '', classe = '' }) {
  return `        <section class="linha${classe ? ` ${classe}` : ''}"${id ? ` id="${id}"` : ''}>
          <div class="margem">${margem}</div>
          <div class="texto">${texto}</div>
        </section>`;
}

/** Parágrafos. */
export const paragrafos = (lista) => lista.map((text) => `<p>${text}</p>`).join('\n            ');

/** Bloco da oração, em destaque. */
export function oracao(titulo, blocos) {
  return `        <section class="oracao" aria-label="${html(titulo)}">
          <h2>${html(titulo)}</h2>
          ${blocos.map((linhas) => `<p>${linhas.map(html).join('<br>\n            ')}</p>`).join('\n          ')}
        </section>`;
}

/** Convite para o aplicativo, com um botão que abre no lugar certo. */
export function convite({ titulo = 'Continue no aplicativo Bíblia Viva', texto, botao = 'Abrir a Bíblia Viva', href = '../' }) {
  const corpo = texto ?? 'Leia a Bíblia inteira, ouça os capítulos, marque versículos e siga um plano. É grátis, sem anúncio e sem cadastro, e funciona até sem internet.';
  return `        <aside class="convite">
          <h2>${html(titulo)}</h2>
          <p>${html(corpo)}</p>
          <a class="botao" href="${html(href)}"${href.includes('?') ? ' rel="nofollow"' : ''}>${html(botao)}</a>
        </aside>`;
}

/**
 * Monta uma página inteira.
 * @param {object} p Página.
 * @param {string} p.site Endereço do site publicado, terminado em barra.
 * @param {string} p.caminho Caminho a partir do site ("livros/genesis.html" ou "livros/").
 * @param {string} p.busca Título para o Google, sem o nome do site.
 * @param {string} p.descricao Descrição para o Google e para a prévia do link.
 * @param {string} p.titulo Título grande da página.
 * @param {string} [p.tituloMarcado] O mesmo título em HTML, quando ele tem o ano marcado (site.mjs).
 * @param {string} [p.anoDoTitulo] Plano que dá o ano do título da busca, para a página trocar sozinha na virada.
 * @param {string} [p.sub] Linha embaixo do título.
 * @param {string} p.foto Foto da capa (tools/fotos.mjs).
 * @param {string} p.corpo HTML do conteúdo.
 * @param {Array<[string, string]>} p.trilha Caminho até aqui: [nome, endereço relativo ao site], sem a página atual.
 * @param {string} p.nome Nome curto da página (último passo do caminho).
 * @param {{publicada: string, alterada: string}} p.datas Datas AAAA-MM-DD.
 * @param {'article'|'website'} [p.tipo] Tipo para a prévia do link.
 * @param {Array<object>} [p.grafo] Dados a mais para buscadores.
 * @param {Array<object>} [p.anexos] Arquivos que a página oferece (as folhas em PDF), para buscadores.
 * @param {object} [p.sobre] Só na página sobre/: o que muda nos dados da página ("AboutPage", mainEntity).
 * @param {string} [p.classe] Classe do corpo da página.
 * @param {string} [p.previa] Título da prévia do link (por padrão, o título grande).
 * @returns {string} HTML.
 */
export function pagina(p) {
  const endereco = `${p.site}${p.caminho}`;
  const imagem = `${p.site}assets/fotos/link/${p.foto}.jpg`;
  const [mostra, autor, licenca] = FOTOS[p.foto];
  // Licença que pede crédito: ele vai também na descrição da foto da prévia.
  const daFoto = /^CC BY/.test(licenca) ? `${mostra}. Foto: ${autor} (${licenca}, com corte)` : mostra;
  const trilha = [['Bíblia Viva', ''], ...p.trilha];
  const grafo = [
    organizacao(p.site, p.sobre?.mainEntity),
    {
      '@type': 'BreadcrumbList',
      itemListElement: [...trilha, [p.nome, p.caminho]].map(([name, path], index) => ({
        '@type': 'ListItem', position: index + 1, name, item: `${p.site}${path}`,
      })),
    },
    ...(p.grafo ?? []),
    ...((p.tipo ?? 'article') === 'article' ? [{
      '@type': 'Article',
      '@id': `${endereco}#texto`,
      headline: p.titulo,
      description: p.descricao,
      image: { '@type': 'ImageObject', url: imagem, width: 1200, height: 630 },
      datePublished: p.datas.publicada,
      dateModified: p.datas.alterada,
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      mainEntityOfPage: endereco,
      ...(p.anexos ? { associatedMedia: p.anexos } : {}),
      author: { '@id': `${p.site}#organizacao` },
      publisher: { '@id': `${p.site}#organizacao` },
    }] : [{
      '@type': 'CollectionPage',
      '@id': `${endereco}#pagina`,
      url: endereco,
      name: p.titulo,
      description: p.descricao,
      datePublished: p.datas.publicada,
      dateModified: p.datas.alterada,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': `${p.site}#site` },
      publisher: { '@id': `${p.site}#organizacao` },
      ...p.sobre,
    }]),
  ];
  /** Links para as partes do site; a parte atual vai marcada para leitores de tela. */
  const menu = (campo) => PARTES.map((pasta) => `<a href="../${pasta}/"${p.caminho === `${pasta}/` ? ' aria-current="page"' : ''}>${html(INDICES[pasta][campo])}</a>`).join('\n          ');
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <!-- Gerada por tools/gerar-paginas.mjs. Não edite aqui: mude os textos em tools/paginas/ e rode o gerador. -->
    <title>${html(p.busca)} | Bíblia Viva</title>
    <meta name="description" content="${html(p.descricao)}">
    <link rel="canonical" href="${endereco}">
    <meta name="robots" content="max-image-preview:large">
    <meta name="theme-color" content="#f5f2e9">
    <meta property="og:type" content="${p.tipo ?? 'article'}">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:site_name" content="Bíblia Viva">
    <meta property="og:title" content="${html(p.previa ?? p.titulo)}">
    <meta property="og:description" content="${html(p.descricao)}">
    <meta property="og:url" content="${endereco}">
    <meta property="og:image" content="${imagem}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${html(daFoto)}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" type="image/png" sizes="32x32" href="../assets/icons/favicon-32.png">
    <link rel="icon" type="image/png" sizes="192x192" href="../assets/icons/icon-192.png">
    <link rel="apple-touch-icon" href="../assets/icons/apple-touch-icon.png">
    <link rel="manifest" href="../manifest.webmanifest">
    <!-- Mesmo tema e tamanho de letra que a pessoa escolheu no aplicativo. -->
    <script src="../src/theme-boot.js"></script>
    <link rel="stylesheet" href="../paginas.css">
    <script src="../paginas.js" defer></script>
    <script type="application/ld+json">${dados(grafo)}</script>
  </head>
  <body${p.classe ? ` class="${p.classe}"` : ''}${p.anoDoTitulo ? ` data-ano-do-titulo="${p.anoDoTitulo}"` : ''}>
    <a class="pular" href="#conteudo">Pular para o texto</a>
    <header class="topo">
      <div class="topo-dentro">
        <a class="marca" href="../"><span aria-hidden="true">✳</span> Bíblia<span class="marca-leve">Viva</span></a>
        <nav class="topo-partes" aria-label="Partes do site">
          ${menu('curto')}
        </nav>
        <a class="topo-abrir" href="../">Abrir o aplicativo</a>
      </div>
    </header>
    <main id="conteudo">
      <nav class="trilha" aria-label="Você está em">
        <ol>
          ${trilha.map(([name, path]) => `<li><a href="../${path}">${html(name)}</a></li>`).join('\n          ')}
          <li aria-current="page">${html(p.nome)}</li>
        </ol>
      </nav>
      <article>
        <header class="capa">
          <img src="../assets/fotos/${p.foto}.webp" alt="" width="1200" height="800" fetchpriority="high">
          <div class="capa-texto">
            <h1>${p.tituloMarcado ?? html(p.titulo)}</h1>${p.sub ? `
            <p>${html(p.sub)}</p>` : ''}
          </div>
        </header>
${p.corpo}
      </article>
    </main>
    <footer class="rodape">
      <div class="rodape-dentro">
        <nav aria-label="Todas as partes do site">
          <a href="../">Aplicativo Bíblia Viva</a>
          ${menu('nome')}
        </nav>
        <p class="autoria">Criado por ${html(CRIADOR)}. <a href="../sobre/"${p.caminho === 'sobre/' ? ' aria-current="page"' : ''}>${html(LINK_CONTATO)}</a></p>
        <p>Texto bíblico: Bíblia Portuguesa Mundial (BPM), domínio público. ${credito(p.foto)}</p>
      </div>
    </footer>
  </body>
</html>
`;
}
