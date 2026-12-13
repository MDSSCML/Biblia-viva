/**
 * Configuração do estudo por IA pelo Firebase AI Logic (sem servidor próprio).
 *
 * Estes valores são PÚBLICOS e podem ir para o GitHub: eles identificam o projeto Firebase,
 * mas não dão acesso ao Gemini sozinhos. A chave do Gemini fica guardada no Firebase e
 * NUNCA entra neste arquivo.
 *
 * Antes de publicar, siga a seção "Estudo por IA no GitHub Pages" do README, principalmente
 * a restrição da chave "apiKey" abaixo no Google Cloud (sem a Generative Language API).
 *
 * Enquanto apiKey, projectId, appId ou recaptchaSiteKey estiverem vazios, o app usa o
 * servidor Node local em localhost e informa que o estudo não está configurado nos outros endereços.
 */
export const firebaseStudyConfig = {
  // Copie do console do Firebase: Configurações do projeto > Seus apps > App da Web > firebaseConfig.
  // Pode colar o objeto inteiro aqui (authDomain, storageBucket e messagingSenderId também são aceitos).
  firebase: {
    apiKey: "AIzaSyBAf94rNP9z_S_48iTmcye3-Rh1aE-_r_U",
    authDomain: "bibliaviva-66b51.firebaseapp.com",
    projectId: "bibliaviva-66b51",
    storageBucket: "bibliaviva-66b51.firebasestorage.app",
    messagingSenderId: "331257651108",
    appId: "1:331257651108:web:199a4195e1bf3c68122b31"
  },

  // Chave de SITE do reCAPTCHA Enterprise usada pelo App Check (não é a chave secreta).
  recaptchaSiteKey: '6Ld-jUYuAAAAADI7nrtbg_48fjglZIHj5MyDfMoK',

  // Modelo usado no estudo. Precisa estar na lista de modelos do Firebase AI Logic.
  model: 'gemini-3.5-flash-lite',

  // O que usar quando o app é aberto em localhost ou 127.0.0.1:
  // 'server'   -> servidor Node local com o .env (node --env-file=.env server.mjs), como antes;
  // 'firebase' -> Firebase também no computador local (exige token de depuração do App Check).
  localhostUses: 'server',
};
