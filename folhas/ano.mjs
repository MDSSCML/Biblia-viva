// Virada do ano nas páginas dos planos (e nas que têm link para um plano).
//
// As páginas e os PDFs são gravados com o ano do dia em que foram feitos. Cada ano escrito na página leva a data até
// quando vale (data-ate). Quando ela passa, o paginas.js chama este arquivo, que, no próprio aparelho da pessoa:
// - põe o ano novo nos títulos, nos meses e nas datas de cada dia;
// - troca o PDF com datas por um montado na hora de baixar, com o ano novo. Os textos e as leituras são os mesmos.
// Enquanto o ano está certo, nada daqui é baixado.
import { planCalendar } from '../src/plans.mjs';
import { DIA_LIVRE, diaDoMes, montarFolha, periodoPorExtenso } from './folha.mjs';
import { LETRAS, lerLetra } from './pdf.mjs';

/** Lê um arquivo do site. */
async function ler(caminho, como) {
  const resposta = await fetch(new URL(caminho, import.meta.url));
  if (!resposta.ok) throw new Error(`${caminho}: ${resposta.status}`);
  return resposta[como]();
}

/** As letras das folhas, lidas uma vez só; se falhar, a próxima tentativa lê de novo. */
let letras = null;
function lerLetras() {
  letras ??= Promise.all(Object.entries(LETRAS).map(async ([apelido, nome]) => [apelido, lerLetra(new Uint8Array(await ler(`./${apelido}.ttf`, 'arrayBuffer')), nome)]))
    .then(Object.fromEntries)
    .catch((erro) => {
      letras = null;
      throw erro;
    });
  return letras;
}

/** Troca o ano escrito num texto, se houver um. */
const comAno = (texto, ano) => texto.replace(/\b20\d\d\b/, ano);

/**
 * Põe na página o ano que vale hoje.
 * @param {Document} pagina Página.
 * @param {string} hoje AAAA-MM-DD, no dia do aparelho.
 * @returns {Promise<void>} Termina quando os textos já foram trocados.
 */
export async function virarAno(pagina, hoje) {
  const planos = new Map((await ler('../data/planos.json', 'json')).plans.map((plano) => [plano.id, plano]));
  const datasDe = (id) => planCalendar(planos.get(id), hoje);
  const vencidos = (seletor) => [...pagina.querySelectorAll(seletor)].filter((no) => hoje > no.dataset.ate);

  for (const no of vencidos('[data-ano]')) no.textContent = datasDe(no.dataset.ano).year;
  for (const no of vencidos('[data-periodo]')) no.textContent = periodoPorExtenso(datasDe(no.dataset.periodo));

  const { anoDoTitulo } = pagina.body.dataset;
  if (anoDoTitulo) {
    const { year } = datasDe(anoDoTitulo);
    const descricao = pagina.querySelector('meta[name="description"]');
    pagina.title = comAno(pagina.title, year);
    descricao.content = comAno(descricao.content, year);
  }

  trocarDias(vencidos('.dias[data-ate]'), datasDe);
  for (const link of vencidos('a[data-folha]')) trocarFolha(pagina, link, planos.get(link.dataset.folha), datasDe(link.dataset.folha), hoje);
}

/** Datas de cada dia, na ordem. O dia livre de 29 de fevereiro entra nos anos bissextos e sai nos outros. */
function trocarDias(listas, datasDe) {
  if (!listas.length) return;
  const { year, dates } = datasDe(listas[0].dataset.plano);
  listas.forEach((lista) => lista.querySelector('.livre')?.remove());
  listas.flatMap((lista) => [...lista.querySelectorAll('time')]).forEach((dia, i) => {
    dia.dateTime = dates[i];
    dia.textContent = diaDoMes(dates[i]);
  });
  const vespera = dates.indexOf(`${year}-02-28`);
  const bissexto = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
  // Só o plano do ano inteiro pula o dia 29; nos de época, ele é um dia como os outros.
  if (!bissexto || vespera < 0 || dates[vespera + 1] !== `${year}-03-01`) return;
  const anterior = listas.flatMap((lista) => [...lista.querySelectorAll('time')])[vespera].closest('li');
  const livre = anterior.cloneNode(true);
  livre.className = 'livre';
  livre.querySelector('time').dateTime = `${year}-02-29`;
  livre.querySelector('time').textContent = diaDoMes(`${year}-02-29`);
  livre.replaceChildren(livre.querySelector('.dia'), ` ${DIA_LIVRE}`);
  anterior.after(livre);
}

/** Faz o link baixar a folha do ano novo, montada no primeiro toque. */
function trocarFolha(pagina, link, plano, datas, hoje) {
  const titulo = comAno(link.dataset.titulo, datas.year);
  const site = new URL('../', pagina.querySelector('link[rel="canonical"]').href).href;
  const [, autor] = /^Criado por (.+?)\.\s/.exec(pagina.querySelector('.autoria').textContent.trim());
  let pronta = false;
  link.download = comAno(link.download, datas.year);
  link.addEventListener('click', async (toque) => {
    if (pronta) return; // O link já é a folha nova: segue o caminho normal.
    toque.preventDefault();
    try {
      const folha = montarFolha({ plano, versao: link.dataset.versao, hoje, titulo, site, autor, letras: await lerLetras(), data: hoje });
      link.href = URL.createObjectURL(new Blob([folha], { type: 'application/pdf' }));
      pronta = true;
      avisar(pagina, link, '');
      // Em outra vez: dentro do mesmo toque, quem usa o teclado (Enter) teria este clique ignorado pelo navegador.
      setTimeout(() => link.click());
    } catch {
      avisar(pagina, link, `Não deu para montar o PDF de ${datas.year} agora. Confira a internet e toque de novo.`);
    }
  });
  // Deixa as letras lidas antes do toque; se não der, o toque tenta de novo.
  lerLetras().catch(() => {});
}

/** Aviso embaixo do link, lido também pelos leitores de tela. Sem texto, tira o que estiver lá. */
function avisar(pagina, link, texto) {
  const lugar = link.closest('p, li');
  let aviso = lugar.querySelector('[role="alert"]');
  if (!texto) {
    aviso?.remove();
    return;
  }
  if (!aviso) {
    aviso = pagina.createElement('span');
    aviso.setAttribute('role', 'alert');
    lugar.append(aviso);
  }
  aviso.textContent = texto;
}
