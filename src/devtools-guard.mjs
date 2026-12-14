/**
 * Dificulta abrir as ferramentas do desenvolvedor no site publicado.
 *
 * ATENÇÃO: isto NÃO é segurança de verdade. O código está público no GitHub e qualquer
 * pessoa ainda pode abrir as ferramentas pelo menu do navegador, usar view-source:,
 * desativar o JavaScript ou baixar os arquivos. Serve apenas para desencorajar curiosos.
 * O que protege o app de verdade é a restrição da apiKey e o App Check (veja o README).
 *
 * Fica DESLIGADO em localhost e 127.0.0.1, para você conseguir depurar no seu computador.
 * Para depurar o site publicado, mude "enabled" para false, publique, depure e volte para true.
 */
export const devtoolsGuardConfig = {
  // Liga ou desliga toda a proteção.
  enabled: true,
  // Mantém a proteção desligada no seu computador (localhost e 127.0.0.1).
  disableOnLocalhost: true,
  // Bloqueia F12, Ctrl+Shift+I/J/C/K, Ctrl+U e Ctrl+S (e Cmd+Option+I/J/C/U, Cmd+U e Cmd+S no Mac).
  blockShortcuts: true,
  // Bloqueia o menu do botão direito (onde fica o "Inspecionar").
  blockContextMenu: true,
  // false: o botão direito continua funcionando em campos de texto (colar, corretor ortográfico).
  blockContextMenuInFields: false,
  // Armadilha com "debugger": se as ferramentas abrirem, a página pausa e o app detecta a pausa.
  detectWithDebugger: true,
  // Detecção pelo tamanho da janela. Desligada por padrão: zoom e barras laterais dão falso positivo.
  detectBySize: false,
  // O que fazer ao detectar: 'cover' troca a página por um aviso; 'blank' sai para uma página em branco.
  onDetect: 'cover',
  // Intervalo entre as verificações, em milissegundos.
  checkIntervalMs: 1000,
};

// Pausa mínima, em milissegundos, para considerar que o "debugger" parou a página.
const DEBUGGER_PAUSE_MS = 200;
// Diferença mínima entre a janela e a área da página para a detecção por tamanho.
const SIZE_THRESHOLD_PX = 160;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
// Teclas usadas pelos atalhos, pela posição física (funciona em qualquer layout de teclado).
const DEVTOOLS_KEYS = new Set(['KeyI', 'KeyJ', 'KeyC', 'KeyK']);
const MAC_DEVTOOLS_KEYS = new Set(['KeyI', 'KeyJ', 'KeyC', 'KeyU']);

/**
 * Indica se o atalho de teclado abre as ferramentas, o código-fonte ou salva a página.
 * @param {{key?: string, code?: string, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, altKey?: boolean}} event Evento de teclado.
 * @returns {boolean} Verdadeiro quando o atalho deve ser bloqueado.
 */
export function isBlockedShortcut(event) {
  if (!event) return false;
  if (event.key === 'F12' || event.code === 'F12') return true;
  const command = Boolean(event.ctrlKey || event.metaKey);
  if (!command) return false;
  // Ctrl+Shift+I/J/C/K (Chrome, Edge e Firefox) e o equivalente com Cmd.
  if (event.shiftKey && !event.altKey && DEVTOOLS_KEYS.has(event.code)) return true;
  // Cmd+Option+I/J/C/U no Mac.
  if (event.metaKey && event.altKey && MAC_DEVTOOLS_KEYS.has(event.code)) return true;
  // Ctrl+U (ver código-fonte) e Ctrl+S (salvar a página), sem outras teclas.
  if (!event.shiftKey && !event.altKey && (event.code === 'KeyU' || event.code === 'KeyS')) return true;
  return false;
}

/**
 * Decide se o menu do botão direito deve ser bloqueado no elemento clicado.
 * @param {{closest?: Function}|null} target Elemento onde a pessoa clicou.
 * @param {object} config Configuração da proteção.
 * @returns {boolean} Verdadeiro quando o menu deve ser bloqueado.
 */
export function shouldBlockContextMenu(target, config = devtoolsGuardConfig) {
  if (!config.blockContextMenu) return false;
  if (config.blockContextMenuInFields) return true;
  // Em campos de texto o menu continua disponível para colar e corrigir ortografia.
  const field = typeof target?.closest === 'function'
    ? target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')
    : null;
  return !field;
}

/**
 * Executa uma instrução "debugger" nova a cada chamada. Criar a função na hora dificulta
 * marcar o ponto como "nunca pausar aqui" nas ferramentas do desenvolvedor.
 * @returns {void}
 */
function debuggerProbe() {
  // eslint-disable-next-line no-new-func
  new Function('debugger')();
}

/**
 * Troca o conteúdo da página por um aviso (ou sai dela), uma única vez.
 * @param {object} environment Objeto global da página.
 * @param {object} config Configuração da proteção.
 * @returns {void}
 */
function reactToDevtools(environment, config) {
  if (config.onDetect === 'blank') {
    environment.location.replace('about:blank');
    return;
  }
  const doc = environment.document;
  const overlay = doc.createElement('div');
  overlay.setAttribute('role', 'alert');
  Object.assign(overlay.style, {
    position: 'fixed', inset: '0', zIndex: '2147483647', display: 'grid', placeItems: 'center',
    padding: '24px', background: '#294b3b', color: '#fffefa', textAlign: 'center',
    font: '18px/1.6 Georgia, "Times New Roman", serif',
  });
  const box = doc.createElement('div');
  const title = doc.createElement('p');
  title.textContent = 'As ferramentas do desenvolvedor não estão disponíveis neste site.';
  const hint = doc.createElement('p');
  hint.textContent = 'Feche-as e recarregue a página para continuar a leitura.';
  const reload = doc.createElement('button');
  reload.type = 'button';
  reload.textContent = 'Recarregar';
  Object.assign(reload.style, {
    marginTop: '12px', padding: '10px 18px', border: '0', borderRadius: '8px',
    background: '#e3eddf', color: '#294b39', font: '600 16px system-ui, sans-serif', cursor: 'pointer',
  });
  reload.addEventListener('click', () => environment.location.reload());
  box.append(title, hint, reload);
  overlay.append(box);
  // Remove o app da página: o painel Elements passa a mostrar só o aviso.
  doc.body.replaceChildren(overlay);
}

/**
 * Liga a proteção na página. Fora do navegador (testes) e em localhost fica desligada.
 * @param {object} [options] Dependências, substituíveis nos testes.
 * @returns {{active: boolean, reason?: string, stop?: Function, isDetected?: () => boolean}} Estado da proteção.
 */
export function installDevtoolsGuard({
  config = devtoolsGuardConfig,
  environment = globalThis,
  now = () => environment.performance?.now?.() ?? Date.now(),
  probe = debuggerProbe,
  setIntervalFn = (callback, ms) => environment.setInterval(callback, ms),
  clearIntervalFn = (id) => environment.clearInterval(id),
} = {}) {
  if (!config.enabled) return { active: false, reason: 'desligada na configuração' };
  const protocol = environment.location?.protocol;
  if (protocol !== 'http:' && protocol !== 'https:') return { active: false, reason: 'fora de uma página web' };
  if (typeof environment.addEventListener !== 'function' || !environment.document?.body) {
    return { active: false, reason: 'página sem documento' };
  }
  const hostname = String(environment.location.hostname ?? '').toLowerCase();
  if (config.disableOnLocalhost && LOCAL_HOSTNAMES.has(hostname)) {
    return { active: false, reason: 'desligada em localhost' };
  }

  let detected = false;
  let timer = null;

  const onKeyDown = (event) => {
    if (config.blockShortcuts && isBlockedShortcut(event)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  const onContextMenu = (event) => {
    if (shouldBlockContextMenu(event.target, config)) {
      event.preventDefault();
    }
  };

  // Para tudo e reage uma única vez.
  const detect = () => {
    if (detected) return;
    detected = true;
    if (timer !== null) clearIntervalFn(timer);
    reactToDevtools(environment, config);
  };

  // Uma verificação: mede quanto tempo o "debugger" segurou a página e, se ligado, o tamanho da janela.
  const check = () => {
    if (detected) return;
    if (config.detectWithDebugger) {
      const start = now();
      probe();
      if (now() - start > DEBUGGER_PAUSE_MS) {
        detect();
        return;
      }
    }
    if (config.detectBySize) {
      const { outerWidth = 0, innerWidth = 0, outerHeight = 0, innerHeight = 0 } = environment;
      // outer* zerado acontece em celulares e janelas especiais: nesse caso não dá para medir.
      if (outerWidth > 0 && outerHeight > 0
          && (outerWidth - innerWidth > SIZE_THRESHOLD_PX || outerHeight - innerHeight > SIZE_THRESHOLD_PX)) {
        detect();
      }
    }
  };

  // Captura antes de qualquer outro código da página.
  environment.addEventListener('keydown', onKeyDown, true);
  environment.addEventListener('contextmenu', onContextMenu, true);
  if (config.detectWithDebugger || config.detectBySize) {
    timer = setIntervalFn(check, config.checkIntervalMs);
  }

  return {
    active: true,
    isDetected: () => detected,
    check,
    stop() {
      environment.removeEventListener?.('keydown', onKeyDown, true);
      environment.removeEventListener?.('contextmenu', onContextMenu, true);
      if (timer !== null) clearIntervalFn(timer);
    },
  };
}

// Liga automaticamente ao ser importado pelo app (app.mjs importa este arquivo primeiro).
installDevtoolsGuard();
