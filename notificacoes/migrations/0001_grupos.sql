-- Grupos de leitura da Bíblia Viva (banco D1 "biblia-viva-grupos").
-- Criar as tabelas na Cloudflare (uma vez):
--   npx wrangler d1 migrations apply biblia-viva-grupos --remote
-- O que fica guardado: nome do grupo, plano, apelidos, quem leu cada dia e os "Amém".
-- Nada de nome completo, e-mail, telefone, IP ou anotações.

-- Um grupo lê um plano junto, a partir de uma data, no fuso de quem criou.
CREATE TABLE grupos (
  id TEXT PRIMARY KEY,            -- 16 caracteres aleatórios
  codigo TEXT NOT NULL UNIQUE,    -- código do convite (8 letras, ?grupo=...)
  nome TEXT NOT NULL,
  plano TEXT NOT NULL,            -- id do plano em data/planos.json
  titulo TEXT NOT NULL,           -- título do plano (para o convite e a notificação)
  dias INTEGER NOT NULL,          -- quantos dias o plano tem
  inicio TEXT NOT NULL,           -- dia 1 do grupo (AAAA-MM-DD)
  fuso TEXT NOT NULL,             -- fuso horário do grupo (America/Sao_Paulo)
  rodada INTEGER NOT NULL DEFAULT 1, -- sobe quando o grupo começa outro plano
  dono TEXT NOT NULL,             -- membro que criou (ou herdou) o grupo
  aberto INTEGER NOT NULL DEFAULT 1, -- 1 = aceita gente nova pelo convite
  criado TEXT NOT NULL,
  ativo TEXT NOT NULL             -- último dia com movimento (limpeza depois de 90 dias parado)
);
CREATE INDEX grupos_ativo ON grupos (ativo);

-- Quem está no grupo. A chave fica só como hash (SHA-256): o servidor nunca guarda a chave em si.
CREATE TABLE membros (
  id TEXT PRIMARY KEY,
  grupo TEXT NOT NULL,
  apelido TEXT NOT NULL,
  apelido_busca TEXT NOT NULL,    -- apelido em minúsculas (dois membros não repetem)
  chave TEXT NOT NULL,            -- hash da chave secreta do membro
  entrou TEXT NOT NULL,
  ultimo_dia INTEGER NOT NULL DEFAULT 0 -- último dia do plano que o membro leu (nesta rodada)
);
CREATE INDEX membros_grupo ON membros (grupo, entrou);
CREATE UNIQUE INDEX membros_apelido ON membros (grupo, apelido_busca);

-- Cada dia do plano lido por um membro (um registro por dia; ler de novo não repete).
CREATE TABLE leituras (
  grupo TEXT NOT NULL,
  rodada INTEGER NOT NULL,
  membro TEXT NOT NULL,
  dia INTEGER NOT NULL,           -- dia do plano (1, 2, 3...)
  em TEXT NOT NULL,               -- quando (ISO, UTC)
  data TEXT NOT NULL,             -- em que data do grupo (fuso do grupo)
  PRIMARY KEY (grupo, rodada, membro, dia)
);
CREATE INDEX leituras_data ON leituras (grupo, data);
CREATE INDEX leituras_dia ON leituras (grupo, rodada, dia);

-- "Amém" de um membro para a leitura de outro, num dia.
CREATE TABLE amens (
  grupo TEXT NOT NULL,
  data TEXT NOT NULL,             -- data do grupo
  de TEXT NOT NULL,
  para TEXT NOT NULL,
  em TEXT NOT NULL,
  PRIMARY KEY (grupo, data, de, para)
);
CREATE INDEX amens_data ON amens (data);
