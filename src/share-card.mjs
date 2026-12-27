import { formatDailyShareTime, formatVerseForSharing, formatVerseNumbers } from './bible-core.mjs';
import { versionOf } from './bible-versions.mjs';

const CARD_WIDTH = 1080;
const MIN_CARD_HEIGHT = 1350;
const CARD_PADDING = 120;
const BODY_WIDTH = CARD_WIDTH - CARD_PADDING * 2;
/** Número do versículo dentro do trecho: tamanho, altura e espaço em relação à letra do texto. */
const VERSE_NUMBER = { size: 0.56, rise: 0.34, gap: 0.22, color: '#8a6a35' };
const TEXT_COLOR = '#25342d';
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Confere o formato e o tamanho da foto antes de decodificá-la localmente.
 * @param {File} file Foto selecionada pela pessoa usuária.
 * @returns {void}
 */
export function validateVersePhoto(file) {
  if (!file || typeof file !== 'object' || !PHOTO_TYPES.has(file.type)) {
    throw new TypeError('Escolha uma foto nos formatos JPEG, PNG ou WebP.');
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_PHOTO_SIZE) {
    throw new TypeError('A foto precisa ter conteúdo e no máximo 10 MB.');
  }
}

/**
 * Divide o texto em linhas que cabem na largura disponível, sem perder palavras.
 * @param {CanvasRenderingContext2D} context Contexto usado para medir o texto.
 * @param {string} text Texto do versículo.
 * @param {number} maxWidth Largura máxima de cada linha.
 * @returns {string[]} Linhas completas do texto.
 */
function wrapText(context, text, maxWidth) {
  const lines = [];
  let line = '';

  for (const word of text.trim().split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) {
    lines.push(line);
  }
  return lines;
}

/** Letra do texto do versículo. */
const verseFont = (size) => `${size}px Georgia, "Times New Roman", serif`;
/** Letra do número do versículo, menor e em negrito. */
const verseNumberFont = (size) => `700 ${Math.round(size * VERSE_NUMBER.size)}px Georgia, "Times New Roman", serif`;

/**
 * Divide um trecho em linhas, com o número pequeno na frente de cada versículo. O número nunca fica sozinho no fim
 * da linha: vai junto com a primeira palavra do versículo.
 * @param {CanvasRenderingContext2D} context Contexto usado para medir o texto.
 * @param {Array<{number: number, text: string}>} verses Versículos do trecho.
 * @param {number} size Tamanho da letra do texto.
 * @param {number} maxWidth Largura máxima de cada linha.
 * @returns {Array<Array<{text: string, x: number, raised: boolean}>>} Pedaços de cada linha, com a posição (raised: é o número).
 */
function wrapVerses(context, verses, size, maxWidth) {
  const widthOf = (text, font) => {
    context.font = font;
    return context.measureText(text).width;
  };
  const lines = [[]];
  // x: onde a linha terminou; run: pedaço de texto que ainda está crescendo.
  let x = 0;
  let run = null;
  const closeRun = () => {
    if (!run) return;
    x = run.x + widthOf(run.text, verseFont(size));
    run = null;
  };
  const newLine = () => {
    lines.push([]);
    x = 0;
    run = null;
  };
  const addRun = (text, start) => {
    run = { text, x: start, raised: false };
    lines.at(-1).push(run);
  };

  for (const { number, text } of verses) {
    const words = text.trim().split(/\s+/);
    // Número e primeira palavra do versículo, juntos.
    closeRun();
    const label = String(number);
    const labelWidth = widthOf(label, verseNumberFont(size)) + size * VERSE_NUMBER.gap;
    let start = lines.at(-1).length ? x + widthOf(' ', verseFont(size)) : 0;
    if (start && start + labelWidth + widthOf(words[0], verseFont(size)) > maxWidth) {
      newLine();
      start = 0;
    }
    lines.at(-1).push({ text: label, x: start, raised: true });
    addRun(words[0], start + labelWidth);

    for (const word of words.slice(1)) {
      const candidate = `${run.text} ${word}`;
      if (run.x + widthOf(candidate, verseFont(size)) > maxWidth) {
        newLine();
        addRun(word, 0);
      } else {
        run.text = candidate;
      }
    }
  }
  return lines;
}

/**
 * Escreve a referência numa linha só. Muitos versículos soltos ("119:1, 3, 5…") diminuem a letra e, em último caso,
 * terminam em reticências: cada versículo já leva o número dele no texto.
 * @param {CanvasRenderingContext2D} context Contexto de desenho.
 * @param {string} reference Referência.
 * @param {number} y Linha de base.
 * @returns {void}
 */
function drawReference(context, reference, y) {
  let size = 38;
  const fits = (text) => {
    context.font = `700 ${size}px system-ui, sans-serif`;
    return context.measureText(text).width <= BODY_WIDTH;
  };
  while (!fits(reference) && size > 26) size -= 2;
  let text = reference;
  while (!fits(text) && text.includes(',')) text = `${text.slice(0, text.lastIndexOf(','))}…`;
  context.fillText(text, CARD_PADDING, y);
}

/**
 * Recorta a foto ao centro para preencher a faixa visual sem distorcer a imagem.
 * @param {CanvasRenderingContext2D} context Contexto de desenho do cartão.
 * @param {ImageBitmap} photo Foto já decodificada.
 * @param {number} x Posição horizontal do recorte.
 * @param {number} y Posição vertical do recorte.
 * @param {number} width Largura da faixa.
 * @param {number} height Altura da faixa.
 * @returns {void}
 */
function drawPhotoCover(context, photo, x, y, width, height) {
  if (!Number.isFinite(photo.width) || !Number.isFinite(photo.height)
      || photo.width <= 0 || photo.height <= 0) {
    throw new Error('A foto selecionada não tem dimensões válidas.');
  }
  const targetRatio = width / height;
  const photoRatio = photo.width / photo.height;
  if (photoRatio > targetRatio) {
    const cropWidth = photo.height * targetRatio;
    const cropX = (photo.width - cropWidth) / 2;
    context.drawImage(photo, cropX, 0, cropWidth, photo.height, x, y, width, height);
    return;
  }
  const cropHeight = photo.width / targetRatio;
  const cropY = (photo.height - cropHeight) / 2;
  context.drawImage(photo, 0, cropY, photo.width, cropHeight, x, y, width, height);
}

/**
 * Desenha um cartão de versículo e devolve um PNG pronto para visualizar, baixar ou compartilhar.
 * Com dois ou mais versículos em `verses`, cada um leva o número pequeno na frente.
 * @param {{bookName: string, chapter: number, number: number, endNumber?: number, text: string, verses?: Array<{number: number, text: string}>, dailySharedAt?: Date, version?: string}} verse Dados do versículo
 *   (ou trecho, com endNumber ou verses; version: versão do texto, BPM quando não vem).
 * @param {{documentObject?: Document, fileConstructor?: typeof File, photoFile?: File|null, imageBitmapConstructor?: typeof createImageBitmap}} options Dependências do navegador, substituíveis em testes.
 * @returns {Promise<{blob: Blob, file: File}>} Imagem PNG e arquivo nomeado.
 */
export async function createVerseShareCard(
  verse,
  {
    documentObject = globalThis.document,
    fileConstructor = globalThis.File,
    photoFile = null,
    imageBitmapConstructor = globalThis.createImageBitmap,
  } = {},
) {
  formatVerseForSharing(verse);
  const dailyTime = formatDailyShareTime(verse.dailySharedAt);
  if (!documentObject || typeof documentObject.createElement !== 'function') {
    throw new Error('Este navegador não permite criar a imagem do versículo.');
  }
  if (typeof fileConstructor !== 'function') {
    throw new Error('Este navegador não permite preparar a imagem para compartilhamento.');
  }
  if (photoFile) {
    validateVersePhoto(photoFile);
    if (typeof imageBitmapConstructor !== 'function') {
      throw new Error('Este navegador não permite abrir a foto selecionada.');
    }
  }

  const canvas = documentObject.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = 1;
  let context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Não foi possível preparar a imagem neste navegador.');
  }

  const verses = verse.verses?.length > 1 ? verse.verses : null;
  // Trecho comprido vai direto para a letra menor (nenhuma maior caberia em nove linhas): não mede onze vezes à toa.
  let fontSize = verses && verse.text.length > 700 ? 38 : 58;
  let lines = [];
  while (fontSize >= 38) {
    context.font = verseFont(fontSize);
    lines = verses
      ? wrapVerses(context, verses, fontSize, BODY_WIDTH)
      : wrapText(context, verse.text.trim(), BODY_WIDTH).map((text) => [{ text, x: 0, raised: false }]);
    if (lines.length <= 9 || fontSize === 38) {
      break;
    }
    fontSize -= 2;
  }

  const lineHeight = Math.round(fontSize * 1.45);
  const bodyTop = 525;
  const bodyEnd = bodyTop + lines.length * lineHeight;
  const footerTop = bodyEnd + (dailyTime ? 190 : 110);
  const cardHeight = Math.max(MIN_CARD_HEIGHT, footerTop + 215);
  canvas.height = cardHeight;
  context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Não foi possível desenhar a imagem neste navegador.');
  }

  const photoBitmap = photoFile ? await imageBitmapConstructor(photoFile) : null;
  context.fillStyle = '#f2efe6';
  context.fillRect(0, 0, CARD_WIDTH, cardHeight);
  context.fillStyle = '#fffefa';
  context.fillRect(52, 52, CARD_WIDTH - 104, cardHeight - 104);
  if (photoBitmap) {
    try {
      drawPhotoCover(context, photoBitmap, 52, 52, CARD_WIDTH - 104, 360);
    } finally {
      photoBitmap.close();
    }
    context.fillStyle = 'rgba(24, 42, 32, 0.58)';
    context.fillRect(52, 52, CARD_WIDTH - 104, 360);
  } else {
    context.fillStyle = '#355d4b';
    context.fillRect(52, 52, CARD_WIDTH - 104, 18);
  }

  context.textAlign = 'left';
  context.fillStyle = photoBitmap ? '#fffefa' : '#294b3b';
  context.font = '700 42px Georgia, "Times New Roman", serif';
  context.fillText('Bíblia Viva', CARD_PADDING, 175);
  context.fillStyle = photoBitmap ? '#f2e7d4' : '#9b815b';
  context.font = '700 22px system-ui, sans-serif';
  context.fillText('UM TEMPO PARA A PALAVRA', CARD_PADDING, 220);
  context.fillStyle = photoBitmap ? 'rgba(255, 255, 255, 0.65)' : '#dfd7c6';
  context.fillRect(CARD_PADDING, 264, BODY_WIDTH, 2);

  context.fillStyle = photoBitmap ? '#fffefa' : '#355d4b';
  // Mostra "4:6-7" quando o cartão for de um trecho e "3:16-18, 20" quando ele pular versículos.
  drawReference(context, `${verse.bookName.trim()} ${verse.chapter}:${formatVerseNumbers(verse)}`, photoBitmap ? 348 : 390);
  if (!photoBitmap) {
    context.fillStyle = '#c28b45';
    context.font = '160px Georgia, "Times New Roman", serif';
    context.fillText('“', CARD_PADDING - 8, 510);
  }

  lines.forEach((pieces, index) => {
    const baseline = bodyTop + index * lineHeight;
    for (const { text, x, raised } of pieces) {
      context.fillStyle = raised ? VERSE_NUMBER.color : TEXT_COLOR;
      context.font = raised ? verseNumberFont(fontSize) : verseFont(fontSize);
      context.fillText(text, CARD_PADDING + x, raised ? baseline - Math.round(fontSize * VERSE_NUMBER.rise) : baseline);
    }
  });

  if (dailyTime) {
    context.fillStyle = '#294b3b';
    context.font = '700 44px system-ui, sans-serif';
    context.fillText('Versículo do dia', CARD_PADDING, bodyEnd + 62);
    context.fillText(dailyTime, CARD_PADDING, bodyEnd + 122);
  }

  context.fillStyle = '#dfd7c6';
  context.fillRect(CARD_PADDING, footerTop, BODY_WIDTH, 2);
  context.fillStyle = '#788078';
  context.font = '600 20px system-ui, sans-serif';
  // Nome da versão do texto (com a licença, quando ela pede).
  context.fillText(versionOf(verse.version).cartao, CARD_PADDING, footerTop + 56);
  context.fillStyle = '#9b815b';
  context.font = '20px system-ui, sans-serif';
  context.fillText('Compartilhe uma palavra de esperança', CARD_PADDING, footerTop + 91);
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) {
        resolve(image);
      } else {
        reject(new Error('Não foi possível gerar a imagem do versículo.'));
      }
    }, 'image/png');
  });
  const bookSlug = verse.bookName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const photoSuffix = photoFile ? '-com-foto' : '';
  // "16-18, 20" vira "16-18-e-20" no nome do arquivo; muitos versículos soltos viram "1-a-175".
  const numbers = formatVerseNumbers(verse).replace(/, /g, '-e-');
  const verseSlug = numbers.length <= 40 ? numbers : `${verse.number}-a-${verses.at(-1).number}`;
  const file = new fileConstructor(
    [blob],
    `biblia-viva-${bookSlug}-${verse.chapter}-${verseSlug}${photoSuffix}.png`,
    { type: 'image/png' },
  );
  return { blob, file };
}

/** Limites do texto no cartão do estudo: letra grande para textos curtos, menor para os longos. */
const STUDY_CARD_VERSE = { max: 54, min: 34, lines: 8, line: 1.42 };
const STUDY_CARD_NOTE = { max: 38, min: 28, lines: 9, line: 1.5 };

/**
 * Escolhe o maior tamanho de letra em que o texto cabe no número de linhas pedido.
 * @param {CanvasRenderingContext2D} context Contexto que mede o texto.
 * @param {string} text Texto.
 * @param {string} family Fonte.
 * @param {{max: number, min: number, lines: number, line: number}} limits Tamanhos, linhas e entrelinha.
 * @returns {{font: string, lines: string[], lineHeight: number, height: number}} Texto quebrado em linhas.
 */
function fitText(context, text, family, limits) {
  for (let size = limits.max; ; size -= 2) {
    const font = `${size}px ${family}`;
    context.font = font;
    const lines = wrapText(context, text, BODY_WIDTH);
    // No menor tamanho, o texto passa do limite de linhas e o cartão cresce: nada é cortado.
    if (lines.length <= limits.lines || size <= limits.min) {
      const lineHeight = Math.round(size * limits.line);
      return { font, lines, lineHeight, height: lines.length * lineHeight };
    }
  }
}

/**
 * Desenha o cartão de um estudo do versículo a fundo: o versículo e, embaixo, o "Para hoje".
 * @param {{bookName: string, chapter: number, number: number, text: string, version?: string, section: {title: string, text: string}}} study
 *   Versículo estudado e a parte da explicação que vai no cartão.
 * @param {{documentObject?: Document, fileConstructor?: typeof File}} [options] Dependências do navegador, substituíveis em testes.
 * @returns {Promise<{blob: Blob, file: File}>} Imagem PNG e arquivo nomeado.
 */
export async function createStudyShareCard(
  study,
  { documentObject = globalThis.document, fileConstructor = globalThis.File } = {},
) {
  // Confere os dados do versículo com a mesma regra do cartão comum.
  formatVerseForSharing(study);
  if (!study.section?.title?.trim() || !study.section?.text?.trim()) {
    throw new TypeError('O estudo não tem uma parte para o cartão.');
  }
  const canvas = documentObject?.createElement?.('canvas');
  let context = canvas?.getContext('2d');
  if (!context || typeof fileConstructor !== 'function') {
    throw new Error('Este navegador não permite criar a imagem do estudo.');
  }

  // Mede tudo antes, porque mudar a altura do canvas apaga o desenho.
  canvas.width = CARD_WIDTH;
  canvas.height = 1;
  const verse = fitText(context, study.text.trim(), 'Georgia, "Times New Roman", serif', STUDY_CARD_VERSE);
  const note = fitText(context, study.section.text.trim(), 'system-ui, sans-serif', STUDY_CARD_NOTE);
  const verseTop = 400;
  const noteHeading = verseTop + verse.height + 70;
  const noteTop = noteHeading + 66;
  const contentEnd = noteTop + note.height;
  const cardHeight = Math.max(MIN_CARD_HEIGHT, contentEnd + 230);
  const footerTop = cardHeight - 190;
  canvas.height = cardHeight;
  context = canvas.getContext('2d');

  context.fillStyle = '#f2efe6';
  context.fillRect(0, 0, CARD_WIDTH, cardHeight);
  context.fillStyle = '#fffefa';
  context.fillRect(52, 52, CARD_WIDTH - 104, cardHeight - 104);
  context.fillStyle = '#355d4b';
  context.fillRect(52, 52, CARD_WIDTH - 104, 18);

  context.textAlign = 'left';
  context.fillStyle = '#294b3b';
  context.font = '700 42px Georgia, "Times New Roman", serif';
  context.fillText('Bíblia Viva', CARD_PADDING, 175);
  context.fillStyle = '#dfd7c6';
  context.fillRect(CARD_PADDING, 214, BODY_WIDTH, 2);
  context.fillStyle = '#355d4b';
  context.font = '700 40px system-ui, sans-serif';
  context.fillText(`${study.bookName.trim()} ${study.chapter}:${study.number}`, CARD_PADDING, 300);

  /** Escreve as linhas de um texto já medido, de cima para baixo. */
  const drawLines = ({ font, lines, lineHeight }, top, color) => {
    context.font = font;
    context.fillStyle = color;
    lines.forEach((line, index) => context.fillText(line, CARD_PADDING, top + index * lineHeight));
  };
  drawLines(verse, verseTop, '#25342d');
  context.fillStyle = '#7d5a20';
  context.font = '700 30px system-ui, sans-serif';
  context.fillText(study.section.title.trim(), CARD_PADDING, noteHeading);
  drawLines(note, noteTop, '#46524a');

  context.fillStyle = '#dfd7c6';
  context.fillRect(CARD_PADDING, footerTop, BODY_WIDTH, 2);
  context.fillStyle = '#5f695f';
  context.font = '600 21px system-ui, sans-serif';
  // Nome da versão do texto (com a licença, quando ela pede) e o aviso sobre a explicação.
  context.fillText(versionOf(study.version).cartao, CARD_PADDING, footerTop + 50);
  context.font = '21px system-ui, sans-serif';
  context.fillText('Explicação feita com IA; confira na sua Bíblia.', CARD_PADDING, footerTop + 86);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((image) => (image ? resolve(image) : reject(new Error('Não foi possível gerar a imagem do estudo.'))), 'image/png');
  });
  const bookSlug = study.bookName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const file = new fileConstructor([blob], `biblia-viva-estudo-${bookSlug}-${study.chapter}-${study.number}.png`, { type: 'image/png' });
  return { blob, file };
}
