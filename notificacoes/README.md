# Servidor de notificações da Bíblia Viva

Este servidor é um Cloudflare Worker gratuito. Ele envia a notificação diária "Hora da Palavra" no horário que cada pessoa escolheu no app guarda os **grupos de leitura** (veja [Grupos de leitura](#grupos-de-leitura-banco-d1)) e faz a ponte da **troca de aparelho** (veja [Trocar de aparelho](#trocar-de-aparelho-mesmo-banco-d1)).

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
- `src/groups.mjs`: as rotas dos grupos de leitura (`/grupos/...`) e a limpeza diária dos grupos parados.
- `migrations/0001_grupos.sql`: as tabelas dos grupos no banco D1.
- `src/transfer.mjs`: as rotas da troca de aparelho (`/troca/...`) e a limpeza dos códigos vencidos.
- `migrations/0002_trocas.sql`: as tabelas da troca de aparelho no mesmo banco.
- `../src/transfer-rules.mjs`: regras da troca usadas pelo app e pelo Worker.
- `../src/group-rules.mjs`: regras dos grupos usadas pelo app e pelo Worker (por isso o `deploy` roda de dentro do repositório inteiro).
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

## Grupos de leitura (banco D1)

Os grupos de leitura usam o mesmo Worker, com um banco **D1** (SQLite da Cloudflare, também gratuito). As inscrições das notificações continuam no KV.

**O que fica guardado:** o nome do grupo, o plano e a data de começo; de cada pessoa, só o apelido, o dia em que entrou e a "chave" de acesso **embaralhada** (o banco guarda só o hash SHA-256; a chave de verdade fica no aparelho); quais dias do plano cada um leu e a hora; e os "Amém" do dia. Não há nome completo, e-mail, telefone nem IP.

**Limpeza automática:** todo dia, na rodada das 06:00 UTC (03:00 em Brasília), o Worker apaga os grupos sem nenhum uso há 90 dias e os "Amém" com mais de 30 dias. Quando a última pessoa sai, o grupo some na hora.

### Ligar os grupos (uma vez só)

Rode no PowerShell, dentro da pasta `notificacoes`.

**1. Criar o banco:**

```powershell
npx wrangler d1 create biblia-viva-grupos
```

O comando mostra um bloco com `database_id`. Se o wrangler perguntar se quer adicionar ao arquivo de configuração, responda **n**.

**2. Colar no `wrangler.toml`**, logo depois do bloco `[[kv_namespaces]]`, trocando `COLE_AQUI_O_ID_DO_D1` pelo `database_id` do passo 1 (esse id não é segredo):

```toml
# Grupos de leitura. O id sai de: npx wrangler d1 create biblia-viva-grupos
[[d1_databases]]
binding = "GRUPOS"
database_name = "biblia-viva-grupos"
database_id = "COLE_AQUI_O_ID_DO_D1"
migrations_dir = "migrations"
```

**3. Criar as tabelas no banco da Cloudflare:**

```powershell
npx wrangler d1 migrations apply biblia-viva-grupos --remote
```

Responda **y** quando ele perguntar. Devem aparecer as linhas com `0001_grupos.sql` e ✅.

**4. Publicar o Worker de novo:**

```powershell
npx wrangler deploy
```

**5. Conferir:** abra o endereço do Worker. Deve aparecer `"grupos":"ok"`.
- **`ausente`:** o bloco `[[d1_databases]]` não está no `wrangler.toml` (ou o `binding` não é `GRUPOS`). Confira e rode o `deploy` de novo.
- **`sem-tabelas`:** faltou o passo 3.

No app não há nada para configurar: os grupos usam o mesmo `workerUrl` de `src/notify-config.mjs`. Enquanto ele estiver vazio, o botão "Ler com amigos" não aparece.

### Rotas dos grupos

Todas são `POST` com JSON, só das origens de `ALLOWED_ORIGINS`, com no máximo 4 KB. Quem pede acesso manda `grupo`, `membro` e `chave`.

| Rota | O que faz |
|---|---|
| `/grupos/criar` | cria o grupo (nome, plano, começo de hoje até 30 dias, fuso, apelido) e devolve a chave de quem criou |
| `/grupos/convite` | mostra o convite pelo código (nome, plano, dia, quem já está) |
| `/grupos/entrar` | entra pelo código, com um apelido que ninguém do grupo usa; no máximo 30 pessoas |
| `/grupos/ver` | a tela do grupo: quem leu hoje, "Amém" e os últimos 7 dias |
| `/grupos/ler` | marca um dia do plano como lido |
| `/grupos/amem` | diz ou desfaz "Amém" para quem já leu hoje |
| `/grupos/apelido` | troca o próprio apelido |
| `/grupos/convites` | abre ou fecha o convite (só quem criou) |
| `/grupos/remover` | tira alguém do grupo (só quem criou) |
| `/grupos/sair` | sai do grupo; se quem criou sai, o grupo passa para quem entrou primeiro depois; a última pessoa apaga o grupo |
| `/grupos/plano` | troca o plano do grupo quando o anterior terminou (só quem criou) |
| `/grupos/resumo` | resumo curto para a notificação do dia ("Bia e Ana já leram hoje.") |

## Trocar de aparelho (mesmo banco D1)

O botão **Trocar de aparelho** (no rodapé do app) leva tudo de um aparelho para outro com um código de 8 letras e números, válido por 15 minutos. Usa o mesmo banco D1 dos grupos (`biblia-viva-grupos`), em três tabelas novas.

**O servidor não consegue ler nada.** O aparelho antigo embaralha os dados (AES-GCM, com uma chave tirada do código por PBKDF2) e manda só o resultado. O código em si **nunca** sai do aparelho: o servidor recebe um identificador de 64 caracteres que também sai do código, mas que não deixa voltar a ele. O aparelho novo, com o mesmo código, busca e desembaralha.

**O que fica guardado, e por quanto tempo:**
- `trocas`: o identificador, o hash do "token" do aparelho que gerou (para ele trocar ou cancelar o código), tamanho, quando foi criada e quando vence.
- `trocas_partes`: os dados embaralhados, em pedaços de até 90 mil caracteres (cada comando SQL do D1 aceita até 100 KB).
- `trocas_limites`: o hash SHA-256 do endereço de internet de quem pede, com quantos códigos errados e quantos códigos novos ele fez nos últimos 15 minutos. Serve de freio contra quem tenta adivinhar códigos.

**Quando é apagado:**
- Os dados saem **na hora** em que o aparelho novo busca (o código só serve uma vez). Gerar outro código ou tocar em **Cancelar este código** também apaga o anterior na hora.
- Se ninguém buscar, o código vence em 15 minutos e o registro inteiro sai na limpeza seguinte: ela roda sempre que alguém gera um código e em toda rodada das notificações (de 30 em 30 minutos). Ou seja, no pior caso, uns 30 minutos depois de vencer.
- Os freios por endereço saem assim que a janela de 15 minutos fecha (na mesma limpeza).
- O D1 tem a "Viagem no tempo" (Time Travel): por 7 dias, a Cloudflare guarda o histórico de mudanças do banco para você poder voltar atrás. Esse histórico não conta no espaço do plano, e o que ele guarda continua embaralhado.

### Ligar a troca (uma vez só)

Precisa dos grupos já ligados (o bloco `[[d1_databases]]` no `wrangler.toml`). Rode no PowerShell, dentro da pasta `notificacoes`:

```powershell
npx wrangler d1 migrations apply biblia-viva-grupos --remote
```

Responda **y**. Deve aparecer a linha com `0002_trocas.sql` e ✅ (a `0001` já foi aplicada antes e não roda de novo). Depois:

```powershell
npx wrangler deploy
```

**Conferir:** abra o endereço do Worker. Deve aparecer `"troca":"ok"`.
- **`ausente`:** não há banco D1 ligado (veja "Ligar os grupos").
- **`sem-tabelas`:** faltou o `migrations apply` acima.

No app não há nada para configurar: o botão aparece sozinho quando o `workerUrl` de `src/notify-config.mjs` está preenchido.

**Limpeza mais rápida (opcional):** para o código vencido sair em até 5 minutos (em vez de até 30), acrescente `"*/5 * * * *"` na linha `crons` do `wrangler.toml` e rode `npx wrangler deploy`:

```toml
crons = ["*/30 * * * *", "*/5 * * * *"]
```

Essa rodada de 5 minutos só faz a limpeza da troca (não manda notificação). São 288 execuções por dia, bem dentro do gratuito.

### Rotas da troca

Todas são `POST` com JSON, só das origens de `ALLOWED_ORIGINS`. Só `/troca/criar` aceita corpo grande (até uns 1,8 milhão de caracteres embaralhados); as outras, poucos bytes.

| Rota | Manda | O que faz |
|---|---|---|
| `/troca/criar` | `id`, `dono`, `dados` | guarda os dados embaralhados por 15 minutos; apaga o código anterior do mesmo aparelho; no máximo 10 códigos novos por endereço a cada 15 minutos |
| `/troca/buscar` | `id` | devolve os dados embaralhados e apaga na hora; no máximo 10 códigos errados por endereço a cada 15 minutos |
| `/troca/situacao` | `id`, `dono` | `aguardando` (com `expira`), `recebido`, `vencido` ou `encerrado`; o aparelho antigo pergunta a cada 4 segundos enquanto a janela está aberta |
| `/troca/cancelar` | `dono` | apaga o código do aparelho |

Respostas de erro trazem `motivo`: `nao-encontrado` (404), `usado`, `vencido` ou `incompleto` (410), `repetido` (409), `grande-demais` (413), `muitos-codigos` ou `muitas-tentativas` (429, com `esperar` em segundos e o cabeçalho `Retry-After`), `indisponivel` ou `limite` (503).

## Proteger meus dados (banco D1 separado)

O botão **Proteger meus dados** (no rodapé do app) guarda uma cópia trancada dos dados de cada pessoa, atualizada sozinha, para ela recuperar depois de limpar o navegador ou trocar de celular. Protege com a chave de acesso do celular (digital, rosto ou PIN) ou com um código de recuperação de 16 letras e números.

**O servidor não consegue ler nada.** O app tranca os dados (AES-GCM) com uma chave que sai da chave de acesso (extensão PRF) ou do código, e manda só o resultado e um "endereço" de 64 caracteres tirado da mesma chave. O servidor guarda só o **hash** do endereço: nem quem lê o banco consegue apagar ou trocar a cópia de alguém.

**Por que um banco separado:** as cópias ficam num banco D1 próprio, `biblia-viva-copias`, com binding `COPIAS`. Assim elas nunca ocupam o espaço dos grupos (cada banco do plano gratuito vai até 500 MB), e dá para apagar ou mudar um sem mexer no outro. As tabelas ficam em `notificacoes/migrations-copias/` (pasta própria, para o `migrations apply` de um banco não tentar criar as tabelas do outro).

**O que fica guardado:**
- `copias`: **uma linha por pessoa**, sempre gravada por cima (sem versões antigas): o hash do endereço, a versão (sobe 1 a cada gravação), em quantos pedaços, o tamanho, a hora da última gravação, a hora do último uso, uma marca sorteada da gravação e o primeiro pedaço dos dados trancados.
- `copias_partes`: os outros pedaços de uma cópia grande (cada comando do D1 vai até 100 KB). Quase ninguém usa: uma cópia comum tem de 3 KB a 60 KB.
- `copias_limites`: o hash SHA-256 do endereço de internet com quantas cópias ele criou na última hora (no máximo 30; folgado porque no celular muita gente divide o mesmo endereço).

**Quando é apagado:**
- Na hora, quando a pessoa toca em **Parar de proteger**.
- Sozinho, quando a cópia fica **2 anos sem uso** (nenhum aparelho abriu o app). Abrir o app conta como uso: ele avisa o servidor no máximo uma vez por mês. A faxina roda **aos domingos**, na rodada das 06:00 UTC (3:00 em Brasília), num pedido só ao banco. O prazo fica em `COPY_RETENTION_DAYS`, em `src/cloud-rules.mjs`.
- Os freios por endereço de internet saem na mesma faxina.
- O D1 guarda 7 dias de "Viagem no tempo" (Time Travel); o que ele guarda continua trancado.

### Ligar a cópia na nuvem (uma vez só)

Rode no PowerShell, dentro da pasta `notificacoes`:

**1. Criar o banco:**

```powershell
npx wrangler d1 create biblia-viva-copias
```

Ele mostra um bloco com `database_id`. **Não** apague o bloco dos grupos: o `wrangler.toml` passa a ter **dois** `[[d1_databases]]`.

**2. Acrescentar no fim do `wrangler.toml`** (troque o `database_id` pelo que apareceu; ele não é segredo):

```toml
[[d1_databases]]
binding = "COPIAS"
database_name = "biblia-viva-copias"
database_id = "COLE_AQUI_O_ID_QUE_APARECEU"
migrations_dir = "migrations-copias"
```

O `migrations_dir` é obrigatório: sem ele, o wrangler procuraria as tabelas das cópias na pasta dos grupos.

**3. Criar as tabelas e publicar:**

```powershell
npx wrangler d1 migrations apply biblia-viva-copias --remote
npx wrangler deploy
```

Responda **y**. Deve aparecer `0001_copias.sql` com ✅.

**Conferir:** abra o endereço do Worker. Deve aparecer `"copias":"ok"`.
- **`ausente`:** faltou o bloco `COPIAS` no `wrangler.toml` (ou o `deploy` depois dele). O botão do app aparece, mas proteger mostra "A cópia na nuvem ainda não foi ligada neste servidor".
- **`sem-tabelas`:** faltou o `migrations apply` acima.

No app não há nada para configurar: o botão aparece sozinho quando o `workerUrl` de `src/notify-config.mjs` está preenchido. A chave de acesso funciona no endereço publicado (`https://mdsscml.github.io/...`) e em `http://localhost`; não funciona em `http://127.0.0.1` (o navegador não aceita número de IP).

**Opcional:** `COPIAS_LIMITE_MB` (em `[vars]`) muda o tamanho do banco a partir do qual cópias **novas** são recusadas (padrão 450 MB, abaixo dos 500 MB do gratuito). Quem já tem cópia continua gravando. No plano pago, o banco vai até 10 GB.

### Rotas da cópia

Todas são `POST` com JSON, só das origens de `ALLOWED_ORIGINS`. Só `/copia/guardar` aceita corpo grande (até uns 900 mil caracteres trancados); as outras, poucos bytes.

| Rota | Manda | O que faz |
|---|---|---|
| `/copia/estado` | `endereco` | devolve `versao` e `atualizado`; marca o uso se o último passou de 1 mês |
| `/copia/buscar` | `endereco` | devolve a cópia trancada (`dados`), com `versao` e `atualizado` |
| `/copia/guardar` | `endereco`, `base`, `dados` | `base` 0 cria; `base` igual à versão atual grava por cima e devolve a versão nova; no máximo 1 gravação por minuto por cópia |
| `/copia/apagar` | `endereco` | apaga a cópia e os pedaços |

Respostas de erro trazem `motivo`: `invalido` (400), `sem-copia` (404), `conflito` (409, com a `versao` atual: outro aparelho gravou antes; o app junta e grava de novo), `incompleto` (410), `grande-demais` (413), `cedo-demais` ou `muitas-copias` (429, com `esperar` em segundos e `Retry-After`), `indisponivel` ou `limite` (503) e `cheio` (507).

## Mudanças depois

- **Novo site ou outro endereço:** inclua a origem em `ALLOWED_ORIGINS` no `wrangler.toml` e rode `npx wrangler deploy`.
- **Mudar o código do Worker:** `npx wrangler deploy`.
- **Desligar tudo:** `npx wrangler delete`. Esvazie também o `src/notify-config.mjs` do app.

## Testar no computador (opcional)

Crie o arquivo `notificacoes/.dev.vars` com a chave privada entre aspas simples. Esse arquivo fica fora do Git, pelo `.gitignore`.

```text
VAPID_PRIVATE_JWK=A_CHAVE_PRIVADA_DE_43_CARACTERES
```

Para os grupos de leitura e a troca de aparelho, crie as tabelas no banco local (uma vez só; fica em `notificacoes/.wrangler`, fora do Git):

```powershell
npx wrangler d1 migrations apply biblia-viva-grupos --local
npx wrangler d1 migrations apply biblia-viva-copias --local
```

Depois rode:

```powershell
npm run dev
```

Para disparar uma rodada na hora, abra `http://localhost:8787/__scheduled?cron=*/30+*+*+*+*`. No app local (`node server.mjs`), use `workerUrl: 'http://localhost:8787'`.

Os testes automáticos do Worker ficam na raiz do app: `node --test test\notificacoes.test.mjs test\grupos-servidor.test.mjs test\troca-servidor.test.mjs test\copia-servidor.test.mjs`.

## Limites do plano gratuito

- **Avisos por horário:** cada rodada pode fazer cerca de 45 pedidos (o limite gratuito é 50 por execução). Isso dá para umas **40 pessoas no mesmo horário**; pessoas em horários diferentes não se somam. Se passar disso, quem sobra fica sem o aviso naquele dia, e a ordem gira a cada dia para não ser sempre a mesma pessoa. Com o plano pago da Cloudflare, aumente com a variável `MAX_SUBREQUESTS`.
- **Gravações no KV:** são até 1.000 por dia. Ativar ou mudar o horário gasta 1. A confirmação semanal do app só grava quando algo mudou.
- **Pontualidade:** o aviso sai nos minutos 00 e 30, às vezes com segundos ou poucos minutos de atraso. No modo de economia de bateria, o celular pode atrasar a entrega.
- **Som:** é o som de notificação do celular. No silencioso ou no "Não perturbe", a notificação aparece sem som.
- **Grupos de leitura (D1):** o gratuito dá 5 milhões de linhas lidas e 100 mil linhas gravadas por dia, e 500 MB por banco. Num grupo cheio (30 pessoas), abrir a tela do grupo lê algumas centenas de linhas e marcar uma leitura grava menos de 10 (os índices contam). Dá para milhares de pessoas lendo todo dia. Se um dia o limite for atingido, os grupos param até a meia-noite UTC (21:00 em Brasília) e o app mostra "O servidor dos grupos chegou ao limite de uso de hoje"; a leitura feita nesse meio-tempo fica guardada no aparelho e vai depois.
- **Troca de aparelho (D1):** gerar um código grava poucas linhas (os dados de um aparelho comum cabem em 1 a 3 pedaços) e buscar apaga tudo. O espaço usado volta a zero depois de cada troca; mesmo com muita gente trocando ao mesmo tempo, fica longe dos 500 MB do banco.
- **Cópia na nuvem (D1 `biblia-viva-copias`):** feita para gastar pouco. Gravar por cima grava **1 linha** (o banco não tem índice na hora de uso, que custaria mais uma gravação; a faxina semanal varre a tabela, e leituras são 50 vezes mais baratas que gravações no gratuito). Perguntar a versão lê 1 linha e não grava (o "ainda estou aqui" grava 1 linha por mês). O app só grava quando algo mudou, no máximo 1 vez por minuto, e confere a nuvem no máximo a cada 6 horas ao abrir. Uma pessoa que lê todo dia gasta umas 2 a 4 gravações por dia: as 100 mil gravações diárias dão para dezenas de milhares de pessoas. Espaço: uma cópia comum tem de 3 KB a 60 KB (compactada); 450 MB dão para mais de 10 mil pessoas muito ativas e dezenas de milhares de comuns. Se o limite do dia for atingido, a cópia para até a meia-noite UTC e o app tenta de novo depois (os dados continuam no aparelho).
- **Pedidos ao Worker:** 100 mil por dia no gratuito, somando notificações, grupos, troca e cópia na nuvem (cada pessoa protegida faz uns 3 a 6 por dia). Abrir a tela do grupo faz 1 pedido; o app espera 20 segundos entre uma atualização automática e outra.

## Segurança

- A chave privada só existe nos segredos da Cloudflare e no seu gerenciador de senhas.
- O Worker aceita inscrições só de origens permitidas (`ALLOWED_ORIGINS`) e só com endereços dos serviços de notificação conhecidos, em https. Isso impede que ele seja usado para chamar outros sites.
- Para mudar ou cancelar uma inscrição, é preciso o "auth" do próprio aparelho.
- Um programa fora do navegador consegue imitar a origem. No pior caso, ele gasta gravações do KV, mas não envia nada a ninguém que não tenha ativado a notificação.
- **Troca de aparelho:** os dados vão embaralhados com uma chave que só os dois aparelhos conhecem (o código). Um código tem 31⁸ ≈ 850 bilhões de combinações, vale 15 minutos e uma vez só, e cada endereço tem no máximo 10 erros a cada 15 minutos: adivinhar é inviável. Quem lê o banco vê só dados embaralhados.
- **Cópia na nuvem:** os dados vão trancados (AES-GCM) com uma chave que só o aparelho tem, tirada da chave de acesso (PRF) ou do código de recuperação (16 símbolos, cerca de 74 bits sorteados). O servidor guarda só o hash do endereço da cópia, então nem quem lê o banco consegue gravar por cima ou apagar a cópia de alguém. Gravar por cima exige conhecer a versão atual (dois aparelhos não se apagam um ao outro), e criar cópias é limitado por endereço de internet e pelo tamanho do banco.
- **Grupos:** o código do convite (8 letras e números, sem os que se confundem) só deixa ver o nome do grupo e os apelidos, e entrar. Todo o resto pede a chave do membro (32 bytes aleatórios); o banco guarda só o hash dela. Apelidos e nomes de grupo não aceitam links, e-mails nem números de telefone. Cada rota aceita só os campos esperados.
