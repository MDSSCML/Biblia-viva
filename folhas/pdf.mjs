// Escritor de PDF do projeto: texto com a letra embutida, linhas, quadrados, código QR e links.
//
// Funciona igual no Node (tools/gerar-paginas.mjs) e no navegador (folhas/ano.mjs), sem dependências. Com os mesmos
// dados, o arquivo sai sempre igual, letra por letra: é assim que o gerador sabe quando um PDF mudou.
//
// As medidas são em pontos (1 mm = 2,8346 pontos), contadas do canto de cima, à esquerda, como se lê uma página. O PDF
// conta de baixo para cima: a conversão é feita aqui dentro.

export const MM = 72 / 25.4;
/** Letras das folhas: o apelido, que é o nome do arquivo em folhas/, e o nome dentro do PDF (o começo avisa que ela vai só com os sinais do português). */
export const LETRAS = { texto: 'AAAAAA+OpenSansFolha', forte: 'AAAAAB+OpenSansFolhaForte', titulo: 'AAAAAC+GelasioFolha' };
/** Folha A4, em pontos. */
export const A4 = { largura: 210 * MM, altura: 297 * MM };

/** Sinais que, no PDF, têm um número diferente do Unicode (tabela WinAnsi). */
const ESPECIAIS = { '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };

/** Número de um sinal na tabela do PDF. Para com um aviso se a tabela não tem o sinal. */
function codigo(sinal) {
  const numero = ESPECIAIS[sinal] ?? sinal.codePointAt(0);
  if (numero < 32 || numero > 255 || (numero > 126 && numero < 160 && !ESPECIAIS[sinal])) throw new Error(`O PDF não sabe escrever o sinal "${sinal}".`);
  return numero;
}

/** Número curto, com até duas casas. */
const num = (n) => String(Math.round(n * 100) / 100);
/** "#24503c" nas três medidas de cor do PDF, de 0 a 1. */
const cor = (hex) => [1, 3, 5].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
/** Texto escrito na página. */
const literal = (texto) => `(${[...texto].map((sinal) => String.fromCharCode(codigo(sinal))).join('').replace(/[\\()]/g, '\\$&')})`;
/** Texto da ficha do arquivo (título, assunto), que aceita qualquer sinal. */
const daFicha = (texto) => `<FEFF${Array.from(texto, (_, i) => texto.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase()}>`;

/** Bytes viram texto de um byte por letra, para montar o arquivo com texto comum. */
function emTexto(bytes) {
  let texto = '';
  for (let i = 0; i < bytes.length; i += 8192) texto += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return texto;
}

/**
 * Lê de um arquivo de letra (.ttf) as larguras e as medidas que o PDF precisa declarar.
 * @param {Uint8Array} bytes Arquivo da letra.
 * @param {string} nome Nome da letra dentro do PDF, sem espaços.
 * @returns {object} Letra pronta para criarPdf, com a função largura(texto, corpo).
 */
export function lerLetra(bytes, nome) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const onde = {};
  for (let i = 0; i < v.getUint16(4); i += 1) {
    const p = 12 + i * 16;
    onde[String.fromCharCode(...bytes.subarray(p, p + 4))] = v.getUint32(p + 8);
  }
  const { head, hhea, hmtx, cmap, 'OS/2': os2 } = onde;
  const unidade = v.getUint16(head + 18);
  const mil = (n) => Math.round((n * 1000) / unidade);

  // Tabela que liga cada sinal ao desenho dele (formato 4, a do Unicode no Windows).
  let p = 0;
  for (let i = 0; i < v.getUint16(cmap + 2); i += 1) {
    const q = cmap + 4 + i * 8;
    if (v.getUint16(q) === 3) p = cmap + v.getUint32(q + 4);
  }
  if (!p || v.getUint16(p) !== 4) throw new Error(`Letra sem a tabela de sinais esperada: ${nome}`);
  const faixas = v.getUint16(p + 6) / 2;
  const desenho = (sinal) => {
    for (let i = 0; i < faixas; i += 1) {
      const fim = p + 14 + i * 2;
      const comeco = fim + faixas * 2 + 2;
      const soma = comeco + faixas * 2;
      const salto = soma + faixas * 2;
      if (sinal > v.getUint16(fim)) continue;
      if (sinal < v.getUint16(comeco)) return 0;
      const distancia = v.getUint16(salto);
      if (!distancia) return (sinal + v.getUint16(soma)) & 0xffff;
      const achado = v.getUint16(salto + distancia + (sinal - v.getUint16(comeco)) * 2);
      return achado ? (achado + v.getUint16(soma)) & 0xffff : 0;
    }
    return 0;
  };

  const comLargura = v.getUint16(hhea + 34);
  const unicode = Object.fromEntries(Object.entries(ESPECIAIS).map(([sinal, numero]) => [numero, sinal.codePointAt(0)]));
  // Larguras dos sinais 32 a 255, em milésimos do corpo da letra; 0 = a letra não tem o sinal.
  const larguras = Array.from({ length: 224 }, (_, i) => {
    const numero = desenho(unicode[i + 32] ?? i + 32);
    return numero ? mil(v.getUint16(hmtx + Math.min(numero, comLargura - 1) * 4)) : 0;
  });
  return {
    nome,
    bytes,
    larguras,
    caixa: [0, 2, 4, 6].map((d) => mil(v.getInt16(head + 36 + d))),
    sobe: mil(v.getInt16(hhea + 4)),
    desce: mil(v.getInt16(hhea + 6)),
    maiuscula: mil(v.getInt16(os2 + 88)),
    peso: v.getUint16(os2 + 4),
    /** Largura de um texto, em pontos. Para com um aviso se a letra não tem algum sinal. */
    largura(texto, corpo) {
      let total = 0;
      for (const sinal of texto) {
        const largura = larguras[codigo(sinal) - 32];
        if (!largura) throw new Error(`A letra ${nome} não tem o sinal "${sinal}".`);
        total += largura;
      }
      return (total * corpo) / 1000;
    },
  };
}

/**
 * Começa um PDF.
 * @param {object} opcoes
 * @param {Object<string, object>} opcoes.letras Letras por apelido, feitas com lerLetra. A primeira é a comum.
 * @param {{titulo: string, assunto: string, palavras: string, autor: string, data: string}} opcoes.ficha
 *   Ficha do arquivo; o Google lê o título. data: AAAA-MM-DD da última mudança.
 * @returns {{pagina: () => object, gravar: () => Uint8Array}} O PDF: pagina() abre uma folha para desenhar.
 */
export function criarPdf({ letras, ficha, tamanho = A4 }) {
  const paginas = [];
  const comum = Object.keys(letras)[0];

  function pagina() {
    const ordens = [];
    const links = [];
    paginas.push({ ordens, links });
    const Y = (y) => num(tamanho.altura - y);
    // O PDF guarda a cor, a letra e a grossura em uso: cada uma só é escrita de novo quando muda.
    const emUso = {};
    const usar = (oque, ordem) => {
      if (emUso[oque] === ordem) return;
      emUso[oque] = ordem;
      ordens.push(ordem);
    };

    const folha = {
      /**
       * Escreve uma linha.
       * @param {number} x Começo, meio ou fim da linha, conforme o lado.
       * @param {number} y Altura da base das letras.
       * @param {string} texto Texto.
       * @param {{letra?: string, corpo?: number, tinta?: string, lado?: 'esquerda'|'meio'|'direita', cabe?: number}} [jeito]
       *   cabe: largura disponível. Texto um pouco maior é apertado de leve (até 10%), nunca cortado; maior que isso, para com um aviso.
       * @returns {number} Onde a linha termina.
       */
      texto(x, y, texto, { letra = comum, corpo = 9, tinta = '#000000', lado = 'esquerda', cabe = Infinity } = {}) {
        const natural = letras[letra].largura(texto, corpo);
        const aperto = natural > cabe ? cabe / natural : 1;
        if (aperto < 0.9) throw new Error(`O texto não cabe na folha: "${texto}" (${Math.round(natural)} de ${Math.round(cabe)} pontos)`);
        const largura = natural * aperto;
        const comeco = lado === 'direita' ? x - largura : lado === 'meio' ? x - largura / 2 : x;
        usar('tinta', `${cor(tinta)} rg`);
        ordens.push('BT');
        usar('letra', `/${letra} ${num(corpo)} Tf`);
        usar('aperto', `${num(aperto * 100)} Tz`);
        ordens.push(`${num(comeco)} ${Y(y)} Td ${literal(texto)} Tj`, 'ET');
        return comeco + largura;
      },
      /**
       * Parágrafo: quebra o texto na largura dada.
       * @returns {number} Altura da próxima linha.
       */
      paragrafo(x, y, texto, { largura, entrelinha, ...jeito }) {
        const { letra = comum, corpo = 9 } = jeito;
        let linha = '';
        for (const palavra of texto.split(' ')) {
          const maior = linha ? `${linha} ${palavra}` : palavra;
          if (linha && letras[letra].largura(maior, corpo) > largura) {
            folha.texto(x, y, linha, jeito);
            y += entrelinha;
            linha = palavra;
          } else linha = maior;
        }
        folha.texto(x, y, linha, { ...jeito, cabe: largura });
        return y + entrelinha;
      },
      /** Linha reta. */
      linha(x1, y1, x2, y2, { tinta = '#000000', grossura = 0.5 } = {}) {
        usar('traço', `${cor(tinta)} RG`);
        usar('grossura', `${num(grossura)} w`);
        ordens.push(`${num(x1)} ${Y(y1)} m ${num(x2)} ${Y(y2)} l S`);
      },
      /** Quadrado vazio, para marcar à caneta. */
      quadrado(x, y, lado, { tinta = '#000000', grossura = 0.6 } = {}) {
        usar('traço', `${cor(tinta)} RG`);
        usar('grossura', `${num(grossura)} w`);
        ordens.push(`${num(x)} ${Y(y + lado)} ${num(lado)} ${num(lado)} re S`);
      },
      /** Código QR: os pontos vizinhos de uma linha viram um retângulo só, para não sobrar risco branco entre eles. */
      pontos(x, y, lado, matriz, tinta = '#000000') {
        const ponto = lado / matriz.length;
        const tres = (n) => String(Math.round(n * 1000) / 1000);
        const retangulos = [];
        matriz.forEach((linha, l) => {
          for (let c = 0; c < linha.length; c += 1) {
            if (!linha[c]) continue;
            let fim = c;
            while (linha[fim]) fim += 1;
            retangulos.push(`${tres(x + c * ponto)} ${tres(tamanho.altura - y - (l + 1) * ponto)} ${tres((fim - c) * ponto)} ${tres(ponto * 1.01)} re`);
            c = fim;
          }
        });
        usar('tinta', `${cor(tinta)} rg`);
        ordens.push(`${retangulos.join(' ')} f`);
      },
      /** Área que abre um endereço, para quem lê o PDF na tela. */
      link(x, y, largura, altura, endereco) {
        links.push({ quadro: [x, tamanho.altura - y - altura, x + largura, tamanho.altura - y].map(num).join(' '), endereco });
      },
    };
    return folha;
  }

  function gravar() {
    const objetos = [];
    const novo = (conteudo) => objetos.push(conteudo);
    const ref = (numero) => `${numero} 0 R`;
    const fluxo = (conteudo, extra = '') => `<< /Length ${conteudo.length}${extra} >>\nstream\n${conteudo}\nendstream`;
    const catalogo = novo('');
    const lista = novo('');
    const fontes = Object.entries(letras).map(([apelido, letra]) => {
      const arquivo = novo(fluxo(emTexto(letra.bytes), ` /Length1 ${letra.bytes.length}`));
      const medidas = novo(`<< /Type /FontDescriptor /FontName /${letra.nome} /Flags 32 /FontBBox [${letra.caixa.join(' ')}] /ItalicAngle 0 /Ascent ${letra.sobe} /Descent ${letra.desce} /CapHeight ${letra.maiuscula} /StemV ${letra.peso > 600 ? 140 : 80} /FontFile2 ${ref(arquivo)} >>`);
      return `/${apelido} ${ref(novo(`<< /Type /Font /Subtype /TrueType /BaseFont /${letra.nome} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${letra.larguras.join(' ')}] /FontDescriptor ${ref(medidas)} >>`))}`;
    });
    const recursos = novo(`<< /Font << ${fontes.join(' ')} >> >>`);
    const folhas = paginas.map(({ ordens, links }) => {
      const conteudo = novo(fluxo(ordens.join('\n')));
      const areas = links.map(({ quadro, endereco }) => ref(novo(`<< /Type /Annot /Subtype /Link /Rect [${quadro}] /Border [0 0 0] /A << /S /URI /URI ${literal(endereco)} >> >>`)));
      return ref(novo(`<< /Type /Page /Parent ${ref(lista)} /MediaBox [0 0 ${num(tamanho.largura)} ${num(tamanho.altura)}] /Resources ${ref(recursos)} /Contents ${ref(conteudo)}${areas.length ? ` /Annots [${areas.join(' ')}]` : ''} >>`));
    });
    objetos[lista - 1] = `<< /Type /Pages /Count ${folhas.length} /Kids [${folhas.join(' ')}] >>`;
    // O título aparece no alto da janela, e a impressora que imprime dos dois lados já começa nesse modo.
    objetos[catalogo - 1] = `<< /Type /Catalog /Pages ${ref(lista)} /Lang (pt-BR) /ViewerPreferences << /DisplayDocTitle true${folhas.length > 1 ? ' /Duplex /DuplexFlipLongEdge' : ''} >> >>`;
    const sobre = novo(`<< /Title ${daFicha(ficha.titulo)} /Subject ${daFicha(ficha.assunto)} /Keywords ${daFicha(ficha.palavras)} /Author ${daFicha(ficha.autor)} /ModDate (D:${ficha.data.replace(/-/g, '')}) >>`);

    // A segunda linha, com sinais fora do alfabeto, avisa aos programas que o arquivo não é texto comum.
    let arquivo = '%PDF-1.7\n%\xe2\xe3\xcf\xd3\n';
    const comecos = objetos.map((conteudo, i) => {
      const comeco = arquivo.length;
      arquivo += `${i + 1} 0 obj\n${conteudo}\nendobj\n`;
      return comeco;
    });
    const indice = arquivo.length;
    arquivo += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${comecos.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}`;
    arquivo += `trailer\n<< /Size ${objetos.length + 1} /Root ${ref(catalogo)} /Info ${ref(sobre)} >>\nstartxref\n${indice}\n%%EOF\n`;
    return Uint8Array.from(arquivo, (letra) => letra.charCodeAt(0));
  }

  return { pagina, gravar };
}
