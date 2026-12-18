// Gera o par de chaves VAPID (identifica o servidor de notificações para os serviços de push).
//
// Uso (Node 20 ou mais novo), dentro da pasta notificacoes:
//   node tools/gerar-chaves-vapid.mjs
//
// Ele mostra:
// - a chave PÚBLICA: vai no wrangler.toml (VAPID_PUBLIC_KEY) e no app (src/notify-config.mjs);
// - a chave PRIVADA (JWK): é SEGREDO. Só vai para a Cloudflare com
//     npx wrangler secret put VAPID_PRIVATE_JWK
//   Nunca coloque no GitHub, no app ou no wrangler.toml.
// Gere uma vez só: trocar as chaves obriga todo mundo a ativar a notificação de novo.
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
const publicKey = Buffer.from(raw).toString('base64url');
const privateJwk = JSON.stringify({ kty: 'EC', crv: 'P-256', d: jwk.d, x: jwk.x, y: jwk.y });

console.log('\nChave PÚBLICA (wrangler.toml VAPID_PUBLIC_KEY e src/notify-config.mjs vapidPublicKey):\n');
console.log(publicKey);
console.log('\nChave PRIVADA (SEGREDO; cole quando "npx wrangler secret put VAPID_PRIVATE_JWK" pedir):\n');
console.log(privateJwk);
console.log('\nGuarde a privada num lugar seguro (gerenciador de senhas). Não envie para o GitHub.\n');
