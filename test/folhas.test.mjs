// Folhas para imprimir dos planos de leitura: as datas de cada ano, o desenho, o escritor de PDF e o código QR.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIA_LIVRE, arquivoDaFolha, leituraCurta, medidasDaLista, montarFolha, periodoPorExtenso, versoesDaFolha } from '../folhas/folha.mjs';
import { A4, LETRAS, MM, criarPdf, lerLetra } from '../folhas/pdf.mjs';
import { codigoQr } from '../folhas/qr.mjs';
import { planCalendar } from '../src/plans.mjs';
import { lerDados } from '../tools/paginas/site.mjs';

const root = new URL('../', import.meta.url);
const { planos, corpus, nomes, letrasDaFolha: letras } = lerDados(root);
const doAno = planos.find(({ id }) => id === 'biblia-1-ano');
const site = 'https://exemplo.com/app/';
const folha = (plano, versao, hoje, titulo = 'Título da folha') => Buffer.from(montarFolha({ plano, versao, hoje, titulo, site, autor: 'Fulano', letras, data: hoje }));

/**
 * Lê de volta o que está escrito num PDF feito por folhas/pdf.mjs: página, lugar (em pontos, do canto de cima), letra,
 * tamanho, texto e largura de cada linha.
 */
function lerPdf(bytes) {
  const texto = bytes.toString('latin1');
  const especiais = { '\x85': '…', '\x91': '‘', '\x92': '’', '\x93': '“', '\x94': '”', '\x96': '–', '\x97': '—' };
  return [...texto.matchAll(/stream\n((?:[\d.]+ [\d.]+ [\d.]+ (?:rg|RG)\n)[\s\S]*?)\nendstream/g)].flatMap(([, conteudo], pagina) => {
    let letra = '';
    let corpo = 0;
    let aperto = 1;
    return conteudo.split('\n').flatMap((ordem) => {
      const fonte = /^\/(\w+) ([\d.]+) Tf$/.exec(ordem);
      if (fonte) [letra, corpo] = [fonte[1], Number(fonte[2])];
      const apertado = /^([\d.]+) Tz$/.exec(ordem);
      if (apertado) aperto = Number(apertado[1]) / 100;
      const escrito = /^([\d.]+) ([\d.]+) Td \((.*)\) Tj$/.exec(ordem);
      if (!escrito) return [];
      const limpo = escrito[3].replace(/\\([\\()])/g, '$1').replace(/[\x80-\x9f]/g, (sinal) => especiais[sinal]);
      return [{ pagina: pagina + 1, x: Number(escrito[1]), y: A4.altura - Number(escrito[2]), letra, corpo, texto: limpo, largura: letras[letra].largura(limpo, corpo) * aperto }];
    });
  });
}

/** Junta o que está na mesma altura e na mesma coluna: [número, leitura]. */
function linhasDoAno(escritos, corpo) {
  const numeros = escritos.filter((item) => item.corpo === corpo && /^\d{1,3}$/.test(item.texto));
  return numeros.map((numero) => {
    const leitura = escritos.find((item) => item !== numero && item.pagina === numero.pagina && Math.abs(item.y - numero.y) < 0.02 && item.x > numero.x && item.x - numero.x < 35);
    return { numero: Number(numero.texto), domingo: numero.letra === 'forte', leitura: leitura?.texto, y: numero.y };
  });
}

/** Capítulos de uma sequência de leituras ("Êxodo 40 a Levítico 2"), na ordem; para se algum for pulado ou repetido. */
function capitulosLidos(leituras) {
  const todos = [...corpus].flatMap(([id, capitulos]) => [...capitulos.keys()].map((capitulo) => `${nomes.get(id).replace(' de Salomão', '')} ${capitulo}`));
  let proximo = 0;
  for (const leitura of leituras) {
    const partes = /^(.+?) (\d+)(?: a (?:(.+) )?(\d+))?$/.exec(leitura.replace(/^Salmo (?=\d)/, 'Salmos '));
    assert.ok(partes, leitura);
    const [, livro, de, outro = livro, ate = de] = partes;
    assert.equal(todos[proximo], `${livro} ${de}`, leitura);
    proximo = todos.indexOf(`${outro} ${ate}`) + 1;
    assert.ok(proximo > 0, leitura);
  }
  return proximo;
}

/* ---------- Datas ---------- */

test('datas do plano do ano: de janeiro a novembro, as deste ano; em dezembro, já as do ano que vem', () => {
  for (const [hoje, ano] of [['2027-01-01', 2027], ['2027-11-30', 2027], ['2027-12-01', 2028], ['2028-01-01', 2028], ['2028-12-31', 2029]]) {
    const { year, dates, until } = planCalendar(doAno, hoje);
    assert.deepEqual([year, dates.length, dates[0], dates.at(-1), until], [ano, 365, `${ano}-01-01`, `${ano}-12-31`, `${ano}-11-30`], hoje);
    // A mesma data tem a mesma leitura todo ano; 29 de fevereiro não entra.
    assert.equal(dates.indexOf(`${ano}-03-01`), 59);
    assert.ok(!dates.includes(`${ano}-02-29`));
    assert.ok(hoje <= until);
  }
});

test('datas das épocas: as da próxima vez, e as do ano seguinte a partir do dia depois do fim', () => {
  const datas = (id, hoje) => planCalendar(planos.find((plano) => plano.id === id), hoje);
  assert.deepEqual([datas('quaresma-40', '2027-01-01').dates[0], datas('quaresma-40', '2027-01-01').until], ['2027-02-10', '2027-03-21']);
  assert.equal(datas('quaresma-40', '2027-03-21').year, 2027);
  assert.deepEqual([datas('quaresma-40', '2027-03-22').year, datas('quaresma-40', '2027-03-22').dates[0]], [2028, '2028-03-01']);
  assert.equal(datas('semana-santa-8', '2028-01-01').until, '2028-04-16');
  assert.deepEqual([datas('natal-7', '2027-12-24').year, datas('natal-7', '2027-12-25').year], [2027, 2028]);
  assert.equal(periodoPorExtenso(datas('maes-7', '2027-05-01')), 'Em 2027, de 3 de maio a 9 de maio.');
  // Ano bissexto: numa época, 29 de fevereiro é um dia como os outros. Em 2028 a Quaresma começa em março; em 2032, antes.
  assert.ok(datas('quaresma-40', '2032-01-01').dates.includes('2032-02-29'));
  // Plano sem data começa em qualquer dia.
  for (const id of ['marcos-16', 'salmos-30', 'proverbios-31', 'nt-90', 'ansiedade-7', 'esperanca-7']) assert.equal(datas(id, '2027-01-01'), null, id);
});

/* ---------- Folha da Bíblia em 1 ano ---------- */

test('folha do ano: os 365 dias e os 1.189 capítulos, na ordem, com os domingos em negrito', () => {
  for (const [hoje, ano] of [['2027-06-01', 2027], ['2027-12-31', 2028], ['2029-02-01', 2029], ['2030-12-01', 2031]]) {
    for (const [versao, corpo, paginas] of [['datas', 8.8, 2], ['letra-grande', 14, 6]]) {
      const escritos = lerPdf(folha(doAno, versao, hoje));
      assert.equal(Math.max(...escritos.map(({ pagina }) => pagina)), paginas);
      const linhas = linhasDoAno(escritos, corpo);
      const dias = Array.from({ length: (Date.UTC(ano + 1, 0, 1) - Date.UTC(ano, 0, 1)) / 86400000 }, (_, i) => new Date(Date.UTC(ano, 0, 1 + i)));
      assert.deepEqual(linhas.map(({ numero }) => numero), dias.map((dia) => dia.getUTCDate()), `${versao} ${ano}`);
      assert.deepEqual(linhas.map(({ domingo }) => domingo), dias.map((dia) => dia.getUTCDay() === 0), `${versao} ${ano}`);
      const livres = linhas.filter(({ leitura }) => leitura === DIA_LIVRE);
      assert.deepEqual(livres.map(({ numero }) => numero), ano % 4 ? [] : [29], `${versao} ${ano}`);
      assert.equal(capitulosLidos(linhas.filter((linha) => !livres.includes(linha)).map(({ leitura }) => leitura)), 1189, `${versao} ${ano}`);
      for (const mes of ['Janeiro', 'Junho', 'Dezembro']) assert.ok(escritos.some(({ texto, letra }) => texto === mes && letra === 'titulo'), mes);
    }
  }
});

test('folha sem datas: dias de 1 a 365, igual em qualquer ano', () => {
  const uma = folha(doAno, 'sem-datas', '2027-01-01');
  const linhas = linhasDoAno(lerPdf(uma), 8.8);
  assert.deepEqual(linhas.map(({ numero }) => numero), Array.from({ length: 365 }, (_, i) => i + 1));
  assert.equal(capitulosLidos(linhas.map(({ leitura }) => leitura)), 1189);
  assert.ok(lerPdf(uma).some(({ texto }) => texto === 'Comecei em'));
  const semData = (bytes) => bytes.toString('latin1').replace(/\/ModDate \(D:\d+\)/, '');
  assert.equal(semData(folha(doAno, 'sem-datas', '2031-12-01')), semData(uma));
});

test('leitura curta: o começo e o fim do dia bastam', () => {
  assert.equal(leituraCurta('Gênesis 1–3'), 'Gênesis 1 a 3');
  assert.equal(leituraCurta('Êxodo 40 e Levítico 1–2'), 'Êxodo 40 a Levítico 2');
  assert.equal(leituraCurta('Amós 9, Obadias 1 e Jonas 1–3'), 'Amós 9 a Jonas 3');
  assert.equal(leituraCurta('1 Tessalonicenses 5, 2 Tessalonicenses 1–3 e 1 Timóteo 1'), '1 Tessalonicenses 5 a 1 Timóteo 1');
  assert.equal(leituraCurta('Eclesiastes 10–12 e Cantares de Salomão 1–2'), 'Eclesiastes 10 a Cantares 2');
  assert.equal(leituraCurta('Salmos 23'), 'Salmo 23');
});

/* ---------- Outras folhas ---------- */

test('folhas dos outros planos: uma página, todos os dias com leitura e assunto, e a data quando há', () => {
  for (const plano of planos.filter((item) => item !== doAno)) {
    assert.deepEqual(versoesDaFolha(plano), ['lista'], plano.id);
    const datas = planCalendar(plano, '2027-01-01');
    const escritos = lerPdf(folha(plano, 'lista', '2027-01-01'));
    const textos = escritos.map(({ texto }) => texto);
    assert.ok(escritos.every(({ pagina }) => pagina === 1), plano.id);
    for (const [i, dia] of plano.days.entries()) {
      const inteira = leituraCurta(dia.label);
      assert.ok(textos.includes(inteira) || inteira.split(/(?<= a) /).every((parte) => textos.includes(parte)), `${plano.id}: ${inteira}`);
      if (dia.about) assert.ok(textos.includes(dia.about), `${plano.id}: ${dia.about}`);
      const nome = datas ? new RegExp(`^(?:domingo|segunda|terça|quarta|quinta|sexta|sábado), ${Number(datas.dates[i].slice(8)) === 1 ? '1º' : Number(datas.dates[i].slice(8))} de `) : new RegExp(`^Dia ${i + 1}$`);
      assert.ok(textos.some((texto) => nome.test(texto)), `${plano.id}: dia ${i + 1}`);
    }
    assert.equal(textos.includes('Comecei em'), !datas, plano.id);
    assert.equal(textos.includes('Para que servem as linhas'), medidasDaLista(plano).linhas > 0, plano.id);
  }
});

test('todas as folhas: nada sai das margens, nada encosta no rodapé e uma linha não cobre a outra', () => {
  for (const plano of planos) {
    for (const versao of versoesDaFolha(plano)) {
      const escritos = lerPdf(folha(plano, versao, '2028-01-01'));
      assert.ok(escritos.length > plano.days.length * 2, `${plano.id} ${versao}`);
      for (const { x, y, largura, texto } of escritos) {
        assert.ok(x >= 9 * MM - 0.1 && x + largura <= 201 * MM + 0.1, `${plano.id} ${versao}: "${texto}" sai pelos lados`);
        assert.ok(y > 9 * MM && y < 290 * MM, `${plano.id} ${versao}: "${texto}" sai por cima ou por baixo`);
      }
      const rodape = Math.min(...escritos.filter(({ texto }) => texto === 'Leia e ouça no celular').map(({ y }) => y)) - 16;
      const pagina = escritos.filter(({ y }) => y < rodape + 10);
      assert.ok(Math.max(...pagina.map(({ y }) => y)) < rodape, `${plano.id} ${versao}`);
      for (const um of pagina) {
        for (const outro of pagina) {
          if (um === outro || um.pagina !== outro.pagina || Math.abs(um.x - outro.x) > 1 || outro.y <= um.y) continue;
          assert.ok(outro.y - um.y >= Math.min(um.corpo, outro.corpo), `${plano.id} ${versao}: "${um.texto}" e "${outro.texto}"`);
        }
      }
    }
  }
});

test('a folha leva de volta ao app: o código QR e o link abrem o plano, e quem criou está escrito', () => {
  for (const plano of planos) {
    for (const versao of versoesDaFolha(plano)) {
      const texto = folha(plano, versao, '2027-01-01').toString('latin1');
      assert.ok(texto.includes(`/URI (${site}?plano=${plano.id})`), plano.id);
      assert.ok(texto.includes(`/URI (${site})`), plano.id);
      assert.match(texto, /Criado por Fulano/);
    }
  }
  assert.equal(arquivoDaFolha('marcos-em-16-dias', 'lista'), 'planos/plano-de-leitura-marcos-em-16-dias.pdf');
  assert.equal(arquivoDaFolha('biblia-em-1-ano', 'letra-grande'), 'planos/plano-de-leitura-biblia-em-1-ano-letra-grande.pdf');
});

/* ---------- Escritor de PDF ---------- */

test('PDF: índice certo, letras embutidas, ficha em português e sempre o mesmo arquivo', () => {
  const bytes = folha(doAno, 'datas', '2027-01-01', 'Plano de leitura da Bíblia 2027');
  assert.ok(bytes.equals(folha(doAno, 'datas', '2027-01-01', 'Plano de leitura da Bíblia 2027')));
  const texto = bytes.toString('latin1');
  assert.ok(texto.startsWith('%PDF-1.7\n') && texto.endsWith('%%EOF\n'));
  const indice = Number(/startxref\n(\d+)\n/.exec(texto)[1]);
  const lugares = [...texto.slice(indice).matchAll(/^(\d{10}) 00000 n $/gm)].map((item) => Number(item[1]));
  lugares.forEach((lugar, i) => assert.ok(texto.startsWith(`${i + 1} 0 obj\n`, lugar), `objeto ${i + 1}`));
  assert.match(texto.slice(indice), new RegExp(`/Size ${lugares.length + 1} `));
  for (const [, tamanho, conteudo] of texto.matchAll(/<< \/Length (\d+)[^>]*>>\nstream\n([\s\S]*?)\nendstream\nendobj/g)) assert.equal(conteudo.length, Number(tamanho));
  for (const nome of Object.values(LETRAS)) assert.match(texto, new RegExp(`/BaseFont /${nome.replace('+', '\\+')} `));
  assert.equal(texto.match(/\/FontFile2 /g).length, 3);
  const titulo = /\/Title <FEFF([0-9A-F]+)>/.exec(texto)[1].match(/.{4}/g).map((par) => String.fromCharCode(parseInt(par, 16))).join('');
  assert.equal(titulo, 'Plano de leitura da Bíblia 2027 (PDF para imprimir)');
  assert.match(texto, /\/Lang \(pt-BR\)/);
  assert.match(texto, /\/ModDate \(D:20270101\)/);
});

test('PDF: recusa sinal que a letra não tem e texto que não cabe', () => {
  const pagina = () => criarPdf({ letras, ficha: { titulo: '', assunto: '', palavras: '', autor: '', data: '2027-01-01' } }).pagina();
  assert.throws(() => pagina().texto(10, 10, 'paz ☮'), /não sabe escrever/);
  assert.throws(() => pagina().texto(10, 10, 'ñ'), /não tem o sinal/);
  assert.throws(() => pagina().texto(10, 10, 'Deuteronômio', { cabe: 20 }), /não cabe/);
  // Um texto só um pouco maior é apertado de leve, e termina onde deve.
  const largura = letras.texto.largura('Deuteronômio', 9);
  assert.ok(Math.abs(pagina().texto(10, 10, 'Deuteronômio', { cabe: largura * 0.95 }) - (10 + largura * 0.95)) < 0.01);
  // As letras têm todos os sinais do português.
  for (const letra of Object.values(letras)) assert.ok(letra.largura('ÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç ºª “aspas” ‘simples’ – — • … 0123456789', 10) > 0);
  assert.throws(() => lerLetra(new Uint8Array(readFileSync(new URL('folhas/mini/biblia-em-1-ano.webp', root))), 'x'));
});

/* ---------- Código QR ---------- */

test('código QR: igual, ponto por ponto, ao de uma biblioteca de referência', () => {
  // Feito uma vez com a biblioteca "qrcode" do Python (correção M) e conferido com dois leitores.
  const esperado = [
    '1fc21727f', '104925c41', '175741f5d', '17582d45d', '1756f635d', '105e4dc41', '1fd55557f', '001315e00',
    '17c4cf77c', '1d389fa6f', '1c60f00d6', '0900a0bde', '06c55a59b', '000f2e2ef', '0f7339dd2', '1d8f64adc',
    '1de8e82b1', '120b9726d', '135ca4834', '032d01f3e', '08f9285b8', '1f223f261', '15da854ce', '11a0909ae',
    '1341cb5f9', '001b3fb15', '1fca39356', '105114b1e', '175eca5f9', '175a6f99f', '175938760', '1045d1cdc',
    '1fd18e722',
  ];
  const figura = codigoQr('https://mdsscml.github.io/Biblia-viva/?plano=biblia-1-ano');
  assert.deepEqual(figura.map((linha) => BigInt(`0b${linha.join('')}`).toString(16).padStart(9, '0')), esperado);
  // Tamanho da figura conforme o endereço; grande demais, para com um aviso.
  assert.deepEqual([1, 14, 15, 38, 57, 84, 106].map((letra) => codigoQr('x'.repeat(letra)).length), [21, 21, 25, 29, 33, 37, 41]);
  assert.throws(() => codigoQr('x'.repeat(107)), /comprido demais/);
});
