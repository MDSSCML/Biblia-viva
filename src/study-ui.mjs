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
