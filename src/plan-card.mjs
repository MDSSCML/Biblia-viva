/**
 * Cartão de "plano concluído" para compartilhar (PNG quadrado, 1080 × 1080), no visual do app:
 * fundo verde, marca Bíblia Viva, quantos dias e capítulos, o nome do plano e o link do app.
 * Desenhado num <canvas>, sem foto e sem nada de fora da página.
 */

const SIZE = 1080;
const PADDING = 96;
const GREEN = '#2b4a3b';
const GOLD = '#e2c08d';
const CREAM = '#e9dfc8';
const SOFT = '#dfe8e1';

/**
 * Quebra um texto em linhas que cabem na largura.
 * @param {CanvasRenderingContext2D} context Contexto com a fonte já escolhida.
 * @param {string} text Texto.
 * @param {number} width Largura máxima.
 * @returns {string[]} Linhas.
 */
function wrap(context, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Data por extenso ("18 de dezembro de 2026"; o dia 1 vira "1º", como se fala no Brasil).
 * @param {string} key Dia AAAA-MM-DD.
 * @returns {string} Data.
 */
export function formatPlanDate(key) {
  const [year, month, day] = key.split('-').map(Number);
  const text = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(year, month - 1, day, 12));
  return day === 1 ? text.replace(/^1 /, '1º ') : text;
}

/**
 * Dia e mês por extenso, sem o ano ("21 de março"; o dia 1 vira "1º").
 * @param {string} key Dia AAAA-MM-DD.
 * @returns {string} Data.
 */
export function formatPlanDayMonth(key) {
  const [year, month, day] = key.split('-').map(Number);
  const text = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(new Date(year, month - 1, day, 12));
  return day === 1 ? text.replace(/^1 /, '1º ') : text;
}

/**
 * Desenha o cartão.
 * @param {{title: string, days: number, chapters: number, date: string, site: string}} info Plano concluído.
 *   title: nome do plano; date: AAAA-MM-DD; site: endereço curto do app (ex.: mdsscml.github.io/Biblia-viva).
 * @param {{documentObject?: Document, fileConstructor?: typeof File}} [options] Dependências (trocáveis nos testes).
 * @returns {Promise<{blob: Blob, file: File}>} PNG e arquivo nomeado.
 */
export async function createPlanDoneCard(info, { documentObject = globalThis.document, fileConstructor = globalThis.File } = {}) {
  if (!documentObject || typeof documentObject.createElement !== 'function' || typeof fileConstructor !== 'function') {
    throw new Error('Este navegador não permite criar a imagem do cartão.');
  }
  const canvas = documentObject.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Não foi possível desenhar o cartão neste navegador.');

  context.fillStyle = GREEN;
  context.fillRect(0, 0, SIZE, SIZE);

  // Marca: círculo com a estrela de oito pontas e "BíbliaViva".
  const markX = PADDING + 34;
  const markY = PADDING + 34;
  context.strokeStyle = 'rgba(255,255,255,0.35)';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(markX, markY, 34, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = GOLD;
  context.lineWidth = 5;
  context.lineCap = 'round';
  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 4;
    context.beginPath();
    context.moveTo(markX - 17 * Math.cos(angle), markY - 17 * Math.sin(angle));
    context.lineTo(markX + 17 * Math.cos(angle), markY + 17 * Math.sin(angle));
    context.stroke();
  }
  context.textBaseline = 'middle';
  context.fillStyle = '#ffffff';
  context.font = 'bold 40px Georgia, "Times New Roman", serif';
  context.fillText('Bíblia', markX + 56, markY + 2);
  const bibliaWidth = context.measureText('Bíblia').width;
  context.fillStyle = CREAM;
  context.font = '40px Georgia, "Times New Roman", serif';
  context.fillText('Viva', markX + 56 + bibliaWidth, markY + 2);

  // Corpo, de baixo para cima a partir do rodapé, para o título longo nunca invadir a marca.
  context.textBaseline = 'alphabetic';
  let titleSize = 92;
  let lines;
  do {
    context.font = `${titleSize}px Georgia, "Times New Roman", serif`;
    lines = wrap(context, info.title, SIZE - PADDING * 2);
    if (lines.length <= 3) break;
    titleSize -= 6;
  } while (titleSize > 56);
  const lineHeight = Math.round(titleSize * 1.12);
  const footerY = SIZE - PADDING;
  const dateY = footerY - 110;
  const titleBottom = dateY - 70;
  const titleTop = titleBottom - (lines.length - 1) * lineHeight;
  const eyebrowY = titleTop - lineHeight + 6;
  const doneY = eyebrowY - 74;

  // Selo de concluído (círculo dourado com ✓), no espaço entre a marca e o texto.
  const sealRadius = 66;
  const sealY = Math.round((markY + 34 + doneY - 50) / 2);
  const sealX = PADDING + sealRadius;
  context.fillStyle = 'rgba(226, 192, 141, 0.12)';
  context.beginPath();
  context.arc(sealX, sealY, sealRadius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = GOLD;
  context.lineWidth = 5;
  context.beginPath();
  context.arc(sealX, sealY, sealRadius, 0, Math.PI * 2);
  context.stroke();
  context.lineWidth = 9;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(sealX - 28, sealY + 2);
  context.lineTo(sealX - 8, sealY + 22);
  context.lineTo(sealX + 30, sealY - 18);
  context.stroke();

  context.fillStyle = SOFT;
  context.font = '44px Georgia, "Times New Roman", serif';
  context.fillText('Concluí o plano', PADDING, doneY);
  context.fillStyle = GOLD;
  context.font = '600 30px Inter, system-ui, sans-serif';
  const eyebrow = `${info.days} ${info.days === 1 ? 'DIA' : 'DIAS'} · ${info.chapters} ${info.chapters === 1 ? 'CAPÍTULO' : 'CAPÍTULOS'}`;
  context.fillText(eyebrow.split('').join(String.fromCharCode(8202)), PADDING, eyebrowY);
  context.fillStyle = '#ffffff';
  context.font = `${titleSize}px Georgia, "Times New Roman", serif`;
  lines.forEach((line, index) => context.fillText(line, PADDING, titleTop + index * lineHeight));
  context.fillStyle = SOFT;
  context.font = '36px Inter, system-ui, sans-serif';
  context.fillText(formatPlanDate(info.date), PADDING, dateY);

  context.strokeStyle = 'rgba(255,255,255,0.18)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(PADDING, footerY - 56);
  context.lineTo(SIZE - PADDING, footerY - 56);
  context.stroke();
  context.fillStyle = '#c9d6cc';
  context.font = '30px Inter, system-ui, sans-serif';
  context.fillText(`Leia junto: ${info.site}`, PADDING, footerY);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('Não foi possível gerar a imagem.'))), 'image/png');
  });
  const file = new fileConstructor([blob], 'biblia-viva-plano-concluido.png', { type: 'image/png' });
  return { blob, file };
}
