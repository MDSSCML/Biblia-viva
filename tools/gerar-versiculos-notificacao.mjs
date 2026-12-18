// Gera data/versiculos-notificacao.json: os versículos que a notificação diária mostra,
// com o texto exato da BPM (tirado do arquivo corpus/por-bpm.usfx.xml do projeto).
//
// Uso (na pasta do projeto):  node tools/gerar-versiculos-notificacao.mjs
// Para trocar a lista, edite REFERENCIAS abaixo e rode de novo. Versículos longos demais para
// caber na notificação (mais de MAX_CARACTERES) ficam de fora e aparecem no aviso do terminal.
// O teste test/notify.test.mjs confere se o arquivo bate com o texto da BPM.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { readBpmCorpus } from '../test/usfx-corpus.mjs';

/** Notificações mostram poucas linhas: versículos curtos leem inteiros. */
const MAX_CARACTERES = 170;

/** Versículos de ânimo, conhecidos e curtos (livro.capítulo.versículo, códigos da BPM). */
const REFERENCIAS = [
  'PSA.23.1', 'PSA.46.1', 'PSA.119.105', 'PSA.121.1', 'PRO.3.5', 'ISA.41.10', 'JER.29.11', 'LAM.3.22',
  'MAT.11.28', 'MAT.6.33', 'JHN.14.27', 'JHN.3.16', 'ROM.8.28', 'ROM.12.12', 'PHP.4.13', 'PHP.4.6',
  '2CO.12.9', 'HEB.13.5', '1PE.5.7', 'JOS.1.9', 'PSA.37.5', 'PSA.55.22', 'PSA.34.18', 'PSA.27.1',
  'PSA.91.1', 'PSA.118.24', 'MAT.5.9', 'MAT.5.14', 'MAT.28.20', 'JHN.8.12', 'JHN.15.12', '1CO.16.14',
  'GAL.6.9', 'EPH.4.32', 'COL.3.23', '1TH.5.16', '1TH.5.17', 'JAS.1.5', '1JN.4.8', '1JN.4.19',
  'PSA.30.5', 'PSA.56.3', 'PSA.145.18', 'ISA.26.3', 'ZEP.3.17', 'MIC.6.8', 'PRO.16.3', 'PRO.17.17',
  'ECC.3.1', 'NUM.6.24', '2TI.1.7', 'HEB.11.1', 'ROM.15.13', 'PSA.16.11', 'PSA.62.1', 'PSA.103.2',
  'MAT.7.7', 'LUK.1.37', 'JHN.11.25', 'ROM.5.8', '2CO.5.17', 'EPH.2.8', 'PHP.4.19', 'HEB.4.16',
  'JAS.4.8', 'PSA.4.8', 'PSA.19.14', 'PSA.139.14', 'ISA.40.31', 'PSA.32.8', 'PSA.86.5', 'PRO.18.10',
];

const xml = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8');
// Nome do livro como o app mostra (o mesmo <toc level="2"> que o app lê).
const names = new Map([...xml.matchAll(/<book id="([^"]+)">[\s\S]*?<toc level="2">([^<]+)<\/toc>/g)]
  .map((match) => [match[1], match[2].trim()]));
const corpus = readBpmCorpus(xml);

const lista = [];
for (const code of REFERENCIAS) {
  const [bookId, chapter, number] = code.split('.');
  const verse = corpus.get(bookId)?.get(Number(chapter))?.find((item) => item.number === Number(number));
  if (!verse) throw new Error(`Versículo não encontrado na BPM: ${code}`);
  if (verse.text.length > MAX_CARACTERES) {
    console.warn(`Fora (longo, ${verse.text.length} caracteres): ${code}`);
    continue;
  }
  lista.push({ code, reference: `${names.get(bookId) ?? bookId} ${Number(chapter)}:${Number(number)}`, text: verse.text });
}

mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../data/versiculos-notificacao.json', import.meta.url), `${JSON.stringify(lista, null, 2)}\n`);
console.log(`${lista.length} versículos em data/versiculos-notificacao.json`);
