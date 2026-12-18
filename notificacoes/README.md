# Servidor de notificações da Bíblia Viva

Este servidor é um Cloudflare Worker gratuito. Ele envia a notificação diária "Hora da Palavra" no horário que cada pessoa escolheu no app.

## Como funciona

1. No app, a pessoa escolhe um horário e toca em **Ativar**. O navegador pede a permissão e cria um endereço de notificação para o aparelho. O app envia esse endereço, o horário e o fuso para `POST /inscrever`.
2. A cada 30 minutos, nos minutos 00 e 30, o Worker procura quem escolheu aquele horário, no fuso de cada pessoa. Para cada uma, ele manda um aviso **sem conteúdo** ao serviço de notificações do aparelho (Google, Apple, Mozilla ou Microsoft).
3. O aviso acorda o service worker do app (`sw.js`), que mostra "Hora da Palavra" com o versículo do dia (`data/versiculos-notificacao.json`). Ao tocar na notificação, o app abre nesse versículo.

**O que fica guardado:** para cada aparelho, só o endereço de notificação, o código "auth" (que confere quem cancela), o horário, o fuso e o dia da inscrição. Não há nome, e-mail, IP nem dados de leitura. Quem desativa no app tem o registro apagado. Quando um aparelho desinstala o app ou tira a permissão, o serviço de notificações responde "não existe mais" e o Worker apaga o registro sozinho.

**Arquivos:**

- `src/index.mjs`: as rotas e a rodada do agendamento.
- `src/validate.mjs`: a validação do que chega.
- `src/schedule.mjs`: o cálculo do horário em cada fuso.
- `src/webpush.mjs`: a assinatura VAPID e o envio.
- `tools/gerar-chaves-vapid.mjs`: gera as chaves.
- `wrangler.toml`: a configuração.

## Publicar (uma vez só)

Você vai precisar do Node 20 ou mais novo e de uma conta gratuita na Cloudflare (https://dash.cloudflare.com/sign-up). O plano gratuito não pede cartão.

Rode tudo no PowerShell, dentro da pasta `notificacoes`.

### 1. Instalar e entrar na Cloudflare

```powershell
cd notificacoes
npm install
npx wrangler login
```

O navegador abre. Entre na sua conta e autorize.

### 2. Criar onde guardar as inscrições (KV)

```powershell
npx wrangler kv namespace create SUBS
```

O comando mostra um `id`. Copie esse valor para o `wrangler.toml`, no lugar de `COLE_AQUI_O_ID_DO_KV`. Se o wrangler perguntar se quer adicionar ao arquivo de configuração, responda **n**, para não duplicar o bloco.

### 3. Gerar as chaves VAPID

```powershell
npm run chaves
```

O comando mostra duas chaves:

- **Chave PÚBLICA:** cole no `wrangler.toml`, no lugar de `COLE_AQUI_A_CHAVE_PUBLICA`. Ela também vai no app, no passo 6.
- **Chave PRIVADA:** são 43 caracteres (letras, números, `-` e `_`) e é **segredo**. Guarde num gerenciador de senhas. Ela não entra no GitHub, no app nem no `wrangler.toml`. Se você gerou as chaves numa versão anterior, a privada aparece como uma linha `{"kty":"EC",...}`; ela também funciona.

Gere as chaves uma vez só. Se trocar, cada aparelho precisa se inscrever de novo. O app faz isso sozinho quando a pessoa abre, se a permissão continuar dada.

### 4. Publicar o Worker

```powershell
npx wrangler deploy
```

Na primeira vez, a Cloudflare pode pedir um subdomínio `workers.dev`. No fim, aparece o endereço do Worker, por exemplo `https://biblia-viva-notificacoes.SEU-SUBDOMINIO.workers.dev`. Ao abrir esse endereço no navegador, deve aparecer `{"ok":true,"servico":"biblia-viva-notificacoes","chaveVapid":"ausente"}`. O `ausente` é normal aqui: a chave privada entra no próximo passo.

### 5. Guardar a chave privada na Cloudflare

```powershell
npx wrangler secret put VAPID_PRIVATE_JWK
```

Quando o comando pedir, cole a chave PRIVADA e aperte Enter. Depois abra de novo o endereço do Worker: agora deve aparecer `"chaveVapid":"ok"`.

O endereço do Worker mostra só a situação da chave, nunca a chave:
- **`ok`:** a privada e a pública são do mesmo par.
- **`ausente`:** a chave privada não foi enviada.
- **`invalida`:** a chave privada não dá para ler ou não é par da chave pública do `wrangler.toml`. Rode o `secret put` de novo e cole com cuidado. Se estiver na dúvida, cole só os 43 caracteres do valor de `"d"`.

### 6. Ligar no app

No app, preencha `src/notify-config.mjs` com estes dois valores, que são públicos:

```js
export const notifyConfig = {
  workerUrl: 'https://biblia-viva-notificacoes.SEU-SUBDOMINIO.workers.dev',
  vapidPublicKey: 'A_CHAVE_PUBLICA_DO_PASSO_3',
};
```

Depois envie o app para o GitHub. Enquanto esses dois valores estiverem vazios, a notificação não aparece no app.

### 7. Testar

1. Abra o site no celular:
   - **Android:** use o Chrome.
   - **iPhone ou iPad:** primeiro instale o app (Compartilhar → Adicionar à Tela de Início) e abra pelo ícone. O iOS só entrega notificações a sites instalados.
2. Abra a notificação. Há dois caminhos:
   - pela ofensiva: toque nela e depois em **Notificação diária → Ativar**;
   - pelo convite **"Uma notificação para ler todo dia"**, que aparece depois do primeiro capítulo lido.
3. Escolha o horário e toque em **Ativar**. Para ver como a notificação fica, toque em **Enviar um teste agora**.
4. Para ver as rodadas, use `npx wrangler tail` ou o painel da Cloudflare (Workers → biblia-viva-notificacoes → Logs). Cada rodada registra uma linha como esta:

```json
{"rodada":"2026-12-18T10:30:00.000Z","due":3,"sent":3,"gone":0,"failed":0,"skipped":0}
```

## Problemas comuns

- **`Unexpected non-whitespace character after JSON` ou `Chave VAPID privada ilegível` nos registros:** a chave privada foi colada com um pedaço faltando. Rode `npx wrangler secret put VAPID_PRIVATE_JWK` de novo e cole a chave inteira, ou só o valor de `"d"`. O Worker já aceita a linha sem o `{` do começo ou o `}` do fim.
- **`A chave VAPID privada não é par da pública`:** a chave pública do `wrangler.toml` (e do app) é de outra geração. Use as duas que saíram juntas do `npm run chaves`.
- **A notificação não chegou no horário:** abra o endereço do Worker e confira se aparece `"chaveVapid":"ok"`. Depois procure a rodada daquele horário em Observabilidade.

## Mudanças depois

- **Novo site ou outro endereço:** inclua a origem em `ALLOWED_ORIGINS` no `wrangler.toml` e rode `npx wrangler deploy`.
- **Mudar o código do Worker:** `npx wrangler deploy`.
- **Desligar tudo:** `npx wrangler delete`. Esvazie também o `src/notify-config.mjs` do app.

## Testar no computador (opcional)

Crie o arquivo `notificacoes/.dev.vars` com a chave privada entre aspas simples. Esse arquivo fica fora do Git, pelo `.gitignore`.

```text
VAPID_PRIVATE_JWK=A_CHAVE_PRIVADA_DE_43_CARACTERES
```

Depois rode:

```powershell
npm run dev
```

Para disparar uma rodada na hora, abra `http://localhost:8787/__scheduled?cron=*/30+*+*+*+*`. No app local (`node server.mjs`), use `workerUrl: 'http://localhost:8787'`.

Os testes automáticos do Worker ficam na raiz do app: `node --test test\notificacoes.test.mjs`.

## Limites do plano gratuito

- **Avisos por horário:** cada rodada pode fazer cerca de 45 pedidos (o limite gratuito é 50 por execução). Isso dá para umas **40 pessoas no mesmo horário**; pessoas em horários diferentes não se somam. Se passar disso, quem sobra fica sem o aviso naquele dia, e a ordem gira a cada dia para não ser sempre a mesma pessoa. Com o plano pago da Cloudflare, aumente com a variável `MAX_SUBREQUESTS`.
- **Gravações no KV:** são até 1.000 por dia. Ativar ou mudar o horário gasta 1. A confirmação semanal do app só grava quando algo mudou.
- **Pontualidade:** o aviso sai nos minutos 00 e 30, às vezes com segundos ou poucos minutos de atraso. No modo de economia de bateria, o celular pode atrasar a entrega.
- **Som:** é o som de notificação do celular. No silencioso ou no "Não perturbe", a notificação aparece sem som.

## Segurança

- A chave privada só existe nos segredos da Cloudflare e no seu gerenciador de senhas.
- O Worker aceita inscrições só de origens permitidas (`ALLOWED_ORIGINS`) e só com endereços dos serviços de notificação conhecidos, em https. Isso impede que ele seja usado para chamar outros sites.
- Para mudar ou cancelar uma inscrição, é preciso o "auth" do próprio aparelho.
- Um programa fora do navegador consegue imitar a origem. No pior caso, ele gasta gravações do KV, mas não envia nada a ninguém que não tenha ativado a notificação.
