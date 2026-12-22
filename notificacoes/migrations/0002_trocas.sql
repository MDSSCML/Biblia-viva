-- Troca de aparelho da Bíblia Viva (mesmo banco D1 "biblia-viva-grupos").
-- Criar as tabelas na Cloudflare (uma vez, depois do deploy do Worker novo):
--   npx wrangler d1 migrations apply biblia-viva-grupos --remote
--
-- Como funciona: o aparelho antigo embaralha os dados com uma chave tirada do código de 8 letras
-- (o código NUNCA chega ao servidor) e manda só o resultado embaralhado. O aparelho novo, com o
-- mesmo código, busca e desembaralha. O servidor não consegue ler nada.
-- Tudo aqui é temporário: os dados saem assim que o aparelho novo busca, e o registro inteiro sai
-- quando o código vence (15 minutos). Veja notificacoes/src/transfer.mjs.

-- Uma troca em andamento (um código).
CREATE TABLE trocas (
  id TEXT PRIMARY KEY,            -- 64 caracteres tirados do código (o código em si não vem)
  dono TEXT NOT NULL,             -- hash SHA-256 do token do aparelho que gerou (para trocar ou cancelar)
  partes INTEGER NOT NULL,        -- em quantos pedaços os dados embaralhados foram guardados
  tamanho INTEGER NOT NULL,       -- tamanho total (caracteres)
  criado INTEGER NOT NULL,        -- quando foi criada (milissegundos)
  expira INTEGER NOT NULL,        -- quando o código vence (milissegundos)
  recebido INTEGER                -- quando o aparelho novo buscou (os dados já foram apagados)
);
CREATE INDEX trocas_dono ON trocas (dono);
CREATE INDEX trocas_expira ON trocas (expira);

-- Os dados embaralhados, em pedaços de até 90 mil caracteres (cada comando SQL do D1 tem limite).
CREATE TABLE trocas_partes (
  troca TEXT NOT NULL,            -- id da troca
  ordem INTEGER NOT NULL,         -- 0, 1, 2...
  dados TEXT NOT NULL,
  PRIMARY KEY (troca, ordem)
);

-- Freio contra quem tenta adivinhar códigos ou gerar códigos sem parar: contagem por endereço de
-- internet (só o hash dele), numa janela de 15 minutos. Sai na limpeza assim que a janela fecha.
CREATE TABLE trocas_limites (
  ip TEXT PRIMARY KEY,            -- hash SHA-256 do endereço de internet
  erros INTEGER NOT NULL DEFAULT 0,     -- códigos errados na janela
  criacoes INTEGER NOT NULL DEFAULT 0,  -- códigos gerados na janela
  fim INTEGER NOT NULL            -- quando a janela fecha (milissegundos)
);
CREATE INDEX trocas_limites_fim ON trocas_limites (fim);
