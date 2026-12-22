// Testes da troca de aparelho do lado do app: código, embaralhamento, cliente do servidor,
// resumo, preferências e o backup completo, e a viagem inteira passando pelo Worker de verdade.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { createBackup, validateBackup } from '../src/bible-core.mjs';
import {
  MAX_OPENED_BYTES,
  TRANSFER_PBKDF2_ITERATIONS,
  TransferError,
  codeFormatMessage,
  createTransferApi,
  deriveTransferKeys,
  describeTransfer,
  describeWait,
  formatCountdown,
  formatTransferCode,
  generateOwnerToken,
  generateTransferCode,
  normalizeTransferCode,
  openTransfer,
  sealTransfer,
} from '../src/device-transfer.mjs';
import { applyPreferences, collectPreferences, normalizePreferences } from '../src/preferences.mjs';
import {
  MAX_TRANSFER_CHARS,
  TRANSFER_ALPHABET,
  TRANSFER_CODE_LENGTH,
  isEnvelope,
  isTransferCode,
} from '../src/transfer-rules.mjs';
import { handleRequest } from '../notificacoes/src/index.mjs';
import { createFakeD1 } from './fake-d1.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

// Menos rodadas nos testes (o padrão é conferido num teste próprio).
const FAST = { iterations: 1000 };

/** Armazenamento falso (como o localStorage). */
function fakeStorage(values = {}) {
  const map = new Map(Object.entries(values));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    map,
  };
}

/** Backup de exemplo com tudo. */
function sampleBackup() {
  return createBackup({
    favorites: [{ key: 'JHN.3.16', bookId: 'JHN', bookName: 'João', chapter: 3, number: 16, text: 'Porque Deus amou o mundo.' }],
    notes: { 'PSA.23.1': 'Meu salmo.' },
    completedDays: [],
    position: { bookId: 'PSA', chapter: 23 },
    plans: { version: 1, activeId: 'marcos-16', progress: { 'marcos-16': { done: 3 } }, finished: [], notifyMode: 'plan', updatedAt: null },
    group: null,
    highlights: {
      'PSA.23.1': { color: 'verde', bookId: 'PSA', bookName: 'Salmos', chapter: 23, number: 1, text: 'O SENHOR é o meu pastor.', at: '2026-12-20T10:00:00.000Z' },
    },
    streak: { version: 1, current: 4, best: 9, lastActive: '2026-12-21', freezes: 1, history: { '2026-12-21': 'read' } },
    readingLog: { version: 1, chapters: { 'PSA.23': { first: '2026-12-20', last: '2026-12-21', days: 2 } } },
    preferences: { theme: 'dark', textSize: 130, simpleMode: true, readingMode: 'conversa', notifyTime: '07:00' },
  }, '2026-12-21T12:00:00.000Z');
}

test('código: 8 símbolos sem letras que confundem, sorteio sem viés', () => {
  assert.equal(TRANSFER_ALPHABET.length, 31);
  for (const char of '01OIL') assert.equal(TRANSFER_ALPHABET.includes(char), false, char);
  const counts = new Map();
  for (let index = 0; index < 4000; index += 1) {
    const code = generateTransferCode();
    assert.equal(isTransferCode(code), true, code);
    for (const char of code) counts.set(char, (counts.get(char) ?? 0) + 1);
  }
  // 32 mil símbolos: cada um perto de 1/31 (≈ 1032), sem nenhum sumido ou dominante.
  assert.equal(counts.size, 31);
  assert.ok([...counts.values()].every((count) => count > 800 && count < 1300), JSON.stringify([...counts]));
  // Bytes acima do múltiplo de 31 são descartados (sem viés): 248..255 nunca viram símbolo.
  const fixed = generateTransferCode((array) => array.fill(250).fill(0, 8));
  assert.equal(fixed, TRANSFER_ALPHABET[0].repeat(TRANSFER_CODE_LENGTH));
  assert.equal(formatTransferCode('K7MP9QX2'), 'K7MP-9QX2');
  assert.match(generateOwnerToken(), /^[0-9a-f]{64}$/);
});

test('código digitado: aceita minúsculas, espaços e traços; explica o que está errado', () => {
  assert.deepEqual(normalizeTransferCode(' k7mp-9qx2 '), { ok: true, code: 'K7MP9QX2' });
  assert.deepEqual(normalizeTransferCode('K7MP 9QX2'), { ok: true, code: 'K7MP9QX2' });
  assert.deepEqual(normalizeTransferCode('K7MP—9QX2'), { ok: true, code: 'K7MP9QX2' });
  assert.equal(normalizeTransferCode('').motivo, 'vazio');
  assert.equal(normalizeTransferCode('K7MP').motivo, 'curto');
  assert.equal(normalizeTransferCode('K7MP9QX2Z').motivo, 'longo');
  assert.deepEqual(normalizeTransferCode('K0MP9QX2'), { ok: false, motivo: 'letra', letras: ['0'] });
  assert.match(codeFormatMessage(normalizeTransferCode('K0MP9QX2')), /não usa O, 0, I, 1 nem L/);
  assert.match(codeFormatMessage(normalizeTransferCode('K7MP9QX#')), /só letras e números/);
  assert.match(codeFormatMessage(normalizeTransferCode('')), /Digite o código/);
});

test('chave e id: o mesmo código dá o mesmo id; outro código, outro id; padrão de 200 mil rodadas', async () => {
  assert.equal(TRANSFER_PBKDF2_ITERATIONS, 200_000);
  const first = await deriveTransferKeys('K7MP9QX2', FAST);
  const again = await deriveTransferKeys('K7MP9QX2', FAST);
  const other = await deriveTransferKeys('K7MP9QX3', FAST);
  assert.match(first.id, /^[0-9a-f]{64}$/);
  assert.equal(first.id, again.id);
  assert.notEqual(first.id, other.id);
  // O id não revela o código.
  assert.equal(first.id.includes('K7MP'), false);
  const slow = await deriveTransferKeys('K7MP9QX2');
  assert.notEqual(slow.id, first.id, 'rodadas diferentes, id diferente');
  await assert.rejects(deriveTransferKeys('k7mp9qx2', FAST), TransferError);
});

test('embaralhar e abrir: volta igual; código errado ou dado mexido não abre', async () => {
  const data = sampleBackup();
  const { key } = await deriveTransferKeys('K7MP9QX2', FAST);
  const envelope = await sealTransfer(data, key);
  assert.equal(isEnvelope(envelope), true);
  assert.match(envelope, /^1g\./);
  assert.equal(envelope.includes('Porque Deus'), false, 'nada legível no envelope');
  assert.deepEqual(await openTransfer(envelope, key), data);
  // Sem compactação (navegador antigo) também funciona.
  const plain = await sealTransfer(data, key, { compress: false });
  assert.match(plain, /^1n\./);
  assert.deepEqual(await openTransfer(plain, key), data);
  // Cada envelope sai diferente (IV novo), mesmo com os mesmos dados.
  assert.notEqual(await sealTransfer(data, key), envelope);

  const wrong = await deriveTransferKeys('K7MP9QX3', FAST);
  await assert.rejects(openTransfer(envelope, wrong.key), { motivo: 'corrompido' });
  const [format, iv, sealed] = envelope.split('.');
  const flipped = sealed.slice(0, 40) + (sealed[40] === 'A' ? 'B' : 'A') + sealed.slice(41);
  await assert.rejects(openTransfer(`${format}.${iv}.${flipped}`, key), { motivo: 'corrompido' });
  await assert.rejects(openTransfer('qualquer coisa', key), { motivo: 'corrompido' });
});

test('limites: dados grandes demais para a troca e arquivo "bomba" ao abrir', async () => {
  const { key } = await deriveTransferKeys('K7MP9QX2', FAST);
  // Texto aleatório não compacta: passa do limite do envelope.
  const noise = randomBytes(1_400_000).toString('base64');
  await assert.rejects(sealTransfer({ noise }, key), { motivo: 'grande-demais' });
  // Muitos zeros compactam para quase nada, mas abrem em mais de 40 MB: recusado ao abrir.
  const bomb = await sealTransfer({ zeros: '0'.repeat(MAX_OPENED_BYTES + 1000) }, key);
  assert.ok(bomb.length < MAX_TRANSFER_CHARS);
  await assert.rejects(openTransfer(bomb, key), { motivo: 'corrompido' });
});

test('cliente do servidor: rotas, erros com motivo e espera, e sem internet', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith('/buscar')) return new Response(JSON.stringify({ error: 'Muitos.', motivo: 'muitas-tentativas', esperar: 300 }), { status: 429 });
    if (url.endsWith('/cancelar')) return new Response('quebrado', { status: 502 });
    return new Response(JSON.stringify({ ok: true, expira: 1 }), { status: 201 });
  };
  const api = createTransferApi({ baseUrl: 'https://w.example/', fetchImpl });
  assert.deepEqual(await api.criar({ id: 'a' }), { ok: true, expira: 1 });
  assert.equal(calls[0].url, 'https://w.example/troca/criar');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.credentials, 'omit');
  await assert.rejects(api.buscar({ id: 'a' }), (error) => error.motivo === 'muitas-tentativas' && error.esperar === 300 && error.status === 429);
  await assert.rejects(api.cancelar({ dono: 'a' }), (error) => error.motivo === 'indisponivel');
  const offline = createTransferApi({ baseUrl: 'https://w.example', fetchImpl: async () => { throw new TypeError('rede'); } });
  await assert.rejects(offline.situacao({}), (error) => error.motivo === 'rede' && /internet/.test(error.message));
  assert.equal(describeWait(40), '40 segundos');
  assert.equal(describeWait(61), '2 minutos');
  assert.equal(describeWait(60), '1 minuto');
  assert.equal(formatCountdown(900_000), '15:00');
  assert.equal(formatCountdown(61_500), '1:02');
  assert.equal(formatCountdown(-5), '0:00');
});

test('resumo do que vai: só o que existe, com o nome do plano', () => {
  const lines = describeTransfer(validateBackup(sampleBackup()), { planTitle: (id) => (id === 'marcos-16' ? 'Marcos em 16 dias' : null) });
  assert.deepEqual(lines, [
    '1 favorito', '1 versículo marcado', '1 anotação', 'Plano “Marcos em 16 dias”', 'Ofensiva de 4 dias',
    '1 capítulo lido', 'Tema, tamanho da letra e voz', 'O ponto onde você parou a leitura',
  ]);
  const empty = createBackup({ favorites: [], notes: {}, completedDays: [], position: null }, '2026-12-21T12:00:00.000Z');
  assert.deepEqual(describeTransfer(validateBackup(empty)), []);
});

test('preferências: junta só o que a pessoa mudou, confere e grava (sem ligar a notificação)', () => {
  const storage = fakeStorage({
    'biblia-viva:theme': 'dark',
    'biblia-viva:text-size': '130',
    'biblia-viva:simple-mode': 'on',
    'biblia-viva:reading-mode': 'conversa',
    'biblia-viva:listen-v1': JSON.stringify({ version: 1, speed: 'normal', voice: 'Luciana', autoNext: false, keepAwake: true }),
    'biblia-viva:notify': JSON.stringify({ enabled: true, time: '21:00', endpoint: 'https://push.example/x', syncedAt: '2026-12-20' }),
  });
  const collected = collectPreferences(storage);
  assert.deepEqual(collected, {
    theme: 'dark', textSize: 130, simpleMode: true, readingMode: 'conversa',
    listen: { version: 1, speed: 'normal', voice: 'Luciana', autoNext: false, keepAwake: true }, notifyTime: '21:00',
  });
  assert.deepEqual(collectPreferences(fakeStorage()), {}, 'nada mudado, nada vai');
  assert.deepEqual(normalizePreferences({ theme: 'roxo', textSize: 125, simpleMode: 'sim', readingMode: 'x', notifyTime: '25:00', extra: 1 }), {});

  const target = fakeStorage();
  assert.deepEqual(applyPreferences(target, collected), ['theme', 'textSize', 'simpleMode', 'readingMode', 'listen']);
  assert.equal(target.getItem('biblia-viva:simple-mode'), 'on');
  assert.equal(target.getItem('biblia-viva:text-size'), '130');
  assert.equal(target.getItem('biblia-viva:notify'), null, 'a notificação precisa ser ligada no aparelho novo');
  // Armazenamento bloqueado não quebra a leitura.
  assert.deepEqual(collectPreferences({ getItem() { throw new Error('bloqueado'); } }), {});
});

test('backup completo: leva ofensiva, capítulos lidos e preferências; backup antigo continua valendo', () => {
  const backup = sampleBackup();
  const checked = validateBackup(JSON.parse(JSON.stringify(backup)), ['JHN', 'PSA', 'GEN']);
  assert.equal(checked.streak.best, 9);
  assert.deepEqual(Object.keys(checked.readingLog.chapters), ['PSA.23']);
  assert.deepEqual(checked.preferences, { theme: 'dark', textSize: 130, simpleMode: true, readingMode: 'conversa', notifyTime: '07:00' });
  // Livro desconhecido sai do registro de capítulos.
  const odd = JSON.parse(JSON.stringify(backup));
  odd.readingLog.chapters['XXX.1'] = { first: '2026-12-20', last: '2026-12-20', days: 1 };
  assert.deepEqual(Object.keys(validateBackup(odd, ['PSA', 'JHN']).readingLog.chapters), ['PSA.23']);
  // Formato errado recusa o arquivo.
  for (const [field, value, message] of [
    ['streak', { version: 2 }, /ofensiva inválida/],
    ['streak', [], /ofensiva inválida/],
    ['readingLog', 'x', /capítulos lidos inválidos/],
    ['preferences', [], /preferências inválidas/],
  ]) {
    assert.throws(() => validateBackup({ ...JSON.parse(JSON.stringify(backup)), [field]: value }), message, field);
  }
  // Backup antigo: sem os campos novos, e o app mantém o que já tem.
  const old = createBackup({ favorites: [], notes: {}, completedDays: [], position: null }, '2026-12-21T12:00:00.000Z');
  const oldChecked = validateBackup(old);
  for (const field of ['streak', 'readingLog', 'preferences', 'highlights']) assert.equal(field in oldChecked, false, field);
});

test('viagem inteira: aparelho antigo → Worker de verdade → aparelho novo, e o servidor fica vazio', async () => {
  const env = { ALLOWED_ORIGINS: 'https://mdsscml.github.io', GRUPOS: createFakeD1() };
  const fetchImpl = (url, init) => handleRequest(new Request(url, {
    ...init,
    headers: { ...init.headers, Origin: 'https://mdsscml.github.io', 'CF-Connecting-IP': '203.0.113.5' },
  }), env);
  const api = createTransferApi({ baseUrl: 'https://w.example', fetchImpl });
  const backup = sampleBackup();

  // Aparelho antigo.
  const code = generateTransferCode();
  const dono = generateOwnerToken();
  const sent = await deriveTransferKeys(code, FAST);
  const created = await api.criar({ id: sent.id, dono, dados: await sealTransfer(backup, sent.key) });
  assert.equal(created.ok, true);
  const stored = env.GRUPOS.sqlite.prepare('SELECT * FROM trocas_partes').all().map((row) => row.dados).join('');
  assert.equal(stored.includes('Deus'), false, 'o servidor não guarda nada legível');
  assert.equal(JSON.stringify(env.GRUPOS.sqlite.prepare('SELECT * FROM trocas').all()).includes(code), false, 'o código não chega ao servidor');

  // Aparelho novo, digitando do jeito que der.
  const typed = normalizeTransferCode(formatTransferCode(code).toLowerCase());
  const received = await deriveTransferKeys(typed.code, FAST);
  const { dados } = await api.buscar({ id: received.id });
  const arrived = validateBackup(await openTransfer(dados, received.key), ['JHN', 'PSA']);
  assert.deepEqual(arrived.favorites, backup.favorites);
  assert.deepEqual(arrived.highlights, backup.highlights);
  assert.equal(arrived.streak.current, 4);
  assert.deepEqual((await api.situacao({ id: sent.id, dono })), { situacao: 'recebido' });
  await assert.rejects(api.buscar({ id: received.id }), { motivo: 'usado' });
  assert.equal(env.GRUPOS.sqlite.prepare('SELECT COUNT(*) AS n FROM trocas_partes').get().n, 0);
});

test('tela: janela com os seis passos, botão no rodapé escondido até haver servidor', () => {
  for (const id of ['transfer-dialog', 'transfer-start', 'transfer-send', 'transfer-code-view', 'transfer-receive', 'transfer-confirm', 'transfer-done',
    'transfer-input', 'transfer-code', 'transfer-countdown', 'transfer-copy', 'transfer-new', 'transfer-cancel', 'transfer-apply', 'transfer-discard']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /<button id="transfer-open" class="text-button transfer-open" type="button" hidden>Trocar de aparelho<\/button>/);
  assert.match(html, /<input id="transfer-input"[^>]*autocomplete="off"[^>]*autocapitalize="characters"[^>]*spellcheck="false"[^>]*aria-describedby="transfer-input-help transfer-input-error"/);
  assert.match(html, /<p id="transfer-input-error" class="transfer-error" role="alert" hidden><\/p>/);
  // Só liga com o servidor configurado; o código nunca vai no pedido (só id, dono e dados).
  assert.match(app, /state\.transfer\.enabled = isGroupServer\(notifyConfig\.workerUrl\);\s*elements\.transferOpen\.hidden = !state\.transfer\.enabled;/);
  assert.match(app, /state\.transfer\.api\.criar\(\{ id, dono, dados \}\)/);
  assert.match(app, /state\.transfer\.api\.buscar\(\{ id \}\)/);
  assert.doesNotMatch(app, /api\.(criar|buscar|situacao)\(\{[^}]*\bcode\b/);
  // O arquivo de backup e a troca usam o mesmo backup e a mesma gravação.
  assert.match(app, /function exportLocalBackup\(\) \{\s*const backup = buildLocalBackup\(\);/);
  assert.match(app, /await applyBackup\(backup\);\s*reloadWithNotice\('Backup importado/);
  assert.match(app, /await applyBackup\(backup\);\s*state\.transfer\.incoming = null;/);
  for (const file of ['device-transfer', 'transfer-rules', 'preferences']) {
    assert.match(server, new RegExp(`'/src/${file}\\.mjs'`), file);
    assert.match(sw, new RegExp(`'\\./src/${file}\\.mjs'`), file);
  }
});
