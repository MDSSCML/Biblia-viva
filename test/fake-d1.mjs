// Banco D1 falso para os testes: o MESMO SQL da migração (notificacoes/migrations/) rodando no SQLite
// que vem com o Node (node:sqlite). Assim os testes conferem as consultas de verdade, não um imitador.
// Interface igual à do D1 que o Worker usa: prepare().bind().first()/all()/run() e batch().
import { readFileSync, readdirSync } from 'node:fs';

// No Node 22, node:sqlite ainda avisa "experimental". Só esse aviso some; os outros continuam aparecendo.
const previousListeners = process.listeners('warning');
process.removeAllListeners('warning');
process.on('warning', (warning) => {
  if (warning?.name === 'ExperimentalWarning' && /SQLite/i.test(String(warning.message))) return;
  for (const listener of previousListeners) listener(warning);
});
const { DatabaseSync } = await import('node:sqlite');

/** Pasta das migrações aplicadas na Cloudflare. */
const MIGRATIONS = new URL('../notificacoes/migrations/', import.meta.url);

/** SQL das tabelas dos grupos (a mesma migração aplicada na Cloudflare). */
export const GROUPS_SCHEMA = readFileSync(new URL('0001_grupos.sql', MIGRATIONS), 'utf8');

/**
 * Junta as migrações de uma pasta, na ordem do nome (como o wrangler aplica).
 * @param {URL} folder Pasta.
 * @returns {string} SQL.
 */
function readMigrations(folder) {
  return readdirSync(folder)
    .filter((name) => name.endsWith('.sql'))
    .sort()
    .map((name) => readFileSync(new URL(name, folder), 'utf8'))
    .join('\n');
}

/** Todas as migrações do banco dos grupos: grupos e troca de aparelho. */
export const ALL_MIGRATIONS = readMigrations(MIGRATIONS);

/** Migrações do banco separado da cópia na nuvem (notificacoes/migrations-copias/, banco COPIAS). */
export const COPY_MIGRATIONS = readMigrations(new URL('../notificacoes/migrations-copias/', import.meta.url));

/**
 * Valor aceito pelo SQLite (o D1 também guarda true/false como 1/0).
 * @param {unknown} value Valor.
 * @returns {unknown} Valor para o banco.
 */
function toSql(value) {
  if (value === undefined) return null;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return value;
}

/**
 * Cria um D1 falso em memória.
 * @param {{schema?: string, fail?: (sql: string) => Error|null, sizeAfter?: () => number}} [options]
 *   schema: SQL inicial; fail: erro forçado; sizeAfter: tamanho do banco informado em meta.size_after
 *   (sem ele, o tamanho real do SQLite em memória).
 * @returns {{prepare: Function, batch: Function, stats: {calls: number, statements: number}, sqlite: object}} Banco.
 */
export function createFakeD1({ schema = ALL_MIGRATIONS, fail = null, sizeAfter = null } = {}) {
  const sqlite = new DatabaseSync(':memory:');
  if (schema) sqlite.exec(schema);
  // calls = pedidos ao banco (cada um conta como 1 subrequest no Worker); statements = comandos SQL.
  const stats = { calls: 0, statements: 0 };
  // Como o D1: meta.size_after = tamanho do banco depois do comando (bytes).
  const size = () => (sizeAfter ? sizeAfter() : Number(sqlite.prepare('PRAGMA page_count').get().page_count)
    * Number(sqlite.prepare('PRAGMA page_size').get().page_size));

  class Statement {
    constructor(sql, params = []) {
      this.sql = sql;
      this.params = params;
    }

    bind(...params) {
      return new Statement(this.sql, params.map(toSql));
    }

    /** Executa e devolve no formato do D1 ({results, success, meta}). */
    execute() {
      stats.statements += 1;
      const forced = fail?.(this.sql);
      if (forced) throw forced;
      const statement = sqlite.prepare(this.sql);
      if (/^\s*(SELECT|WITH)\b/i.test(this.sql)) {
        // Linhas do node:sqlite vêm sem protótipo: vira objeto comum, como no D1.
        return { results: statement.all(...this.params).map((row) => ({ ...row })), success: true, meta: { changes: 0, size_after: size() } };
      }
      const info = statement.run(...this.params);
      return {
        results: [],
        success: true,
        meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid), size_after: size() },
      };
    }

    async first(column) {
      stats.calls += 1;
      const row = this.execute().results[0] ?? null;
      return row && column ? row[column] : row;
    }

    async all() {
      stats.calls += 1;
      return this.execute();
    }

    async run() {
      stats.calls += 1;
      return this.execute();
    }
  }

  return {
    stats,
    sqlite,
    prepare: (sql) => new Statement(sql),
    // batch: todos os comandos numa transação só (como no D1): se um falha, nenhum vale.
    async batch(statements) {
      stats.calls += 1;
      sqlite.exec('BEGIN');
      try {
        const results = statements.map((statement) => statement.execute());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
