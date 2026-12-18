/**
 * "Instalar app": decide o que mostrar (botão de instalar, instruções do iPhone ou nada).
 * Funções puras; quem mexe na tela e nos eventos do navegador é o app.mjs.
 */

/** Quando a pessoa toca em "Agora não", o cartão some por este tempo (o item "Instalar app" do menu continua). */
export const INSTALL_DISMISS_KEY = 'biblia-viva:install-dismissed';
export const INSTALL_SNOOZE_DAYS = 30;

/**
 * iPhone e iPad não avisam que dá para instalar: lá é "Compartilhar > Adicionar à Tela de Início".
 * O iPad novo se apresenta como Mac, por isso o teste do toque.
 * @param {{userAgent?: string, maxTouchPoints?: number}} navigatorLike Dados do navegador.
 * @returns {boolean} true em iPhone, iPod e iPad.
 */
export function isIosDevice({ userAgent = '', maxTouchPoints = 0 } = {}) {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/**
 * O que oferecer.
 * @param {{standalone: boolean, ios: boolean, canPrompt: boolean, dismissedAt?: number|null, now?: number}} situation
 *   standalone: já aberto como app; canPrompt: o navegador ofereceu instalar (beforeinstallprompt).
 * @returns {{mode: 'prompt'|'ios'|null, showCard: boolean}} mode: como instalar (null = não dá ou já instalado);
 *   showCard: mostrar o cartão no topo (falso durante a pausa de "Agora não").
 */
export function installOffer({ standalone, ios, canPrompt, dismissedAt = null, now = Date.now() }) {
  if (standalone) return { mode: null, showCard: false };
  const mode = canPrompt ? 'prompt' : (ios ? 'ios' : null);
  if (!mode) return { mode: null, showCard: false };
  const snoozed = Number.isFinite(dismissedAt) && now - dismissedAt < INSTALL_SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  return { mode, showCard: !snoozed };
}
