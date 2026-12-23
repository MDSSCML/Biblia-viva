// Testes da cópia na nuvem do lado do app: código de recuperação, chaves, tranca, impressão digital,
// junção de dois aparelhos, estado guardado, decisões de quando copiar, cliente do servidor, chave de
// acesso (com um navegador falso) e a viagem inteira passando pelo Worker de verdade.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { createBackup, validateBackup } from '../src/bible-core.mjs';
import { HIGHLIGHT_COLORS, makeHighlight } from '../src/highlights.mjs';
import {
  CLOUD_CHECK_INTERVAL_MS,
  CloudError,
  RECOVERY_CODE_LENGTH,
  canonicalJson,
  copyFingerprint,
  createCloudApi,
  deriveCloudKeys,
  describeCopyAge,
  emptyCloudState,
  formatRecoveryCode,
  generateRecoveryCode,
  hasUserData,
  importCloudKey,
  mergeBackups,
  normalizeCloudState,
  normalizeRecoveryCode,
  openCloudCopy,
  recoveryCodeMessage,
  sealCloudCopy,
  secretFromCode,
  shouldCheckRemote,
  shouldSendCopy,
  userDataWeight,
} from '../src/cloud-backup.mjs';
import { createPasskeySecret, getPasskeySecret, passkeySupport } from '../src/cloud-passkey.mjs';
import { COPY_MAX_CHARS, isCopyEnvelope } from '../src/cloud-rules.mjs';
import { sealTransfer } from '../src/device-transfer.mjs';
import { TRANSFER_ALPHABET } from '../src/transfer-rules.mjs';
import { handleRequest } from '../notificacoes/src/index.mjs';
import { COPY_MIGRATIONS, createFakeD1 } from './fake-d1.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

const DAY = 24 * 60 * 60 * 1000;
const COLOR = HIGHLIGHT_COLORS[0].id;

/** Backup conferido de exemplo, como o app monta. */
function sampleBackup(overrides = {}) {
  return validateBackup(createBackup({
    favorites: [{ key: 'JHN.3.16', bookId: 'JHN', chapter: 3, number: 16, bookName: 'João', text: 'Porque Deus amou o mundo' }],
    notes: { 'JHN.3.16': 'Amor de Deus' },
    completedDays: [],
    position: { bookId: 'JHN', chapter: 3 },
    highlights: {},
    streak: { version: 1, current: 3, best: 5, lastActive: '2026-12-20', freezes: 1, history: { '2026-12-18': 'read', '2026-12-19': 'read', '2026-12-20': 'read' } },
    readingLog: { version: 1, chapters: { 'JHN.3': { first: '2026-12-01', last: '2026-12-20', days: 4 } } },
    preferences: { theme: 'dark' },
    ...overrides,
  }));
}

test('código de recuperação: 16 símbolos do alfabeto sem letras confusas, com conferência que pega erro de digitação', () => {
  const codes = new Set();
  for (let index = 0; index < 200; index += 1) {
    const code = generateRecoveryCode();
    assert.equal(code.length, RECOVERY_CODE_LENGTH);
    assert.ok([...code].every((char) => TRANSFER_ALPHABET.includes(char)));
    assert.deepEqual(normalizeRecoveryCode(code), { ok: true, code });
    codes.add(code);
  }
  assert.equal(codes.size, 200);
  const code = generateRecoveryCode();
  assert.equal(formatRecoveryCode(code), `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8, 12)}-${code.slice(12)}`);
  // Do jeito que a pessoa digita: minúsculas, espaços e traços.
  assert.deepEqual(normalizeRecoveryCode(` ${formatRecoveryCode(code).toLowerCase().replaceAll('-', ' - ')} `), { ok: true, code });
  // Qualquer letra trocada é pega pela conferência.
  for (let position = 0; position < RECOVERY_CODE_LENGTH; position += 1) {
    const other = TRANSFER_ALPHABET[(TRANSFER_ALPHABET.indexOf(code[position]) + 1) % TRANSFER_ALPHABET.length];
    const wrong = code.slice(0, position) + other + code.slice(position + 1);
    assert.equal(normalizeRecoveryCode(wrong).ok, false, `posição ${position}`);
  }
  assert.equal(normalizeRecoveryCode('').motivo, 'vazio');
  assert.equal(normalizeRecoveryCode(code.slice(0, 10)).motivo, 'curto');
  assert.equal(normalizeRecoveryCode(`${code}A`).motivo, 'longo');
  assert.deepEqual(normalizeRecoveryCode('O0I1L2345678ABCD'), { ok: false, motivo: 'letra', letras: 'O 0 I 1 L' });
  assert.match(recoveryCodeMessage({ motivo: 'letra', letras: 'O 0' }), /não usa O 0/);
  assert.match(recoveryCodeMessage({ motivo: 'conferencia' }), /trocada/);
});

test('o sorteio do código não tem viés (descarta bytes acima do múltiplo do alfabeto)', () => {
  // Gerador falso que só devolve 255 (fora do múltiplo) e depois 0: o código sai só com o primeiro símbolo.
  let calls = 0;
  const code = generateRecoveryCode((array) => {
    calls += 1;
    array.fill(calls === 1 ? 255 : 0);
    return array;
  });
  assert.equal(calls, 2);
  assert.equal(code.slice(0, 15), TRANSFER_ALPHABET[0].repeat(15));
  assert.equal(normalizeRecoveryCode(code).ok, true);
});

test('chaves: o mesmo segredo dá sempre o mesmo endereço e cadeado; segredos diferentes, diferentes', async () => {
  const code = generateRecoveryCode();
  const first = await deriveCloudKeys(await secretFromCode(code));
  const again = await deriveCloudKeys(await secretFromCode(code));
  assert.match(first.endereco, /^[0-9a-f]{64}$/);
  assert.equal(first.endereco, again.endereco);
  assert.deepEqual([...first.keyBytes], [...again.keyBytes]);
  assert.notEqual(Buffer.from(first.keyBytes).toString('hex'), first.endereco, 'endereço e cadeado são independentes');
  const other = await deriveCloudKeys(await secretFromCode(generateRecoveryCode()));
  assert.notEqual(other.endereco, first.endereco);
  await assert.rejects(() => deriveCloudKeys(new Uint8Array(8)), CloudError);
});

test('tranca: só o mesmo cadeado abre, e um envelope da troca de aparelho não abre como cópia', async () => {
  const backup = createBackup(sampleBackup());
  const { keyBytes } = await deriveCloudKeys(await secretFromCode(generateRecoveryCode()));
  const key = await importCloudKey(keyBytes);
  const envelope = await sealCloudCopy(backup, key);
  assert.ok(isCopyEnvelope(envelope));
  assert.ok(envelope.startsWith('1g.'), 'compactado');
  assert.equal(envelope.includes('Amor de Deus'), false, 'nada legível');
  assert.deepEqual(await openCloudCopy(envelope, key), backup);
  // Sem gzip também abre.
  assert.deepEqual(await openCloudCopy(await sealCloudCopy(backup, key, { compress: false }), key), backup);
  // Outro cadeado: não abre.
  const wrong = await importCloudKey((await deriveCloudKeys(await secretFromCode(generateRecoveryCode()))).keyBytes);
  await assert.rejects(() => openCloudCopy(envelope, wrong), (error) => error instanceof CloudError && error.motivo === 'corrompido');
  // Mesmo cadeado, mas envelope de outro uso (troca de aparelho): o "dado extra" do AES-GCM recusa.
  const transferEnvelope = await sealTransfer(backup, key);
  await assert.rejects(() => openCloudCopy(transferEnvelope, key), (error) => error.motivo === 'corrompido');
  // Alterado no caminho: recusa.
  const tampered = envelope.slice(0, -4) + (envelope.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  await assert.rejects(() => openCloudCopy(tampered, key), (error) => error.motivo === 'corrompido');
});

test('tranca: dados que passam do tamanho viram "grande-demais"', async () => {
  const key = await importCloudKey(new Uint8Array(32).fill(7));
  // Texto aleatório (não compacta) maior que o limite.
  const noise = randomBytes(COPY_MAX_CHARS).toString('base64');
  await assert.rejects(() => sealCloudCopy({ version: 1, noise }, key), (error) => error instanceof CloudError && error.motivo === 'grande-demais');
});

test('impressão digital: ignora a data de exportação e a ordem das chaves; muda com os dados', async () => {
  const one = createBackup(sampleBackup(), '2026-12-01T00:00:00.000Z');
  const two = createBackup(sampleBackup(), '2026-12-22T10:00:00.000Z');
  assert.equal(await copyFingerprint(one), await copyFingerprint(two));
  const reordered = Object.fromEntries(Object.entries(one).reverse());
  assert.equal(canonicalJson({ b: 1, a: [2, { d: 1, c: 2 }] }), '{"a":[2,{"c":2,"d":1}],"b":1}');
  assert.equal(await copyFingerprint(reordered), await copyFingerprint(one));
  const changed = createBackup(sampleBackup({ notes: { 'JHN.3.16': 'Outra' } }));
  assert.notEqual(await copyFingerprint(changed), await copyFingerprint(one));
});

test('tem dados? Preferências e posição sozinhas não contam', () => {
  const empty = validateBackup(createBackup({ favorites: [], notes: {}, completedDays: [], position: { bookId: 'GEN', chapter: 1 }, preferences: { theme: 'dark' } }));
  assert.equal(hasUserData(empty), false);
  assert.equal(userDataWeight(empty), 0);
  assert.equal(hasUserData(sampleBackup()), true);
  assert.equal(userDataWeight(sampleBackup()), 3);
  assert.equal(hasUserData(null), false);
  assert.equal(hasUserData({ ...empty, readingLog: { version: 1, chapters: { 'GEN.1': { first: '2026-12-01', last: '2026-12-01', days: 1 } } } }), true);
});

test('junção de dois aparelhos: nada some e, no mesmo item, vale o deste aparelho', () => {
  const local = sampleBackup({
    favorites: [
      { key: 'JHN.3.16', bookId: 'JHN', chapter: 3, number: 16, bookName: 'João', text: 'Texto daqui' },
      { key: 'PSA.23.1', bookId: 'PSA', chapter: 23, number: 1, bookName: 'Salmos', text: 'O Senhor é o meu pastor' },
    ],
    notes: { 'JHN.3.16': 'Nota daqui', 'PSA.23.1': 'Pastor', 'ROM.8.28': 'Igual' },
    completedDays: [1, 2],
    position: { bookId: 'PSA', chapter: 23 },
    highlights: { 'PSA.23.1': makeHighlight({ bookId: 'PSA', bookName: 'Salmos', chapter: 23, number: 1, text: 'O Senhor' }, COLOR, '2026-12-20T10:00:00.000Z') },
    streak: { version: 1, current: 2, best: 4, lastActive: '2026-12-21', freezes: 0, history: { '2026-12-19': 'frozen', '2026-12-20': 'read', '2026-12-21': 'read' } },
    readingLog: { version: 1, chapters: { 'JHN.3': { first: '2026-12-05', last: '2026-12-21', days: 6 }, 'PSA.23': { first: '2026-12-21', last: '2026-12-21', days: 1 } } },
    plans: { version: 1, activeId: 'a', progress: { a: { done: 3 } }, updatedAt: '2026-12-21T08:00:00.000Z' },
    preferences: { theme: 'light' },
  });
  const remote = sampleBackup({
    favorites: [
      { key: 'JHN.3.16', bookId: 'JHN', chapter: 3, number: 16, bookName: 'João', text: 'Texto de lá' },
      { key: 'GEN.1.1', bookId: 'GEN', chapter: 1, number: 1, bookName: 'Gênesis', text: 'No princípio' },
    ],
    notes: { 'JHN.3.16': 'Nota de lá', 'GEN.1.1': 'Criação', 'ROM.8.28': 'Igual' },
    completedDays: [2, 3],
    highlights: { 'GEN.1.1': makeHighlight({ bookId: 'GEN', bookName: 'Gênesis', chapter: 1, number: 1, text: 'No princípio' }, COLOR, '2026-12-19T10:00:00.000Z') },
    streak: { version: 1, current: 6, best: 6, lastActive: '2026-12-20', freezes: 1, history: { '2026-12-19': 'read', '2026-12-20': 'read' } },
    readingLog: { version: 1, chapters: { 'JHN.3': { first: '2026-12-01', last: '2026-12-10', days: 9 }, 'GEN.1': { first: '2026-12-02', last: '2026-12-02', days: 1 } } },
    plans: { version: 1, activeId: 'b', progress: { b: { done: 9 } }, updatedAt: '2026-12-22T08:00:00.000Z' },
    preferences: { theme: 'dark', glossary: false },
  });
  const merged = mergeBackups(local, remote);
  assert.deepEqual(merged.favorites.map((item) => item.key), ['JHN.3.16', 'PSA.23.1', 'GEN.1.1']);
  assert.equal(merged.favorites[0].text, 'Texto daqui');
  assert.equal(merged.notes['JHN.3.16'], 'Nota daqui\n\nNota de lá', 'anotações diferentes ficam as duas');
  assert.equal(merged.notes['ROM.8.28'], 'Igual');
  assert.equal(merged.notes['GEN.1.1'], 'Criação');
  assert.deepEqual(merged.completedDays, [1, 2, 3]);
  assert.deepEqual(merged.position, { bookId: 'PSA', chapter: 23 });
  assert.deepEqual(Object.keys(merged.highlights).sort(), ['GEN.1.1', 'PSA.23.1']);
  // Ofensiva: dias somados ("lido" ganha), sequência do aparelho que leu por último, recorde o maior.
  assert.deepEqual(merged.streak.history, { '2026-12-19': 'read', '2026-12-20': 'read', '2026-12-21': 'read' });
  assert.equal(merged.streak.lastActive, '2026-12-21');
  assert.equal(merged.streak.current, 2);
  assert.equal(merged.streak.best, 6);
  // Capítulos: primeira leitura mais antiga, última mais nova, mais dias.
  assert.deepEqual(merged.readingLog.chapters['JHN.3'], { first: '2026-12-01', last: '2026-12-21', days: 9 });
  assert.ok(merged.readingLog.chapters['GEN.1'] && merged.readingLog.chapters['PSA.23']);
  // Planos: o mexido por último (o de lá).
  assert.equal(merged.plans.activeId, 'b');
  // Preferências: as daqui, completando com as de lá.
  assert.deepEqual(merged.preferences, { theme: 'light', glossary: false });
  // O resultado passa de novo pela conferência do backup.
  assert.doesNotThrow(() => validateBackup(createBackup(merged)));
});

test('junção: anotação que não cabe junta fica a deste aparelho; uma contida na outra não repete', () => {
  const long = 'a'.repeat(1500);
  const local = sampleBackup({ notes: { 'JHN.3.16': long, 'JHN.3.17': 'Deus enviou o Filho' } });
  const remote = sampleBackup({ notes: { 'JHN.3.16': 'b'.repeat(1500), 'JHN.3.17': 'Deus enviou' } });
  const merged = mergeBackups(local, remote);
  assert.equal(merged.notes['JHN.3.16'], long);
  assert.equal(merged.notes['JHN.3.17'], 'Deus enviou o Filho');
});

test('estado guardado: o que não confere volta ao vazio; o código só fica no método do código', () => {
  assert.deepEqual(normalizeCloudState(null), emptyCloudState());
  assert.deepEqual(normalizeCloudState({ versao: 2 }), emptyCloudState());
  const code = generateRecoveryCode();
  const endereco = 'ab'.repeat(32);
  const saved = normalizeCloudState({ versao: 1, metodo: 'codigo', endereco, codigo: code, base: 4, hash: 'cd'.repeat(32), enviadoEm: 10, conferidoEm: 20, ativadoEm: 5, lixo: 1 });
  assert.equal(saved.metodo, 'codigo');
  assert.equal(saved.codigo, code);
  assert.equal(saved.base, 4);
  assert.equal('lixo' in saved, false);
  assert.equal(normalizeCloudState({ versao: 1, metodo: 'chave', endereco, codigo: code }).codigo, null);
  assert.equal(normalizeCloudState({ versao: 1, metodo: 'codigo', endereco: 'curto' }).endereco, null);
  assert.equal(normalizeCloudState({ versao: 1, metodo: 'chave', endereco, base: -1 }).base, 0);
  // Sem proteção, o aviso de "cópia apagada" continua guardado.
  assert.equal(normalizeCloudState({ versao: 1, aviso: 'A cópia foi apagada.' }).aviso, 'A cópia foi apagada.');
});

test('quando conferir a nuvem e quando mandar a cópia', () => {
  const now = Date.parse('2026-12-22T12:00:00Z');
  const base = { ...emptyCloudState(), metodo: 'codigo', endereco: 'ab'.repeat(32), hash: 'x', enviadoEm: now - 30 * 60_000, conferidoEm: now - 60_000 };
  assert.equal(shouldCheckRemote(base, now), false);
  assert.equal(shouldCheckRemote({ ...base, conferidoEm: now - CLOUD_CHECK_INTERVAL_MS }, now), true);
  assert.equal(shouldCheckRemote({ ...base, conferidoEm: null }, now), true);
  assert.equal(shouldCheckRemote({ ...base, conferidoEm: now + DAY }, now), true, 'relógio do aparelho voltou');
  assert.equal(shouldCheckRemote(emptyCloudState(), now), false);
  assert.equal(shouldSendCopy({ state: base, fingerprint: 'x', now, reason: 'saindo' }), false, 'nada mudou');
  assert.equal(shouldSendCopy({ state: base, fingerprint: 'y', now, reason: 'saindo' }), true);
  assert.equal(shouldSendCopy({ state: base, fingerprint: 'x', now, reason: 'agora' }), true, '"Copiar agora" manda sempre');
  assert.equal(shouldSendCopy({ state: { ...base, enviadoEm: now - 20_000 }, fingerprint: 'y', now, reason: 'relogio' }), false, 'menos de 1 minuto');
  assert.equal(shouldSendCopy({ state: emptyCloudState(), fingerprint: 'y', now, reason: 'agora' }), false);
});

test('"última cópia": textos de tempo', () => {
  const now = Date.parse('2026-12-22T12:00:00Z');
  assert.equal(describeCopyAge(null, now), 'ainda não');
  assert.equal(describeCopyAge(now - 30_000, now), 'agora há pouco');
  assert.equal(describeCopyAge(now - 5 * 60_000, now), 'há 5 minutos');
  assert.equal(describeCopyAge(now - 60 * 60_000, now), 'há 1 hora');
  assert.equal(describeCopyAge(now - 3 * 60 * 60_000, now), 'há 3 horas');
  assert.equal(describeCopyAge(now - DAY, now), 'ontem');
  assert.equal(describeCopyAge(now - 4 * DAY, now), 'há 4 dias');
  assert.match(describeCopyAge(now - 60 * DAY, now), /^em \d{2}\/\d{2}\/2026$/);
});

test('cliente do servidor: erro vira CloudError com motivo, espera e versão; sem rede vira "rede"', async () => {
  const calls = [];
  const api = createCloudApi({
    baseUrl: 'https://w.example/',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      if (url.endsWith('/estado')) return new Response(JSON.stringify({ versao: 3, atualizado: 1 }), { status: 200 });
      if (url.endsWith('/guardar')) return new Response(JSON.stringify({ error: 'Outro aparelho', motivo: 'conflito', versao: 5 }), { status: 409 });
      if (url.endsWith('/apagar')) return new Response('quebrado', { status: 502 });
      throw new TypeError('Failed to fetch');
    },
  });
  assert.deepEqual(await api.estado({ endereco: 'x' }), { versao: 3, atualizado: 1 });
  assert.equal(calls[0].url, 'https://w.example/copia/estado');
  assert.equal(calls[0].options.credentials, 'omit');
  await assert.rejects(() => api.guardar({ endereco: 'x' }), (error) => error.motivo === 'conflito' && error.versao === 5 && error.status === 409);
  await assert.rejects(() => api.apagar({ endereco: 'x' }), (error) => error.motivo === 'indisponivel');
  await assert.rejects(() => api.buscar({ endereco: 'x' }), (error) => error.motivo === 'rede');
  // Fechando o app: keepalive e sem tempo limite próprio.
  await api.guardar({ endereco: 'x' }, { keepalive: true }).catch(() => {});
  const last = calls.at(-1).options;
  assert.equal(last.keepalive, true);
  assert.equal(last.signal, undefined);
});

/**
 * Navegador falso com chave de acesso: guarda as chaves criadas e responde à extensão PRF com HMAC do
 * sal (como um autenticador de verdade: mesma chave + mesmo sal = mesmo segredo).
 */
function fakeCredentials({ prfOnCreate = true, prfEnabled = true } = {}) {
  const stored = new Map();
  const log = [];
  const prf = async (id, salt) => {
    const key = await crypto.subtle.importKey('raw', stored.get(id), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return crypto.subtle.sign('HMAC', key, salt);
  };
  return {
    log,
    stored,
    async create({ publicKey }) {
      log.push({ type: 'create', publicKey });
      const id = crypto.getRandomValues(new Uint8Array(16));
      const idText = Buffer.from(id).toString('hex');
      stored.set(idText, crypto.getRandomValues(new Uint8Array(32)));
      const results = prfEnabled && prfOnCreate ? { first: await prf(idText, publicKey.extensions.prf.eval.first) } : undefined;
      return { rawId: id.buffer, getClientExtensionResults: () => ({ prf: { enabled: prfEnabled, ...(results ? { results } : {}) } }) };
    },
    async get({ publicKey }) {
      log.push({ type: 'get', publicKey });
      const allowed = publicKey.allowCredentials?.map((item) => Buffer.from(item.id).toString('hex'));
      const idText = allowed?.[0] ?? [...stored.keys()].at(-1);
      if (!idText || !stored.has(idText)) throw Object.assign(new Error('nenhuma'), { name: 'NotAllowedError' });
      const first = await prf(idText, publicKey.extensions.prf.eval.first);
      return { rawId: Uint8Array.from(Buffer.from(idText, 'hex')).buffer, getClientExtensionResults: () => ({ prf: { results: { first } } }) };
    },
  };
}

test('chave de acesso: criar devolve o segredo; recuperar com a mesma chave dá o mesmo segredo', async () => {
  const credentials = fakeCredentials();
  const created = await createPasskeySecret({ credentials, rpId: 'mdsscml.github.io' });
  assert.equal(created.secret.length, 32);
  const options = credentials.log[0].publicKey;
  assert.equal(options.authenticatorSelection.residentKey, 'required');
  assert.equal(options.authenticatorSelection.userVerification, 'required');
  assert.equal(new TextDecoder().decode(options.user.id), 'biblia-viva:copia:v1', 'id fixo: proteger de novo substitui a chave antiga');
  assert.equal(options.rp.name, 'Bíblia Viva');
  const recovered = await getPasskeySecret({ credentials });
  assert.deepEqual([...recovered.secret], [...created.secret]);
  assert.equal(recovered.credencial, created.credencial);
  assert.equal(credentials.log[1].publicKey.allowCredentials, undefined, 'recuperar: a pessoa escolhe a chave');
  // Reabrir neste aparelho: só a chave guardada.
  await getPasskeySecret({ credentials, credencial: created.credencial });
  assert.equal(credentials.log[2].publicKey.allowCredentials.length, 1);
});

test('chave de acesso: aparelho que só dá o segredo depois pede a digital de novo; sem PRF, avisa e tira a chave', async () => {
  const later = fakeCredentials({ prfOnCreate: false });
  const created = await createPasskeySecret({ credentials: later, rpId: 'localhost' });
  assert.equal(created.secret.length, 32);
  assert.deepEqual(later.log.map((item) => item.type), ['create', 'get']);

  const signals = [];
  const without = fakeCredentials({ prfEnabled: false });
  await assert.rejects(
    () => createPasskeySecret({ credentials: without, rpId: 'localhost', win: { PublicKeyCredential: { signalUnknownCredential: async (value) => signals.push(value) } } }),
    (error) => error instanceof CloudError && error.motivo === 'sem-prf',
  );
  assert.equal(signals.length, 1);
  assert.equal(signals[0].rpId, 'localhost');

  const cancelled = { create: async () => { throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); } };
  await assert.rejects(() => createPasskeySecret({ credentials: cancelled }), (error) => error.motivo === 'cancelado');
  await assert.rejects(() => getPasskeySecret({ credentials: fakeCredentials() }), (error) => error.motivo === 'cancelado');
});

test('suporte à chave de acesso: sem WebAuthn ou sem https, não oferece; navegador que diz não ter PRF, não oferece', async () => {
  assert.equal((await passkeySupport({ win: {} })).ok, false);
  const base = { isSecureContext: true, navigator: { credentials: { create() {} } } };
  assert.equal((await passkeySupport({ win: { ...base, isSecureContext: false, PublicKeyCredential: {} } })).ok, false);
  assert.deepEqual(await passkeySupport({ win: { ...base, PublicKeyCredential: { getClientCapabilities: async () => ({ 'extension:prf': false }) } } }), { ok: false, prf: false, platform: null });
  const yes = await passkeySupport({ win: { ...base, PublicKeyCredential: { getClientCapabilities: async () => ({ 'extension:prf': true, userVerifyingPlatformAuthenticator: true }) } } });
  assert.deepEqual(yes, { ok: true, prf: true, platform: true });
  // Navegador que não conta: tenta (e cai no código se não der).
  const unknown = await passkeySupport({ win: { ...base, PublicKeyCredential: { isUserVerifyingPlatformAuthenticatorAvailable: async () => true } } });
  assert.deepEqual(unknown, { ok: true, prf: null, platform: true });
});

test('viagem inteira pelo Worker: proteger com código, outro aparelho recupera, os dois gravam e juntam', async () => {
  const db = createFakeD1({ schema: COPY_MIGRATIONS });
  const env = { ALLOWED_ORIGINS: 'https://mdsscml.github.io', COPIAS: db };
  let clock = Date.parse('2026-12-22T10:00:00Z');
  const fetchImpl = async (url, options) => {
    const realNow = Date.now;
    Date.now = () => clock;
    try {
      return await handleRequest(new Request(url, { ...options, headers: { ...options.headers, Origin: 'https://mdsscml.github.io' } }), env);
    } finally {
      Date.now = realNow;
    }
  };
  const api = createCloudApi({ baseUrl: 'https://w.example', fetchImpl });
  const code = generateRecoveryCode();

  // Aparelho 1 protege.
  const phone = await deriveCloudKeys(await secretFromCode(code));
  const phoneKey = await importCloudKey(phone.keyBytes);
  const phoneData = createBackup(sampleBackup());
  const created = await api.guardar({ endereco: phone.endereco, base: 0, dados: await sealCloudCopy(phoneData, phoneKey) });
  assert.equal(created.versao, 1);

  // Aparelho 2 (navegador limpo) recupera com o código digitado.
  clock += 60_000;
  const typed = normalizeRecoveryCode(formatRecoveryCode(code).toLowerCase());
  const tablet = await deriveCloudKeys(await secretFromCode(typed.code));
  assert.equal(tablet.endereco, phone.endereco);
  const fetched = await api.buscar({ endereco: tablet.endereco });
  const restored = validateBackup(await openCloudCopy(fetched.dados, await importCloudKey(tablet.keyBytes)));
  assert.deepEqual(restored, validateBackup(phoneData));

  // Aparelho 2 favorita e grava (versão 2).
  clock += 120_000;
  const tabletData = { ...restored, favorites: [...restored.favorites, { key: 'GEN.1.1', bookId: 'GEN', chapter: 1, number: 1, bookName: 'Gênesis', text: 'No princípio' }] };
  assert.equal((await api.guardar({ endereco: tablet.endereco, base: fetched.versao, dados: await sealCloudCopy(createBackup(tabletData), phoneKey) })).versao, 2);

  // Aparelho 1 anota algo e tenta gravar achando que ainda é a versão 1: conflito, junta e grava a 3.
  clock += 120_000;
  const phoneChanged = { ...validateBackup(phoneData), notes: { 'JHN.3.16': 'Amor de Deus', 'PSA.23.1': 'Pastor' } };
  await assert.rejects(
    () => api.guardar({ endereco: phone.endereco, base: 1, dados: 'x' }),
    (error) => error.motivo === 'invalido',
  );
  const conflict = await api.guardar({ endereco: phone.endereco, base: 1, dados: await sealCloudCopy(createBackup(phoneChanged), phoneKey) }).catch((error) => error);
  assert.equal(conflict.motivo, 'conflito');
  assert.equal(conflict.versao, 2);
  const latest = await api.buscar({ endereco: phone.endereco });
  const merged = mergeBackups(phoneChanged, validateBackup(await openCloudCopy(latest.dados, phoneKey)));
  assert.equal((await api.guardar({ endereco: phone.endereco, base: latest.versao, dados: await sealCloudCopy(createBackup(merged), phoneKey) })).versao, 3);
  const final = validateBackup(await openCloudCopy((await api.buscar({ endereco: phone.endereco })).dados, phoneKey));
  assert.deepEqual(final.favorites.map((item) => item.key).sort(), ['GEN.1.1', 'JHN.3.16']);
  assert.equal(final.notes['PSA.23.1'], 'Pastor');

  // Parar de proteger apaga; o outro aparelho fica sabendo ("sem-copia").
  await api.apagar({ endereco: phone.endereco });
  await assert.rejects(() => api.estado({ endereco: tablet.endereco }), (error) => error.motivo === 'sem-copia');
});

test('o app liga a cópia na nuvem com a janela, o cartão do topo e o botão do rodapé', () => {
  for (const id of ['cloud-open', 'cloud-card', 'cloud-dialog', 'cloud-choose-passkey', 'cloud-choose-code', 'cloud-choose-recover',
    'cloud-code', 'cloud-code-saved', 'cloud-code-activate', 'cloud-status', 'cloud-sync-now', 'cloud-stop', 'cloud-stop-confirm',
    'cloud-recover', 'cloud-recover-passkey', 'cloud-code-input', 'cloud-confirm', 'cloud-apply', 'cloud-done']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  // O botão "Ligar a proteção" começa travado até a pessoa marcar "Anotei o código".
  assert.match(html, /id="cloud-code-activate"[^>]*disabled/);
  // O aviso dos 2 anos aparece antes de ligar.
  assert.match(html, /apagada se ficar 2 anos sem você abrir o app/);
  // Sem servidor, nada aparece (o botão começa escondido).
  assert.match(html, /id="cloud-open"[^>]*hidden/);
  assert.match(app, /initializeCloud\(\);/);
  assert.match(app, /startCloudSync\(\);/);
  // Os módulos novos são servidos e guardados para usar sem internet.
  for (const file of ['cloud-backup.mjs', 'cloud-passkey.mjs', 'cloud-rules.mjs']) {
    assert.match(server, new RegExp(`/src/${file.replace('.', '\\.')}`));
    assert.match(sw, new RegExp(`./src/${file.replace('.', '\\.')}`));
  }
});
