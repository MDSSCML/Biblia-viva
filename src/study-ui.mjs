import { versionField } from './bible-versions.mjs';

const STUDY_SECTION_TITLES = new Map([
  ['contexto', 'Contexto'],
  ['contexto biblico', 'Contexto'],
  ['sentido da passagem', 'Sentido da passagem'],
  ['significado da passagem', 'Sentido da passagem'],
  ['explicacao da passagem', 'Sentido da passagem'],
  ['licoes principais', 'Lições principais'],
  ['ensinamentos principais', 'Lições principais'],
  ['aplicacao pratica', 'Aplicação prática'],
  ['aplicacao para hoje', 'Aplicação prática'],
  ['perguntas para reflexao', 'Perguntas para reflexão'],
  ['reflexao', 'Perguntas para reflexão'],
  ['oracao', 'Oração'],
  ['conclusao', 'Conclusão'],
  // "Versículo a fundo" (buildVerseStudyPrompt).
  ['frase por frase', 'Frase por frase'],
  ['sentido do versiculo', 'Sentido do versículo'],
  ['ligacoes na biblia', 'Ligações na Bíblia'],
  ['para hoje', 'Para hoje'],
]);

/**
 * Só envia após consentimento expresso e ignora o filtro visual do capítulo.
 * Capítulo: vai a referência e o texto completo. Versículo: vai também kind 'verse' e, quando
 * houver, o trecho ao redor (state.surrounding), numerado, só para a IA situar o versículo, e a
 * lista de passagens ligadas (state.links), para a IA escolher as Ligações na Bíblia.
 * A versão do texto (state.version) vai junto quando não é a BPM.
 */
export async function runStudy(state, request) {
  if (state.consent !== true) return null;
  const numbered = (verses) => verses.map((verse) => `${verse.number} ${verse.text}`).join('\n');
  if (!state.verse) {
    return request({
      reference: `${state.bookName} ${state.chapter}`,
      text: numbered(state.currentVerses),
      ...versionField(state.version),
    });
  }
  const data = {
    reference: `${state.bookName} ${state.chapter}:${state.verse.number}`,
    text: state.verse.text,
    kind: 'verse',
    ...versionField(state.version),
  };
  if (Array.isArray(state.surrounding) && state.surrounding.length) {
    data.context = numbered(state.surrounding);
  }
  // Passagens ligadas (lista pronta de src/cross-refs.mjs): a IA escolhe nelas as Ligações na Bíblia.
  if (typeof state.links === 'string' && state.links.trim()) {
    data.links = state.links;
  }
  // Resumos da Wikipédia (src/wiki.mjs): fatos sobre os lugares, povos e costumes do versículo.
  if (typeof state.wiki === 'string' && state.wiki.trim()) {
    data.wiki = state.wiki;
  }
  // Nota do app sobre uma palavra ou trecho do versículo (src/bpm-notes.mjs).
  if (typeof state.note === 'string' && state.note.trim()) {
    data.note = state.note;
  }
  // Mini pregação (src/sermon.mjs): culto, minutos e a parte a escrever.
  if (state.sermon) {
    data.sermon = state.sermon;
  }
  return request(data);
}

/**
 * Converte um título simples ou Markdown em um título legível para a interface.
 * @param {string} text Texto encontrado na linha do título.
 * @param {boolean} isMarkdown Indica se a linha tinha prefixo Markdown.
 * @returns {string|null} Título normalizado ou null para uma linha comum.
 */
function normalizeStudyHeading(text, isMarkdown) {
  const displayTitle = text
    .replace(/^\d+[.)]\s*/, '')
    .replace(/^[A-Z][.)]\s*/, '')
    .replace(/\s*:\s*$/, '')
    .replace(/^\*{1,2}(.+?)\*{1,2}$/, '$1')
    .replace(/^_{1,2}(.+?)_{1,2}$/, '$1')
    .trim();
  const key = displayTitle
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
  const exactTitle = STUDY_SECTION_TITLES.get(key);
  if (exactTitle) return exactTitle;
  if (!isMarkdown) return null;
  if (/^contexto(?:\b|$)/.test(key)) return 'Contexto';
  if (/^(?:sentido|significado|explicacao|analise exegetica)(?:\b|$)/.test(key)) {
    return 'Sentido da passagem';
  }
  if (/^(?:licoes|ensinamentos)(?:\b|$)/.test(key)) return 'Lições principais';
  if (/^aplicacao(?:\b|$)/.test(key)) return 'Aplicação prática';
  if (/^(?:perguntas|reflexao)(?:\b|$)/.test(key)) return 'Perguntas para reflexão';
  if (/^oracao(?:\b|$)/.test(key)) return 'Oração';
  if (/^conclusao(?:\b|$)/.test(key)) return 'Conclusão';
  return displayTitle || null;
}

/**
 * Remove marcas Markdown simples para que a resposta apareça como texto legível.
 * @param {string} line Linha da resposta do modelo.
 * @returns {string} Linha sem formatação textual Markdown.
 */
function cleanStudyLine(line) {
  if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) return '';
  return line
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/^(\s*)[-*+]\s+/, '$1• ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
}

/**
 * Separa o texto do modelo em seções reconhecíveis sem descartar respostas antigas.
 * @param {string} study Texto integral devolvido pelo modelo.
 * @returns {{title: string, text: string, subsections: {title: string, text: string}[]}[]} Seções em ordem de leitura.
 */
export function splitStudySections(study) {
  if (typeof study !== 'string' || !study.trim()) {
    throw new TypeError('O estudo precisa ser um texto não vazio.');
  }

  const sections = [];
  const introduction = [];
  let activeSection = null;
  let sectionLines = [];
  let activeSubsection = null;
  let subsectionLines = [];

  /**
   * Guarda o subtítulo atual dentro da seção sem criar blocos vazios.
   * @returns {void}
   */
  const saveActiveSubsection = () => {
    if (activeSubsection && subsectionLines.join('\n').trim()) {
      activeSection.subsections.push({
        title: activeSubsection,
        text: subsectionLines.map(cleanStudyLine).join('\n').trim(),
      });
    }
    activeSubsection = null;
    subsectionLines = [];
  };

  /**
   * Finaliza a seção principal atual, incluindo os subtítulos já recolhidos.
   * @returns {void}
   */
  const saveActiveSection = () => {
    saveActiveSubsection();
    if (!activeSection) return;
    activeSection.text = sectionLines.map(cleanStudyLine).join('\n').trim();
    if (activeSection.text || activeSection.subsections.length) sections.push(activeSection);
    activeSection = null;
    sectionLines = [];
  };

  for (const line of study.replace(/\r\n?/g, '\n').split('\n')) {
    const markdownHeading = line.match(/^\s*(#{1,6})\s+(.+?)\s*#*\s*$/);
    const isTopLevelTitle = markdownHeading?.[1].length === 1;
    if (isTopLevelTitle) continue;

    const plainHeading = markdownHeading
      ? null
      : normalizeStudyHeading(line.trim(), false);
    const title = markdownHeading
      ? normalizeStudyHeading(markdownHeading[2], true)
      : plainHeading;

    if (title && (markdownHeading?.[1].length === 2 || plainHeading)) {
      saveActiveSection();
      activeSection = { title, text: '', subsections: [] };
      continue;
    }

    if (title && markdownHeading && markdownHeading[1].length >= 3) {
      if (!activeSection) {
        activeSection = { title, text: '', subsections: [] };
      } else {
        saveActiveSubsection();
        activeSubsection = title;
      }
      continue;
    }

    if (activeSubsection) subsectionLines.push(line);
    else if (activeSection) sectionLines.push(line);
    else introduction.push(line);
  }

  saveActiveSection();
  const cleanIntroduction = introduction.map(cleanStudyLine).join('\n').trim();
  if (!sections.length) {
    return [{ title: 'Estudo', text: study.split('\n').map(cleanStudyLine).join('\n').trim(), subsections: [] }];
  }
  if (cleanIntroduction) {
    sections.unshift({ title: 'Apresentação', text: cleanIntroduction, subsections: [] });
  }
  return sections;
}

/** Só letras e números, para comparar um trecho com o versículo sem depender de aspas e pontuação. */
const lettersOf = (text) => String(text ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * Arruma as aspas de um trecho: um par por fora e, na fala dentro dele, aspas simples.
 * @param {string} raw Trecho como a IA escreveu.
 * @returns {string} Trecho pronto para a tela.
 */
function tidyExcerpt(raw) {
  // Aspas de fora: todas as do começo (““ e ” trocada) e a última do fim. A vírgula solta do começo também sai.
  const inner = raw.replace(/^[“”"\s,;.]+/, '').replace(/[”"]\s*$/, '');
  let open = 0;
  let text = '';
  for (const char of inner) {
    if (char === '“') {
      open += 1;
      text += '‘';
    } else if (char === '”') {
      // Aspa que fecha algo aberto fora deste trecho não aparece.
      if (open > 0) {
        open -= 1;
        text += '’';
      }
    } else {
      text += char;
    }
  }
  // "beber?;" e "estrangeira’.": sobra da pontuação que vinha depois da fala.
  text = text.trim().replace(/([?!.…])[;,.]+$/, '$1').replace(/’[;.]$/, '’');
  return `“${text}${'’'.repeat(open)}”`;
}

/**
 * Lê um parágrafo do "Frase por frase": “trecho” — explicação. Quando o versículo tem uma fala, a IA
 * escreve aspas dentro de aspas de vários jeitos (““Como...?”” —, “ou: “Ele...”.” —, ou: “Ele...”. —);
 * o trecho vai até a última delas.
 * @param {string} paragraph Parágrafo.
 * @param {string} [verseText] Versículo estudado: confirma o trecho que veio sem a aspa do começo.
 * @returns {{excerpt: string, explanation: string}|null} Partes, ou null se não for um trecho.
 */
export function readStudyPiece(paragraph, verseText = '') {
  const piece = (end) => ({
    excerpt: tidyExcerpt(paragraph.slice(0, end)),
    explanation: paragraph.slice(end).replace(/^\s*(?:[—–-]+\s*|:\s*)?/, ''),
  });
  const start = /^(?:“[^”]+”|"[^"]+"|”[^”“]+”)/.exec(paragraph);
  if (start) {
    let end = start[0].length;
    // Outra aspa de fechar logo depois, com ou sem pontuação no meio: ainda é o trecho.
    for (let more; (more = /^[.,;:!?…)]*[”"]/.exec(paragraph.slice(end))); end += more[0].length);
    // Fala no meio do trecho (“Ele disse: “Vai” e saiu” — ...): segue até a aspa que vem antes do travessão.
    const excerpt = paragraph.slice(0, end);
    if (excerpt.split('“').length > excerpt.split('”').length) {
      const rest = /^[^“”\n—–]+”(?=\s*[—–])/.exec(paragraph.slice(end));
      if (rest) end += rest[0].length;
    }
    return piece(end);
  }
  // Sem a aspa do começo (ou: “Ele...”. — ...): só quando o trecho está mesmo no versículo.
  const bare = /^[^“”"\n—–]{1,60}“[^”\n]+”[.,;:!?]*(?=\s*[—–])/.exec(paragraph);
  return bare && lettersOf(verseText).includes(lettersOf(bare[0])) ? piece(bare[0].length) : null;
}

/** Referência no começo de uma ligação: "João 8:48", "1 João 4:9–10". */
const LEADING_REFERENCE = /^\s*(?:[-•*]\s*)?((?:[1-3]\s*)?\p{L}[\p{L}\s]*?\s\d+:\d+(?:\s*[–—-]\s*\d+(?::\d+)?)?)(?=\s|[,.:;)]|$)/u;

/**
 * Tira das Ligações as passagens que o Frase por frase já citou. O pedido proíbe a repetição, mas a IA
 * às vezes repete (João 8:48 em João 4:9, Salmos 84:11 em Salmos 23:1).
 * @param {string} linksText Texto da parte Ligações na Bíblia.
 * @param {string} phraseText Texto da parte Frase por frase.
 * @returns {string} Ligações sem repetição; se todas se repetem, ficam como estavam.
 */
export function dropRepeatedLinks(linksText, phraseText) {
  const plain = (text) => String(text ?? '').toLowerCase().replace(/[—–]/g, '-').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ');
  const phrase = plain(phraseText);
  // Cada ligação vai da linha com a referência até a próxima referência.
  const links = [];
  for (const line of String(linksText ?? '').split('\n')) {
    const reference = LEADING_REFERENCE.exec(line)?.[1] ?? '';
    if (reference || !links.length) links.push({ reference: plain(reference).trim(), lines: [line] });
    else links.at(-1).lines.push(line);
  }
  const cited = ({ reference }) => {
    if (!reference) return false;
    for (let at = phrase.indexOf(reference); at >= 0; at = phrase.indexOf(reference, at + 1)) {
      // "João 8:4" não é "João 8:48", e "João 4:9" não é "1 João 4:9".
      if (!/^(?:\d|-\d)/.test(phrase.slice(at + reference.length)) && !/(?:[1-3] ?|\p{L})$/u.test(phrase.slice(0, at))) return true;
    }
    return false;
  };
  const kept = links.filter((link) => !cited(link));
  return kept.some((link) => link.reference) ? kept.map((link) => link.lines.join('\n')).join('\n') : String(linksText ?? '');
}

/**
 * Recria a parte "Frase por frase" quando a IA esquece o título e os pedaços ficam colados no Contexto
 * (aconteceu em Mateus 16:18). Os pedaços são reconhecidos porque começam com um trecho do versículo.
 * @param {Array<{title: string, text: string, subsections: Array<object>}>} sections Partes lidas do estudo.
 * @param {string} verseText Versículo estudado.
 * @returns {Array<{title: string, text: string, subsections: Array<object>}>} Partes, com a que faltava.
 */
export function restoreVerseSections(sections, verseText) {
  const verse = lettersOf(verseText);
  if (!verse) return sections;
  // Texto antes do primeiro título: num versículo a fundo, é o Contexto sem o título dele.
  const named = sections.some((section) => section.title === 'Contexto')
    ? sections
    : sections.map((section) => (section.title === 'Apresentação' ? { ...section, title: 'Contexto' } : section));
  if (named.some((section) => section.title === 'Frase por frase')) return named;

  const isPiece = (line) => {
    const piece = readStudyPiece(line.trim(), verseText);
    if (!piece) return false;
    const letters = lettersOf(piece.excerpt);
    // Uma palavra solta entre aspas no Contexto não é um pedaço, a não ser que o versículo seja só ela.
    return verse.includes(letters) && (letters.length >= 8 || letters === verse);
  };
  return named.flatMap((section) => {
    if (section.title !== 'Contexto') return [section];
    const lines = section.text.split('\n');
    const first = lines.findIndex(isPiece);
    if (first < 0) return [section];
    const before = lines.slice(0, first).join('\n').trim();
    const pieces = { title: 'Frase por frase', text: lines.slice(first).join('\n').trim(), subsections: section.subsections };
    return before ? [{ ...section, text: before, subsections: [] }, pieces] : [pieces];
  });
}

/**
 * Separa o "Frase por frase" em parágrafos: por linha em branco ou por linha que começa com um trecho.
 * @param {string} text Texto da parte.
 * @returns {string[]} Parágrafos.
 */
export function splitPhraseParagraphs(text) {
  return String(text ?? '').split(/\n\s*\n|\n(?=\s*[“"”])/).map((part) => part.trim()).filter(Boolean);
}

/**
 * Lê a resposta de um versículo a fundo já arrumada: recria a parte "Frase por frase" sem título e tira
 * das Ligações o que já foi citado. A tela e o texto para enviar usam a mesma leitura.
 * @param {string} study Texto da IA.
 * @param {string} verseText Versículo estudado.
 * @returns {Array<{title: string, text: string, subsections: Array<object>}>} Partes na ordem de leitura.
 */
export function readVerseStudy(study, verseText) {
  const sections = restoreVerseSections(splitStudySections(study), verseText);
  const phraseText = sections.find((section) => section.title === 'Frase por frase')?.text ?? '';
  return sections.map((section) => (section.title === 'Ligações na Bíblia'
    ? { ...section, text: dropRepeatedLinks(section.text, phraseText) }
    : section));
}

/**
 * Põe o versículo entre aspas, com as falas dentro dele em aspas simples.
 * @param {string} text Versículo.
 * @returns {string} Versículo entre aspas.
 */
export function quoteVerse(text) {
  return tidyExcerpt(String(text ?? '').trim());
}
