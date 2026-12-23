-- Cópia na nuvem da Bíblia Viva ("Proteger meus dados"), num banco D1 SEPARADO: "biblia-viva-copias".
-- Banco separado para as cópias nunca ocuparem o espaço dos grupos (cada banco do plano gratuito
-- vai até 500 MB) e para dar para apagar ou mudar um sem mexer no outro.
-- Criar as tabelas na Cloudflare (uma vez, depois de criar o banco; veja notificacoes/README.md):
--   npx wrangler d1 migrations apply biblia-viva-copias --remote
--
-- Como funciona: o app tranca os dados (AES-GCM) com uma chave que sai da chave de acesso do celular
-- ou do código de recuperação e manda só o resultado trancado. O servidor não consegue ler nada.
-- Uma linha por pessoa, sempre gravada por cima da anterior (não junta versões antigas).
-- Cópia que fica 2 anos sem uso (sem abrir o app) sai na faxina semanal. Veja notificacoes/src/backups.mjs.
--
-- Gasto do plano gratuito pensado assim:
-- - copias.id é a chave principal: ler ou gravar uma cópia lê 1 linha;
-- - gravar por cima (UPDATE sem mudar o id) escreve 1 linha; só criar escreve 2 (a linha e a chave);
-- - "visto" NÃO tem índice: cada gravação escreveria 1 linha a mais. A faxina semanal varre a tabela,
--   e leituras são 50 vezes mais baratas que gravações no plano gratuito (5 milhões x 100 mil por dia);
-- - as colunas pequenas vêm antes de "dados" (a maior): a varredura lê só o começo de cada linha.

-- Uma cópia (uma pessoa).
CREATE TABLE copias (
  id TEXT PRIMARY KEY,            -- hash SHA-256 do endereço que o app tira da chave (o endereço em si não fica)
  versao INTEGER NOT NULL,        -- sobe 1 a cada gravação (o app usa para saber se outro aparelho mudou)
  partes INTEGER NOT NULL,        -- em quantos pedaços o envelope foi guardado (quase sempre 1)
  tamanho INTEGER NOT NULL,       -- tamanho do envelope (caracteres)
  atualizado INTEGER NOT NULL,    -- última gravação (milissegundos)
  visto INTEGER NOT NULL,         -- último uso: gravação ou "ainda estou aqui" (milissegundos; no máximo 1 vez por mês)
  escrita TEXT NOT NULL,          -- marca sorteada da última gravação (amarra os pedaços à gravação certa)
  dados TEXT NOT NULL             -- o primeiro pedaço do envelope trancado (até 90 mil caracteres)
);

-- Os outros pedaços de uma cópia grande (cada comando SQL do D1 vai até 100 KB). Quase ninguém usa.
CREATE TABLE copias_partes (
  copia TEXT NOT NULL,            -- id da cópia
  ordem INTEGER NOT NULL,         -- 1, 2, 3... (o pedaço 0 fica na própria cópia)
  dados TEXT NOT NULL,
  PRIMARY KEY (copia, ordem)
);

-- Freio contra quem cria cópias sem parar para encher o banco: contagem por endereço de internet
-- (só o hash dele), numa janela de 1 hora. Sai na faxina semanal (a janela vencida é reaproveitada).
CREATE TABLE copias_limites (
  ip TEXT PRIMARY KEY,            -- hash SHA-256 do endereço de internet
  criacoes INTEGER NOT NULL,      -- cópias criadas na janela
  fim INTEGER NOT NULL            -- quando a janela fecha (milissegundos)
);
