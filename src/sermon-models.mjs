// Modelos do Gemini da mini pregação: os melhores do nível gratuito primeiro, e o de sempre quando eles não respondem.
// Módulo puro, usado pelos dois caminhos da IA (src/gemini-provider.mjs e src/study-firebase.mjs).
//
// Por que existe: o gemini-3.5-flash-lite responde rápido e tem cota grande, mas errava o que lia e conferia mal
// o próprio plano ("Jesus não enviou o seu Filho", em João 3:17). Os modelos daqui também são gratuitos, só que
// com cerca de 20 pedidos por dia cada um, contados em separado e por projeto. Se um dia o projeto do Google tiver
// cobrança ativada, eles passam a ser pagos: nesse caso, deixe as três listas vazias.
//
// Por que eles correm juntos: no nível gratuito, um modelo cheio às vezes demora mais de um minuto para dizer que não
// pode. Esperando um de cada vez, três pregações levaram quase meia hora, e 84% do tempo foi espera. Agora, quando
// um demora, o seguinte começa também, e vale quem responder primeiro.
//
// O estudo do versículo e "Pergunte sobre o capítulo" não passam por aqui: continuam no modelo de sempre.

/**
 * Do preferido ao reserva, conforme o pedido. O gemini-helium (dezembro de 2026) é o substituto do gemini-4-hydrogen
 * indicado pelo Google; o Hydrogen não respondeu nenhuma das 7 vezes no primeiro dia de teste e ficou de reserva.
 */
export const SERMON_MODELS = Object.freeze({
  plan: Object.freeze(['gemini-helium', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-4-hydrogen']),
  // Outro modelo confere o plano: quem errou tende a não ver o próprio erro.
  check: Object.freeze(['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-helium', 'gemini-4-hydrogen']),
  text: Object.freeze(['gemini-helium', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-4-hydrogen']),
});

/** Quanto eles raciocinam (vazio: o padrão de cada um, que é o maior no Helium e no Hydrogen). */
const THINKING = Object.freeze({ plan: '', check: 'MEDIUM', text: 'MEDIUM' });
/** O modelo de sempre raciocina no mínimo por padrão. Na pregação, raciocina mais, sobretudo no plano. */
export const BASE_THINKING = Object.freeze({ plan: 'HIGH', check: 'HIGH', text: 'MEDIUM' });

/**
 * Tempo máximo de um pedido. Modelo que raciocina demora mais que os 45 segundos do estudo: no teste, um passo só
 * levou de 29 a 81 segundos, e o texto inteiro é quatro vezes maior.
 */
export const SERMON_TIMEOUT_MS = Object.freeze({ one: 110000, whole: 150000 });
export const sermonTimeout = (sermon) => (sermon.until ? SERMON_TIMEOUT_MS.whole : SERMON_TIMEOUT_MS.one);

/**
 * Quanto esperar por um modelo antes de o seguinte começar também. É mais que o tempo comum de uma resposta: chamar
 * outro antes da hora gasta a cota dele à toa. Com a fila toda lenta, a soma fica abaixo dos 300 segundos em que o
 * navegador desiste.
 */
export const PATIENCE_MS = Object.freeze({ plan: 40000, check: 30000, text: 35000, whole: 40000 });

/** Quanto um modelo descansa depois de falhar, conforme o motivo. */
const REST_MS = Object.freeze({
  // Cota por minuto: um minuto basta. Cota do dia: não adianta insistir a cada pedido.
  minute: 60 * 1000,
  day: 60 * 60 * 1000,
  // Fora do ar ou resposta vazia; e quem demorou demais.
  busy: 2 * 60 * 1000,
  slow: 3 * 60 * 1000,
  refused: 10 * 60 * 1000,
  // Nome que não existe mais: fica de fora até abrir o app de novo.
  missing: Infinity,
});

/** O motivo em palavras, para a janela do servidor local. */
export const REST_REASONS = Object.freeze({
  minute: 'cota do minuto cheia', day: 'cota do dia acabou', busy: 'cheio ou fora do ar', slow: 'demorou demais',
  refused: 'recusou o pedido', missing: 'não existe mais com este nome',
});

/** Tipo do pedido: o plano, a conferência dele ou o texto. */
const kindOf = (sermon) => (sermon.part === 0 ? (sermon.check ? 'check' : 'plan') : 'text');

/**
 * Fila de modelos, com memória de quem está descansando.
 * @param {{models?: {plan: string[], check: string[], text: string[]}, now?: () => number}} [options] Listas e relógio (para testes).
 * @returns {{order: (sermon: object) => string[], rest: (model: string, reason: string) => void}} Fila.
 */
export function createModelQueue({ models = SERMON_MODELS, now = Date.now } = {}) {
  const resting = new Map();
  return {
    /** Modelos melhores a tentar agora, em ordem. O de sempre não entra: quem chama o põe no fim. */
    order(sermon) {
      const list = models[kindOf(sermon)];
      const awake = list.filter((model) => (resting.get(model)?.until ?? 0) <= now());
      if (!sermon.until) return awake;
      // O texto inteiro só sai bem de um modelo melhor: antes de desistir, chama também quem só estava lento.
      return [...awake, ...list.filter((model) => !awake.includes(model) && ['busy', 'slow'].includes(resting.get(model).reason))];
    },
    rest: (model, reason) => { resting.set(model, { until: now() + (REST_MS[reason] ?? REST_MS.busy), reason }); },
  };
}

/**
 * Motivo da falha de um modelo, pelo número da resposta e pelo texto do erro do Google.
 * @param {number|undefined} status Número da resposta HTTP.
 * @param {string} [detail] Corpo do erro (traz "PerDay" quando acabou a cota do dia).
 * @returns {'minute'|'day'|'missing'|'refused'|'busy'} Motivo.
 */
export function restReason(status, detail = '') {
  if (status === 429) return /PerDay/i.test(detail) ? 'day' : 'minute';
  if (status === 400 || status === 404) return 'missing';
  return status === 401 || status === 403 ? 'refused' : 'busy';
}

/** Espera de verdade; nos testes, o relógio é outro. */
const setLater = (run, ms) => {
  const timer = setTimeout(run, ms);
  return () => clearTimeout(timer);
};

/**
 * Faz um pedido da pregação. Começa pelo primeiro modelo; se ele falha, ou demora mais que a paciência, o seguinte
 * começa também. Vale a primeira resposta, e os outros param.
 * @param {object} options Dados.
 * @param {ReturnType<typeof createModelQueue>} options.queue Fila.
 * @param {object} options.sermon Campo sermon do pedido (part 0 é o plano ou a conferência dele; until, vários trechos de uma vez).
 * @param {string} options.base Modelo de sempre, o último a entrar; vazio, só valem os da fila.
 * @param {(attempt: {model: string, thinking: string, stop: AbortSignal}) => Promise<string>} options.call Faz o pedido a um modelo e para quando stop avisa. O erro traz `rest` (motivo) quando outro modelo pode atender.
 * @param {(used: {model: string, seconds: number, text: string, skipped: Array<{model: string, reason: string}>}) => void} [options.onUsed] Avisa quem respondeu (model vazio: ninguém) e quem ficou para trás.
 * @param {() => number} [options.now] Relógio.
 * @param {(run: () => void, ms: number) => () => void} [options.later] Agenda uma função e devolve como desistir dela.
 * @returns {Promise<string>} Texto.
 */
export function askSermonModels({ queue, sermon, base, call, onUsed = () => {}, now = Date.now, later = setLater }) {
  const kind = kindOf(sermon);
  const line = queue.order(sermon).map((model) => ({ model, thinking: THINKING[kind] }));
  if (base) line.push({ model: base, thinking: BASE_THINKING[kind] });
  const patience = sermon.until ? PATIENCE_MS.whole : PATIENCE_MS[kind];
  const start = now();
  const running = new Map();
  const skipped = [];
  let entered = 0;
  let over = false;
  let failure = Object.assign(new Error('Nenhum modelo disponível agora.'), { rest: 'busy' });
  let forgetNext = () => {};
  return new Promise((resolve, reject) => {
    const finish = (model, text) => {
      over = true;
      forgetNext();
      for (const [other, { controller, since }] of running) {
        controller.abort();
        // Quem acabou de entrar não teve tempo de responder: não é lento, e pode ser chamado no pedido seguinte.
        if (other === base || now() - since < patience) continue;
        queue.rest(other, 'slow');
        skipped.push({ model: other, reason: 'slow' });
      }
      onUsed({ model, seconds: Math.round((now() - start) / 1000), text, skipped });
    };
    const enter = () => {
      forgetNext();
      if (over || entered >= line.length) return;
      const { model, thinking } = line[entered];
      entered += 1;
      const controller = new AbortController();
      running.set(model, { controller, since: now() });
      forgetNext = later(enter, patience);
      call({ model, thinking, stop: controller.signal }).then((text) => {
        running.delete(model);
        if (over) return;
        finish(model, text);
        resolve(text);
      }, (error) => {
        running.delete(model);
        if (over) return;
        // Sem motivo, não é culpa do modelo (cancelado, sem chave, IA não ativada): trocar não resolve.
        if (!error?.rest) {
          over = true;
          forgetNext();
          for (const { controller: other } of running.values()) other.abort();
          reject(error);
          return;
        }
        if (model !== base) queue.rest(model, error.rest);
        skipped.push({ model, reason: error.rest });
        // Se todos falharem, sobe o erro do de sempre: é ele que diz se vale a pena esperar a cota.
        if (model === base || !base) failure = error;
        if (entered < line.length) enter();
        else if (!running.size) {
          finish('', '');
          reject(failure);
        }
      });
    };
    if (line.length) enter();
    else reject(failure);
  });
}
