/**
 * Configuração da notificação diária (servidor de notificações na Cloudflare).
 *
 * Estes valores são PÚBLICOS e podem ir para o GitHub:
 * - workerUrl: endereço do Worker publicado (ex.: https://biblia-viva-notificacoes.SEU-USUARIO.workers.dev);
 * - vapidPublicKey: a chave PÚBLICA gerada por notificacoes/tools/gerar-chaves-vapid.mjs.
 * A chave PRIVADA nunca entra aqui: ela fica só nos segredos da Cloudflare.
 *
 * Enquanto os dois estiverem vazios, a notificação diária não aparece no app.
 * Passo a passo: notificacoes/README.md.
 */
export const notifyConfig = {
  workerUrl: 'https://biblia-viva-notificacoes.marcio-biblia.workers.dev',
  vapidPublicKey: 'BHnJVa3q-IvOIKp_lk_qT7dSUEClrH86qHHqJ_QYVilk1kohBjDJalLTZIuLdSfP2NRPGS8smBvIh7lPdS3mL-E',
};
