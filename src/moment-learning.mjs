/**
 * O "Seu momento de hoje" aprende com a pessoa: quando ela procura um assunto, toca numa carinha, abre um
 * tema ou favorita um versículo, o momento passa a trazer mais palavras sobre aquilo.
 *
 * Privacidade (vale para qualquer mudança neste arquivo):
 * - Fica só neste aparelho (localStorage). Não vai para a cópia na nuvem, para a troca de aparelho, para o
 *   grupo, para o servidor da notificação nem para a IA. Não usa cookies.
 * - Guarda só o ASSUNTO e uma pontuação ("ansiedade: 3"). As palavras digitadas nunca são guardadas.
 * - Perguntas à IA e anotações não entram na conta.
 * - A pessoa vê o que foi percebido, tira um assunto, apaga tudo ou desliga (janela "Como o momento é escolhido").
 *
 * Como escolhe:
 * - A partir do dia seguinte, até dois de cada três dias vêm dos assuntos mais fortes; o terceiro vem da
 *   lista comum, para a pessoa também receber o que não procurou.
 * - A pontuação cai pela metade a cada HALF_LIFE_DAYS dias: o que era de um tempo passado vai saindo sozinho.
 * - Os próximos dias já ficam marcados (agenda), e o sw.js lê a mesma agenda: a notificação e o app mostram
 *   sempre o mesmo versículo.
 */
import { pickDailyVerse } from './notify.mjs';

/** Cópia deste aparelho. */
export const LEARNING_KEY = 'biblia-viva:momento-assuntos';
/** Chave no IndexedDB com a agenda, lida pelo sw.js na hora da notificação (há teste conferindo o nome). */
export const AGENDA_DB_KEY = 'momento';
/** Em quantos dias uma procura passa a valer metade. */
export const HALF_LIFE_DAYS = 21;
/** Pontuação mínima para um assunto influenciar o momento. */
export const MIN_SCORE = 1.2;
/** No mesmo dia, um assunto soma no máximo isto (procurar dez vezes não toma conta de tudo). */
export const DAILY_LIMIT = 6;
/** Quantos dias ficam marcados na agenda. */
export const AGENDA_DAYS = 45;
/** Quanto vale cada sinal. */
export const SIGNAL = { emotion: 3, topic: 2, search: 2, favorite: 1.5 };

/** Assuntos e como aparecem para a pessoa. */
export const SUBJECTS = {
  ansiedade: 'Ansiedade', medo: 'Medo e coragem', tristeza: 'Tristeza e consolo', luto: 'Luto e saudade',
  solidao: 'Solidão', cansaco: 'Cansaço', doenca: 'Doença e cura', familia: 'Família',
  amor: 'Amor e amizade', sustento: 'Trabalho e sustento', culpa: 'Culpa e perdão', raiva: 'Raiva e mágoa',
  decisao: 'Decisões', gratidao: 'Gratidão', fe: 'Fé e dúvida', salvacao: 'Jesus e salvação',
  oracao: 'Oração', palavra: 'A Palavra de Deus', espera: 'Espera e paciência', proposito: 'Propósito e valor',
};

/** Assunto de cada carinha de "Como você está hoje?" (src/emotions.mjs). */
export const EMOTION_SUBJECTS = {
  ansioso: ['ansiedade'], triste: ['tristeza'], cansado: ['cansaco'], 'com-medo': ['medo'], grato: ['gratidao'],
  'sem-direcao': ['decisao'], 'com-raiva': ['raiva'],
};

/** Assunto de cada tema da página Temas (bibleTopics, em src/bible-core.mjs). */
export const TOPIC_SUBJECTS = {
  amor: ['amor'], forca: ['cansaco', 'medo'], cura: ['doenca'], ansiedade: ['ansiedade'],
  'tempos-dificeis': ['tristeza', 'cansaco'], raiva: ['raiva'], vida: ['salvacao'], fe: ['fe'], jesus: ['salvacao'],
  deus: ['fe'], 'a-biblia': ['palavra'], 'dez-mandamentos': ['palavra'], 'amando-a-deus': ['oracao'],
  amizade: ['amor'], morte: ['luto'], familia: ['familia'], casamento: ['familia', 'amor'],
};

/**
 * Palavras que levam a cada assunto, sem acento e em minúsculas. Com "*" no fim, vale o começo da palavra
 * ("ansi*" pega ansiedade, ansioso e ansiosa); sem ele, só a palavra inteira.
 */
const SUBJECT_WORDS = {
  ansiedade: 'ansi* preocup* inquiet* nervos* estress* panico insonia dormir durmo sono afobad* agonia pensamentos paz',
  medo: 'medo medos medros* temer temerei tema coragem coraj* assust* perigo perigos protec* proteg* inimigo inimigos inseguranc* apavor* pavor',
  tristeza: 'trist* chor* lagrima* depress* deprim* desanim* aflic* aflit* angusti* consol* sofr* dor dores desesper* abatid* vazio suicid* infeliz trauma*',
  luto: 'luto morte morrer morreu morri morto morta mortos falec* saudade* viuv* sepult* velorio enterro partida ressurrei*',
  solidao: 'solid* sozinh* abandon* desampar* rejei* orfao orfaos isolad* excluid*',
  cansaco: 'cansa* descans* repous* esgot* exaust* fadiga* forca forcas fraquez* fraco fraca sobrecarreg* desgast* aguent* ferias motivac* desmotiv*',
  doenca: 'doenca* doente* cura curar curado curada curou curas enferm* saude cancer hospital remedio* sarar sarou cirurgia* medico medicos tratamento autis*',
  familia: 'famili* filho filhos filha filhas pai pais mae maes casament* casar casad* casal marido* espos* conjuge noiv* divorci* separac* crianca* irmao irmaos irma irmas gravid* gravidez gestant* bebe lar avo avos neto netos adolescen* madrasta padrasto matrimonio',
  amor: 'amor amar ama amou amizad* amigo amigos amiga amigas namor* relacionament* proximo paixao carinho',
  sustento: 'trabalh* empreg* desempreg* dinheiro divida dividas financ* salario* negocio negocios prosper* pobre pobres pobreza riqueza* fome contas dizimo* oferta* provisao aluguel aposentad*',
  culpa: 'culpa* pecado pecados pecador* perdao perdoa* perdoe arrepend* confess* vergonha misericordi* condena* vicio vicios droga* pornograf* alcoolismo tentac* recome*',
  raiva: 'raiva ira irar irado irada odio odeia vinganca* magoa* rancor* briga* ofens* ofend* injustic* traic* traid* furia',
  decisao: 'decis* decid* escolh* direcao caminho caminhos sabedor* vontade futuro planos discern* conselho*',
  gratidao: 'grat* agradec* louvor louvar louve* alegr* feliz felicidade gozo jubil* celebra*',
  fe: 'fe crer creio cre confi* duvid* acredit* incredul* milagre*',
  salvacao: 'salva* salvo salvador eterna ceu graca evangelho cruz jesus cristo batismo conversao converter convertido',
  oracao: 'oracao oracoes orar orai oro clamar clamor jejum suplic* interces* intercede*',
  palavra: 'palavra biblia escritura* mandament* lei leitura estudar',
  espera: 'espera esperar esperanca esperem pacien* aguard* demora* persever* tempo promessa*',
  proposito: 'proposito* chamado vocac* servir servico missao dom dons talento* valor identidade autoestima missionari* evangeliz* evangelismo',
};

const WORD_RULES = Object.entries(SUBJECT_WORDS).flatMap(([subject, words]) => words.split(' ').map((word) => ({
  subject, prefix: word.endsWith('*'), word: word.replace('*', ''),
})));

const plain = (text) => String(text ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/**
 * Assuntos de um texto (o que a pessoa procurou). Devolve só os nomes dos assuntos.
 * @param {string} text Texto da busca.
 * @param {number} [limit] Quantos assuntos, no máximo.
 * @returns {string[]} Assuntos, do primeiro que aparece para o último.
 */
export function subjectsInText(text, limit = 3) {
  // Expressões em que a palavra solta enganaria.
  const clean = plain(text)
    .replace(/\bfilho d[eo] (homem|deus|davi)\b/g, ' jesus ')
    .replace(/\bpai nosso\b/g, ' oracao ')
    .replace(/\btemor d[eo] (deus|senhor)\b/g, ' ')
    // "Perdi meu pai" é luto antes de ser família.
    .replace(/\bperd(?:i|eu|emos|eram)\b(?=.*\b(?:pai|mae|filh[oa]|espos[oa]|marido|mulher|irma[o]?|avo|amig[oa]|bebe)\b)/g, ' luto ')
    .replace(/\b(?:me matar|quero morrer|nao quero (?:mais )?viver)\b/g, ' desesperado ');
  const found = [];
  for (const word of clean.split(/[^a-z0-9]+/).filter(Boolean)) {
    const rule = WORD_RULES.find((item) => (item.prefix ? word.startsWith(item.word) : word === item.word));
    if (rule && !found.includes(rule.subject)) found.push(rule.subject);
  }
  return found.slice(0, limit);
}

/** Frases de quem pode estar em perigo agora, já sem acento. */
const IN_DANGER = new RegExp('\\b(?:suicid\\w*|(?:quero|queria|vou|penso em|pensando em|pensei em|vontade de|melhor) (?:me matar|morrer|sumir|desaparecer)|'
  + 'nao (?:quero|aguento|consigo) (?:mais )?viver|sem vontade de viver|desisti(?:r)? (?:da vida|de viver)|'
  + '(?:quero|queria|vou|penso em|pensando em|pensei em|vontade de) (?:tirar|acabar com) (?:a )?minha (?:propria )?vida)\\b');

/**
 * A pessoa escreveu algo que pode ser um pedido de socorro? Aí o app acolhe, em vez de procurar a frase no texto.
 * @param {string} text Texto digitado.
 * @returns {boolean} true quando pode ser.
 */
export const soundsInDanger = (text) => IN_DANGER.test(plain(text).replace(/[^a-z0-9]+/g, ' '));

/** "AAAA-MM-DD" → número do dia (para contar dias sem se perder com fuso ou horário de verão). */
const dayNumber = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86400000);
const dayKey = (number) => new Date(number * 86400000).toISOString().slice(0, 10);
const isDay = (day) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(dayNumber(day));

/** Nada aprendido ainda. */
export function emptyLearning() {
  return { on: true, scores: {}, seen: {}, agenda: {} };
}

/**
 * Confere o que está guardado e joga fora o que for estranho.
 * @param {unknown} value Valor lido do navegador.
 * @returns {{on: boolean, scores: object, seen: object, agenda: object}} Estado: scores { assunto: { value, day, today } },
 *   seen { versículo: último dia }, agenda { dia: { code, mine, turn } } (turn: ver themeTurn; só no dia de hoje).
 */
export function normalizeLearning(value) {
  const state = emptyLearning();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return state;
  state.on = value.on !== false;
  for (const [subject, score] of Object.entries(value.scores ?? {})) {
    if (Object.hasOwn(SUBJECTS, subject) && Number.isFinite(score?.value) && score.value > 0 && isDay(score.day)) {
      state.scores[subject] = { value: score.value, day: score.day, today: Number.isFinite(score.today) ? score.today : 0 };
    }
  }
  for (const [code, day] of Object.entries(value.seen ?? {})) if (isDay(day)) state.seen[code] = day;
  for (const [day, entry] of Object.entries(value.agenda ?? {})) {
    if (!isDay(day) || typeof entry?.code !== 'string') continue;
    state.agenda[day] = { code: entry.code, mine: entry.mine === true, ...(Number.isInteger(entry.turn) ? { turn: entry.turn } : {}) };
  }
  return state;
}

/** Pontuação de hoje: metade a cada HALF_LIFE_DAYS dias. */
function currentScore({ value, day }, today) {
  return value * 0.5 ** (Math.max(0, dayNumber(today) - dayNumber(day)) / HALF_LIFE_DAYS);
}

/**
 * Soma um sinal (uma busca, um tema, uma carinha, um favorito).
 * @param {object} state Estado (normalizeLearning).
 * @param {string[]} subjects Assuntos do sinal.
 * @param {number} weight Quanto vale (SIGNAL).
 * @param {string} today Hoje ("AAAA-MM-DD").
 * @returns {object} Novo estado.
 */
export function addSignal(state, subjects, weight, today) {
  const scores = { ...state.scores };
  for (const subject of subjects.filter((item) => Object.hasOwn(SUBJECTS, item))) {
    const previous = scores[subject];
    const already = previous?.day === today ? previous.today : 0;
    const added = Math.min(weight, DAILY_LIMIT - already);
    if (added <= 0) continue;
    scores[subject] = {
      value: Number(((previous ? currentScore(previous, today) : 0) + added).toFixed(3)), day: today, today: already + added,
    };
  }
  return { ...state, scores };
}

/**
 * Assuntos que já influenciam o momento, do mais forte para o mais fraco (no máximo quatro).
 * @param {object} state Estado.
 * @param {string} today Hoje.
 * @returns {Array<{subject: string, score: number}>} Assuntos.
 */
export function strongSubjects(state, today) {
  return Object.entries(state.scores)
    .map(([subject, score]) => ({ subject, score: currentScore(score, today) }))
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.subject.localeCompare(b.subject))
    .slice(0, 4);
}

/** O momento já saiu da lista comum? (aprendeu algo ou já tem dias marcados) */
const isPersonal = (state, today) => state.on && (strongSubjects(state, today).length > 0 || Object.keys(state.agenda).length > 0);

const bookOf = (item) => item?.code.split('.')[0];

/**
 * Marca o versículo de hoje e os dos próximos dias. O de hoje nunca muda depois de marcado; os seguintes
 * são refeitos a cada chamada, com o que se sabe agora.
 * @param {object} state Estado.
 * @param {Array<{code: string, theme: string, subjects: string[]}>} list Lista do momento.
 * @param {string} today Hoje.
 * @returns {object} Novo estado (o mesmo, se a pessoa ainda usa a lista comum).
 */
export function planAgenda(state, list, today) {
  if (list.length === 0 || !isPersonal(state, today)) return state;
  const byCode = new Map(list.map((item) => [item.code, item]));
  const start = dayNumber(today);
  const common = (day) => pickDailyVerse(list, new Date(`${dayKey(day)}T12:00:00`));

  // O que já apareceu: os dias marcados até hoje e, para quem estava na lista comum, os últimos 30 dias dela.
  const seen = { ...state.seen };
  if (Object.keys(seen).length === 0) for (let day = start - 30; day < start; day += 1) seen[common(day).code] = dayKey(day);
  const agenda = {};
  for (const [day, entry] of Object.entries(state.agenda)) {
    if (!byCode.has(entry.code) || dayNumber(day) > start) continue;
    seen[entry.code] = day;
    if (dayNumber(day) >= start - 2) agenda[day] = entry;
  }
  agenda[today] ??= { code: common(start).code, mine: false };
  // A oração e a pergunta de hoje também ficam marcadas: procurar algo agora não troca as que estão na tela.
  agenda[today] = { ...agenda[today], turn: themeTurn(state, list, byCode.get(agenda[today].code), today) };
  seen[agenda[today].code] = today;

  const subjects = strongSubjects(state, today);
  const total = subjects.reduce((sum, { score }) => sum + score, 0);
  const served = new Map(subjects.map(({ subject }) => [subject, 0]));
  // lastDay: último dia em que cada versículo apareceu ou vai aparecer.
  const lastDay = new Map(Object.entries(seen).map(([code, day]) => [code, dayNumber(day)]));
  const entryOf = (day) => agenda[dayKey(day)];

  for (let day = start + 1; day <= start + AGENDA_DAYS; day += 1) {
    const before = byCode.get(entryOf(day - 1)?.code);
    // Não repete em um ano, nem o tema ou o livro do dia anterior.
    const free = (item) => (lastDay.get(item.code) ?? -Infinity) < day - 365 && item.theme !== before?.theme && bookOf(item) !== bookOf(before);
    let choice = null;
    let mine = false;
    if (subjects.length > 0 && !(entryOf(day - 1)?.mine && entryOf(day - 2)?.mine)) {
      // O assunto mais "atrasado" em relação à força dele vai primeiro.
      const order = [...subjects].sort((a, b) => served.get(a.subject) * b.score - served.get(b.subject) * a.score);
      for (const { subject } of order) {
        const candidates = list.filter((item) => item.subjects.includes(subject) && free(item));
        // Primeiro os versículos em que o assunto é o principal; depois, os que também tocam em outro assunto da pessoa.
        const fit = (item) => (item.subjects[0] === subject ? 2 : 0)
          + subjects.reduce((sum, other) => sum + (item.subjects.includes(other.subject) ? other.score / total : 0), 0);
        choice = candidates.reduce((best, item) => (!best || fit(item) > fit(best) ? item : best), null);
        if (choice) {
          mine = true;
          served.set(subject, served.get(subject) + 1);
          break;
        }
      }
    }
    if (!choice) {
      // Lista comum: o do dia ou, se ele já apareceu, o próximo livre. Tudo já visto: o visto há mais tempo.
      const first = list.indexOf(common(day));
      const turn = [...list.slice(first), ...list.slice(0, first)];
      choice = turn.find(free) ?? turn.reduce((oldest, item) => (lastDay.get(item.code) < lastDay.get(oldest.code) ? item : oldest));
    }
    agenda[dayKey(day)] = { code: choice.code, mine };
    lastDay.set(choice.code, day);
  }
  return { ...state, seen, agenda };
}

/**
 * Versículo do momento num dia: o da agenda ou o da lista comum.
 * @param {object} state Estado.
 * @param {Array<{code: string}>} list Lista do momento.
 * @param {string} day Dia ("AAAA-MM-DD").
 * @returns {{item: object|null, mine: boolean}} Versículo e se ele foi escolhido pelos assuntos da pessoa.
 */
export function momentFor(state, list, day) {
  const entry = state.agenda[day];
  const planned = entry && list.find((item) => item.code === entry.code);
  if (planned) return { item: planned, mine: entry.mine };
  return { item: pickDailyVerse(list, new Date(`${day}T12:00:00`)), mine: false };
}

/**
 * Quantas vezes o tema do versículo já apareceu para a pessoa: é o que faz a oração e a pergunta variarem.
 * @param {object} state Estado.
 * @param {Array<{code: string, theme: string}>} list Lista do momento.
 * @param {{code: string, theme: string}} item Versículo do dia.
 * @param {string} day Dia.
 * @returns {number} Vez (0, 1, 2...).
 */
export function themeTurn(state, list, item, day) {
  if (Number.isInteger(state.agenda[day]?.turn)) return state.agenda[day].turn;
  const themeOf = new Map(list.map(({ code, theme }) => [code, theme]));
  const shown = Object.entries(state.seen).filter(([code, date]) => date < day && themeOf.get(code) === item.theme).length;
  if (state.agenda[day]) return shown;
  // Lista comum: conta pela posição na lista e pelas voltas que ela já deu.
  const position = list.indexOf(item);
  const same = (items) => items.filter(({ theme }) => theme === item.theme).length;
  return same(list.slice(0, position)) + Math.floor(dayNumber(day) / list.length) * same(list);
}

/**
 * Liga ou desliga. Desligado, os próximos dias voltam para a lista comum; o de hoje não muda.
 * @param {object} state Estado.
 * @param {boolean} on Ligado.
 * @param {string} today Hoje.
 * @returns {object} Novo estado.
 */
export function setLearning(state, on, today) {
  return { ...state, on, agenda: on ? state.agenda : onlyToday(state.agenda, today) };
}

/**
 * Tira um assunto da conta, ou todos.
 * @param {object} state Estado.
 * @param {string|null} subject Assunto; null apaga tudo o que foi aprendido.
 * @param {string} today Hoje.
 * @returns {object} Novo estado.
 */
export function forgetSubject(state, subject, today) {
  if (subject === null) return { ...emptyLearning(), on: state.on, agenda: onlyToday(state.agenda, today) };
  const { [subject]: removed, ...scores } = state.scores;
  return { ...state, scores };
}

/** A agenda só com o dia de hoje (o versículo de hoje não troca no meio do dia). */
const onlyToday = (agenda, today) => (agenda[today] ? { [today]: { ...agenda[today], mine: false } } : {});

/**
 * O que o sw.js precisa para a notificação: só os dias e os versículos, sem nenhum assunto.
 * @param {object} state Estado.
 * @returns {{dias: Record<string, string>}} Agenda.
 */
export function notificationAgenda(state) {
  return { dias: Object.fromEntries(Object.entries(state.agenda).map(([day, { code }]) => [day, code])) };
}
