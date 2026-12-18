// Gera o par de chaves VAPID (identifica o servidor de notificações para os serviços de push).
//
// Uso (Node 20 ou mais novo), dentro da pasta notificacoes:
//   node tools/gerar-chaves-vapid.mjs
//
// Ele mostra:
// - a chave PÚBLICA (87 caracteres, começa com B): vai no wrangler.toml (VAPID_PUBLIC_KEY)
//   e no app (src/notify-config.mjs);
// - a chave PRIVADA (43 caracteres, só letras, números, - e _): é SEGREDO. Só vai para a Cloudflare com
//     npx wrangler secret put VAPID_PRIVATE_JWK
//   Nunca coloque no GitHub, no app ou no wrangler.toml.
//   (O Worker também aceita o formato antigo, a linha {"kty":"EC",...}.)
// Gere uma vez só: trocar as chaves obriga todo mundo a ativar a notificação de novo.
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
const publicKey = Buffer.from(raw).toString('base64url');
// A privada vai só com o "d" (a parte secreta): sem chaves { } nem aspas, não perde pedaço ao colar.
const privateKey = jwk.d;

console.log('\nChave PÚBLICA (wrangler.toml VAPID_PUBLIC_KEY e src/notify-config.mjs vapidPublicKey):\n');
console.log(publicKey);
console.log('\nChave PRIVADA (SEGREDO; cole quando "npx wrangler secret put VAPID_PRIVATE_JWK" pedir):\n');
console.log(privateKey);
console.log('\nGuarde a privada num lugar seguro (gerenciador de senhas). Não envie para o GitHub.\n');
