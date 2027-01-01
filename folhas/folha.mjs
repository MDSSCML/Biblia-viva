// Folhas para imprimir dos planos de leitura, em PDF.
//
// Funciona igual no Node (tools/gerar-paginas.mjs grava os PDFs de planos/) e no navegador (folhas/ano.mjs monta o do
// ano novo na hora de baixar). As leituras são as do app (data/planos.json), e as datas, as de planCalendar.
//
// São quatro desenhos:
// - datas: a Bíblia em 1 ano numa folha, frente e verso, com as datas do ano e os domingos em negrito;
// - sem-datas: a mesma folha, com os dias de 1 a 365, para começar quando quiser;
// - letra-grande: a Bíblia em 1 ano em três folhas, dois meses de cada lado;
// - lista: os outros planos, em uma página, com linhas para escrever quando sobra espaço.
import { planCalendar } from '../src/plans.mjs';
import { MM, criarPdf } from './pdf.mjs';
import { codigoQr } from './qr.mjs';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** Na folha sem datas, doze blocos quase iguais somam os 365 dias. */
const BLOCOS_SEM_DATAS = [31, 30, 31, 30, 31, 30, 31, 30, 31, 30, 30, 30];

// Cores que continuam boas numa impressora preto e branco. Sem fundo nenhum, para gastar pouca tinta.
const VERDE = '#24503c';
const TEXTO = '#141414';
const SUAVE = '#555555';
const TRACO = '#9a9a9a';
const CAIXA = '#4a4a4a';
const PAUTA = '#c4c4c4';

/** Margens: a maioria das impressoras de casa não imprime até a beirada. */
const ESQUERDA = 9 * MM;
const DIREITA = 201 * MM;
const LARGURA = DIREITA - ESQUERDA;
/** Três colunas que não encostam nas dobras, que ficam a 70 e a 140 mm. */
const COLUNAS = [9, 76.5, 144].map((x) => x * MM);
const COLUNA = 57 * MM;
const MEIO = 148.5 * MM;
const RODAPE = 273.6 * MM;
const TOPO_DA_LISTA = 27 * MM;
/** Espaço entre as linhas de escrever: o de um caderno comum. */
const ENTRE_LINHAS = 19;

/** Desenhos de cada plano, na ordem em que aparecem na página. */
export const versoesDaFolha = (plano) => (plano.id === 'biblia-1-ano' ? ['datas', 'sem-datas', 'letra-grande'] : ['lista']);
/** Endereço do PDF dentro do site. Depois de publicado, não muda: os links que as pessoas guardaram dependem dele. */
export const arquivoDaFolha = (pagina, versao) => `planos/plano-de-leitura-${pagina}${['datas', 'lista'].includes(versao) ? '' : `-${versao}`}.pdf`;

const diaDaSemana = (data) => new Date(`${data}T12:00:00Z`).getUTCDay();
const numeroDoDia = (data) => Number(data.slice(8));
/** "2027-02-10" vira "10 de fevereiro", com "1º" no primeiro dia do mês. */
export const diaDoMes = (data) => `${numeroDoDia(data) === 1 ? '1º' : numeroDoDia(data)} de ${MESES[Number(data.slice(5, 7)) - 1].toLowerCase()}`;
/** Datas de um plano em poucas palavras, para a página dele: "Em 2027, de 10 de fevereiro a 21 de março." */
export const periodoPorExtenso = ({ year, dates }) => `Em ${year}, de ${diaDoMes(dates[0])} a ${diaDoMes(dates.at(-1))}.`;
/** O que aparece em 29 de fevereiro, na folha e na página. */
export const DIA_LIVRE = 'Dia livre, sem leitura nova';
/** "Cantares de Salomão" não cabe na coluna; a maioria das Bíblias traz só "Cantares". */
const curto = (nome) => nome.replace(/^Cantares de Salomão$/, 'Cantares');

/** "Êxodo 40 e Levítico 1–2" em partes: [["Êxodo", 40, 40], ["Levítico", 1, 2]]. */
const partesDaLeitura = (label) => label.split(/, | e /).map((parte) => {
  const [, nome, de, ate = de] = /^(.+) (\d+)(?:–(\d+))?$/.exec(parte);
  return [curto(nome), de, ate];
});

/**
 * Leitura do dia em poucas letras. Como a ordem é a da Bíblia, o começo e o fim bastam: "Êxodo 40 a Levítico 2".
 * @param {string} label Leitura como está em data/planos.json.
 * @returns {string} Texto curto.
 */
export function leituraCurta(label) {
  const partes = partesDaLeitura(label);
  const [primeiro, de] = partes[0];
  const [ultimo, , ate] = partes.at(-1);
  if (partes.length > 1) return `${primeiro} ${de} a ${ultimo} ${ate}`;
  return de === ate ? `${primeiro === 'Salmos' ? 'Salmo' : primeiro} ${de}` : `${primeiro} ${de} a ${ate}`;
}

/** Livros de um bloco de dias: "Gênesis a Êxodo". */
function livrosDe(dias) {
  const primeiro = partesDaLeitura(dias[0].label)[0][0];
  const ultimo = partesDaLeitura(dias.at(-1).label).at(-1)[0];
  return primeiro === ultimo ? primeiro : `${primeiro} a ${ultimo}`;
}

/**
 * Os doze meses do plano da Bíblia em 1 ano, prontos para desenhar.
 * @param {object} plano Plano de data/planos.json.
 * @param {object|null} calendario Datas do ano (planCalendar), ou null na folha sem datas.
 * @returns {Array<{nome: string, livros: string, dias: Array<object>}>} Meses.
 */
function mesesDoAno(plano, calendario) {
  let feitos = 0;
  if (!calendario) {
    return BLOCOS_SEM_DATAS.map((quantos, i) => {
      const dias = plano.days.slice(feitos, feitos + quantos);
      const bloco = {
        nome: `${i + 1}º mês`,
        livros: livrosDe(dias),
        dias: dias.map((dia, d) => ({ numero: feitos + d + 1, texto: leituraCurta(dia.label), respiro: d > 0 && (feitos + d) % 7 === 0 })),
      };
      feitos += quantos;
      return bloco;
    });
  }
  return MESES.map((nome, mes) => {
    const quantos = new Date(Date.UTC(calendario.year, mes + 1, 0)).getUTCDate();
    const lidos = [];
    const dias = Array.from({ length: quantos }, (_, d) => {
      const data = `${calendario.year}-${String(mes + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`;
      const domingo = diaDaSemana(data) === 0;
      const dia = { numero: d + 1, forte: domingo, respiro: domingo && d > 0 };
      // Dia sem leitura: 29 de fevereiro, nos anos bissextos.
      if (calendario.dates[feitos] !== data) return { ...dia, livre: true, texto: DIA_LIVRE };
      lidos.push(plano.days[feitos]);
      feitos += 1;
      return { ...dia, texto: leituraCurta(lidos.at(-1).label) };
    });
    return { nome, livros: livrosDe(lidos), dias };
  });
}

/** Maior letra, de 0,2 em 0,2, em que o texto cabe na largura. */
function corpoQueCabe(letra, texto, largura, maior, menor) {
  let corpo = maior;
  while (corpo > menor && letra.largura(texto, corpo) > largura) corpo = Math.round((corpo - 0.2) * 10) / 10;
  return corpo;
}

/**
 * Medidas da folha dos planos mais curtos: uma coluna quando cada dia tem assunto; senão, duas ou três.
 * @param {object} plano Plano de data/planos.json.
 * @returns {{colunas: number, porColuna: number, altura: number, linhas: number}} altura: de cada dia, em pontos;
 *   linhas: quantas sobram em cada dia para escrever.
 */
export function medidasDaLista(plano) {
  const total = plano.days.length;
  const colunas = plano.days.some(({ about }) => about) ? 1 : total > 60 ? 3 : 2;
  const porColuna = Math.ceil(total / colunas);
  const altura = (RODAPE - 5 * MM - TOPO_DA_LISTA) / porColuna;
  return { colunas, porColuna, altura, linhas: Math.max(0, Math.min(3, Math.floor((altura - 21) / ENTRE_LINHAS))) };
}

/** Linha para escrever a data de começo, encostada na direita. Devolve a largura que ela ocupa. */
function comeceiEm(p, letras, x, y, corpo) {
  const linha = 34 * MM;
  p.linha(x - linha, y + 1.5, x, y + 1.5, { tinta: CAIXA, grossura: 0.6 });
  p.texto(x - linha - 5, y, 'Comecei em', { corpo, tinta: SUAVE, lado: 'direita' });
  return letras.texto.largura('Comecei em', corpo) + linha + 5;
}

/**
 * Monta uma folha.
 * @param {object} opcoes
 * @param {object} opcoes.plano Plano de data/planos.json.
 * @param {'datas'|'sem-datas'|'letra-grande'|'lista'} opcoes.versao Desenho.
 * @param {string} opcoes.hoje AAAA-MM-DD: decide o ano das datas.
 * @param {string} opcoes.titulo Título da folha, já com o ano.
 * @param {string} opcoes.site Endereço do site, terminado em barra.
 * @param {string} opcoes.autor Quem criou o app.
 * @param {{texto: object, forte: object, titulo: object}} opcoes.letras Letras lidas com lerLetra.
 * @param {string} opcoes.data AAAA-MM-DD que fica na ficha do arquivo (última mudança).
 * @returns {Uint8Array} O PDF.
 */
export function montarFolha({ plano, versao, hoje, titulo, site, autor, letras, data }) {
  const calendario = versao === 'sem-datas' ? null : planCalendar(plano, hoje);
  const total = plano.days.length;
  const endereco = `${site}?plano=${plano.id}`;
  const qr = codigoQr(endereco);
  const pdf = criarPdf({
    letras,
    ficha: {
      titulo: `${titulo}${versao === 'sem-datas' ? ', sem datas' : versao === 'letra-grande' ? ', com letra grande' : ''} (PDF para imprimir)`,
      assunto: `${plano.description} Folha A4 com quadradinhos para marcar cada dia.`,
      palavras: 'plano de leitura da Bíblia, PDF, para imprimir, grátis',
      autor: 'Bíblia Viva',
      data,
    },
  });
  const doCelular = ['Leia e ouça no celular', 'Aponte a câmera ou toque aqui. É grátis e sem cadastro.'];
  const atraso = ['Perdeu um dia?', calendario ? 'Não volte correndo. Leia o de hoje e recupere o outro quando der.' : 'Não precisa correr. Continue do dia em que você parou.'];
  const assinatura = ['Bíblia Viva', `Criado por ${autor}. Pode copiar e distribuir à vontade. ${site.replace(/^https:\/\/|\/$/g, '')}`];

  /** Título, à esquerda, e o que fica no outro lado dele. */
  function cabeca(p, { corpo = 20, direita = '', sub, corpoDoSub = 8.2, espaco = LARGURA, espacoDoSub = LARGURA }) {
    let daDireita = 0;
    if (direita) {
      p.texto(DIREITA, 15 * MM, direita, { letra: 'titulo', corpo: corpo * 0.57, tinta: VERDE, lado: 'direita' });
      daDireita = letras.titulo.largura(direita, corpo * 0.57) + 14;
    }
    p.texto(ESQUERDA, 15 * MM, titulo, { letra: 'titulo', corpo: corpoQueCabe(letras.titulo, titulo, espaco - daDireita, corpo, 13), tinta: VERDE });
    p.texto(ESQUERDA, 15 * MM + corpoDoSub + 6.6, sub, { corpo: corpoDoSub, tinta: SUAVE, cabe: espacoDoSub });
  }

  /** Rodapé: o código QR e uma informação útil por coluna. */
  function rodape(p, notas) {
    const lado = 16 * MM;
    p.linha(ESQUERDA, RODAPE - 2 * MM, DIREITA, RODAPE - 2 * MM, { tinta: TRACO });
    p.pontos(COLUNAS[0], RODAPE, lado, qr);
    p.link(COLUNAS[0], RODAPE, COLUNA, lado, endereco);
    [doCelular, ...notas].forEach(([cabecalho, texto], i) => {
      const x = COLUNAS[i] + (i ? 0 : lado + 3.2 * MM);
      p.texto(x, RODAPE + 9, cabecalho, { letra: 'forte', corpo: 8.2, tinta: VERDE });
      p.paragrafo(x, RODAPE + 19.5, texto, { corpo: 8, tinta: TEXTO, largura: COLUNAS[i] + COLUNA - x, entrelinha: 9.9 });
      if (texto === assinatura[1]) p.link(COLUNAS[i], RODAPE, COLUNA, lado, site);
    });
  }

  /** Um mês: nome, livros e um dia por linha, com o quadradinho, o número e a leitura. */
  function mes(p, bloco, x, y, { largura, corpo, entrelinha, respiro, doNome, numero, leitura, quadrado }) {
    p.texto(x, y, bloco.nome, { letra: 'titulo', corpo: doNome, tinta: VERDE });
    p.texto(x + largura, y, bloco.livros, { corpo: corpo * 0.87, tinta: SUAVE, lado: 'direita' });
    p.linha(x, y + doNome * 0.29, x + largura, y + doNome * 0.29, { tinta: VERDE, grossura: 0.7 });
    let linha = y + doNome * 0.29 + entrelinha * 1.06;
    for (const dia of bloco.dias) {
      if (dia.respiro) linha += respiro;
      if (!dia.livre) p.quadrado(x + 0.4, linha - corpo * 0.76, quadrado, { tinta: CAIXA, grossura: quadrado / 10.5 });
      p.texto(x + numero, linha, String(dia.numero), { letra: dia.forte ? 'forte' : 'texto', corpo, tinta: dia.forte ? TEXTO : SUAVE, lado: 'direita' });
      p.texto(x + leitura, linha, dia.texto, { corpo, tinta: dia.livre ? SUAVE : TEXTO, cabe: largura - leitura });
      linha += entrelinha;
    }
    return linha;
  }

  if (versao === 'datas' || versao === 'sem-datas') {
    const meses = mesesDoAno(plano, calendario);
    // Os números da folha sem datas vão até 365 e pedem um pouco mais de lugar.
    const medidas = { largura: COLUNA, corpo: 8.8, entrelinha: 10, respiro: 2.2, doNome: 12.5, numero: calendario ? 20.5 : 24.5, leitura: calendario ? 29 : 31, quadrado: 6.9 };
    for (const lado of [0, 1]) {
      const p = pdf.pagina();
      const espaco = calendario || lado ? LARGURA : LARGURA - comeceiEm(p, letras, DIREITA, 15 * MM, 9.5) - 14;
      cabeca(p, {
        espaco,
        direita: calendario ? ['Janeiro a junho', 'Julho a dezembro'][lado] : lado ? `Dias ${meses[6].dias[0].numero} a ${total}` : '',
        sub: `De Gênesis a Apocalipse em ${total} dias, uns ${plano.minutesPerDay} minutos por dia. ${calendario ? 'Marque o quadradinho quando terminar. Os domingos estão em negrito.' : 'Comece em qualquer dia e marque o quadradinho quando terminar.'}`,
      });
      // Marcas de dobra, pequenas, na beirada.
      for (const x of [70, 140]) for (const y of [4.5, 290]) p.linha(x * MM, y * MM, x * MM, (y + 2.5) * MM, { tinta: TRACO, grossura: 0.6 });
      for (const x of [4, 203.5]) p.linha(x * MM, MEIO, (x + 2.5) * MM, MEIO, { tinta: TRACO, grossura: 0.6 });
      meses.slice(lado * 6, lado * 6 + 6).forEach((bloco, i) => mes(p, bloco, COLUNAS[i % 3], (i < 3 ? 27 : 154.6) * MM, medidas));
      rodape(p, lado ? [['Para toda a igreja', 'Imprima quantas quiser, para a família, a célula ou a igreja.'], assinatura] : [atraso, ['Para guardar na Bíblia', 'Dobre nas marcas: em três e ao meio.']]);
    }
    return pdf.gravar();
  }

  if (versao === 'letra-grande') {
    const meses = mesesDoAno(plano, calendario);
    const largura = 91 * MM;
    for (let folha = 0; folha < 6; folha += 1) {
      const p = pdf.pagina();
      const [um, dois] = meses.slice(folha * 2, folha * 2 + 2);
      cabeca(p, { corpo: 22, direita: `${um.nome} e ${dois.nome.toLowerCase()}`, corpoDoSub: 11, sub: `Uns ${plano.minutesPerDay} minutos por dia. Marque o quadradinho quando terminar. Os domingos estão em negrito.` });
      [um, dois].forEach((bloco, i) => mes(p, bloco, ESQUERDA + i * (LARGURA - largura), 33 * MM, { largura, corpo: 14, entrelinha: 20.2, respiro: 3.6, doNome: 19, numero: 33, leitura: 45, quadrado: 11 }));
      const lado = 15 * MM;
      p.linha(ESQUERDA, 272 * MM, DIREITA, 272 * MM, { tinta: TRACO });
      p.pontos(ESQUERDA, 274.4 * MM, lado, qr);
      p.link(ESQUERDA, 274.4 * MM, LARGURA / 2, lado, endereco);
      p.texto(ESQUERDA + lado + 10, 279.8 * MM, 'Leia e ouça no celular', { letra: 'forte', corpo: 11, tinta: VERDE });
      p.texto(ESQUERDA + lado + 10, 284.8 * MM, 'Aponte a câmera ou toque aqui.', { corpo: 11, tinta: TEXTO });
      p.texto(DIREITA, 279.8 * MM, `Bíblia Viva, página ${folha + 1} de 6`, { letra: 'forte', corpo: 11, tinta: VERDE, lado: 'direita' });
      p.texto(DIREITA, 284.8 * MM, `Criado por ${autor}. Pode copiar e distribuir.`, { corpo: 11, tinta: TEXTO, lado: 'direita' });
      p.link(ESQUERDA + LARGURA / 2, 274.4 * MM, LARGURA / 2, lado, site);
    }
    return pdf.gravar();
  }

  // Lista: os planos mais curtos, em uma página.
  const p = pdf.pagina();
  const { colunas, porColuna, altura, linhas } = medidasDaLista(plano);
  const vao = 10 * MM;
  const largura = (LARGURA - vao * (colunas - 1)) / colunas;
  const corpo = altura > 30 ? 12 : 10.2;
  const caixa = corpo * 0.84;
  const dias = plano.days.map(({ label, about }, i) => ({
    nome: calendario ? `${SEMANA[diaDaSemana(calendario.dates[i])]}, ${diaDoMes(calendario.dates[i])}` : `Dia ${i + 1}`,
    leitura: leituraCurta(label),
    assunto: about,
  }));
  // Três colunas dentro de cada dia, alinhadas na folha inteira: a data, a leitura e o assunto.
  const daData = caixa + 8;
  const daLeitura = daData + Math.max(...dias.map(({ nome }) => letras.texto.largura(nome, corpo))) + 12;
  const doAssunto = daLeitura + Math.max(...dias.map(({ leitura }) => letras.forte.largura(leitura, corpo))) + 14;
  const periodo = calendario ? `, de ${diaDoMes(calendario.dates[0])} a ${diaDoMes(calendario.dates.at(-1))} de ${calendario.year}` : '';
  cabeca(p, {
    corpoDoSub: 9.2,
    sub: `${total} dias, uns ${plano.minutesPerDay} minutos por dia${periodo}. ${calendario ? 'Marque o quadradinho quando terminar.' : 'Comece em qualquer dia e marque o quadradinho.'}`,
    espacoDoSub: calendario ? LARGURA : LARGURA - comeceiEm(p, letras, DIREITA, 15 * MM + 15.8, 9.5) - 14,
  });
  dias.forEach(({ nome, leitura, assunto }, i) => {
    const x = ESQUERDA + Math.floor(i / porColuna) * (largura + vao);
    const y = TOPO_DA_LISTA + (i % porColuna) * altura;
    // Leitura que não cabe na coluna vai em duas linhas: "Colossenses 1 a" e "1 Tessalonicenses 1".
    const [comeco, fim] = leitura.split(' a ');
    const escrita = letras.forte.largura(leitura, corpo) <= largura - daLeitura ? [leitura] : [`${comeco} a`, fim];
    const base = linhas ? y + 17 : y + altura / 2 + corpo * 0.36 - (escrita.length - 1) * corpo * 0.5;
    // Onde há linhas para escrever, elas mesmas separam os dias.
    if (!linhas) p.linha(x, y, x + largura, y, { tinta: TRACO, grossura: 0.4 });
    p.quadrado(x + 0.4, base - caixa * 0.88, caixa, { tinta: CAIXA, grossura: 0.8 });
    p.texto(x + daData, base, nome, { corpo, tinta: SUAVE });
    escrita.forEach((linha, n) => p.texto(x + daLeitura, base + n * corpo * 1.02, linha, { letra: 'forte', corpo, tinta: TEXTO, cabe: largura - daLeitura }));
    if (assunto) p.texto(x + doAssunto, base, assunto, { corpo, tinta: TEXTO, cabe: largura - doAssunto });
    for (let n = 1; n <= linhas; n += 1) p.linha(x + daData, base + n * ENTRE_LINHAS, x + largura, base + n * ENTRE_LINHAS, { tinta: PAUTA, grossura: 0.4 });
  });
  rodape(p, [linhas ? ['Para que servem as linhas', 'Anote a frase que mais falou com você.'] : atraso, assinatura]);
  return pdf.gravar();
}
