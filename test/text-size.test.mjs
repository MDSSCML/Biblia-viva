import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZES,
  TEXT_SIZE_STORAGE_KEY,
  describeTextSize,
  resolveTextSize,
  stepTextSize,
} from '../src/text-size.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
const boot = readFileSync(new URL('../src/theme-boot.js', import.meta.url), 'utf8');

/**
 * Roda src/theme-boot.js com um tamanho salvo e devolve o que ele aplicou no <html>.
 * @param {string|null} savedSize Valor salvo no navegador.
 * @param {{storageFails?: boolean}} [options] Simula armazenamento bloqueado.
 * @returns {string|undefined} Valor de --reading-scale aplicado (undefined = CSS usa o normal).
 */
function bootScale(savedSize, { storageFails = false } = {}) {
  const properties = {};
  const window = {
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem(key) {
        if (storageFails) throw new Error('bloqueado');
        return key === TEXT_SIZE_STORAGE_KEY ? savedSize : null;
      },
    },
  };
  const document = {
    documentElement: { setAttribute() {}, style: { setProperty: (name, value) => { properties[name] = value; } } },
    querySelector: () => null,
  };
  vm.runInNewContext(boot, { window, document });
  return properties['--reading-scale'];
}

test('oferece cinco tamanhos, do pequeno ao muito grande, com o normal como padrão', () => {
  assert.deepEqual(TEXT_SIZES.map((size) => `${size.value} ${size.label}`),
    ['90 Pequeno', '100 Normal', '115 Grande', '130 Maior', '150 Muito grande']);
  assert.equal(DEFAULT_TEXT_SIZE, 100);
  assert.deepEqual(describeTextSize(100), {
    value: 100, label: 'Normal', index: 1, isSmallest: false, isLargest: false, isDefault: true, scale: '1',
  });
  assert.equal(describeTextSize(150).isLargest, true);
  assert.equal(describeTextSize(90).isSmallest, true);
  assert.equal(describeTextSize(115).scale, '1.15');
});

test('aumenta e diminui um nível por vez, parando nos limites', () => {
  assert.equal(stepTextSize(100, 1), 115);
  assert.equal(stepTextSize(115, -1), 100);
  assert.equal(stepTextSize(150, 1), 150);
  assert.equal(stepTextSize(90, -1), 90);
  // Valor estranho começa do normal.
  assert.equal(stepTextSize(999, 1), 115);
});

test('aceita só tamanho salvo conhecido', () => {
  assert.equal(resolveTextSize('130'), 130);
  assert.equal(resolveTextSize(90), 90);
  for (const raw of [null, undefined, '', 'grande', '120', 0, -1, '1e3']) {
    assert.equal(resolveTextSize(raw), DEFAULT_TEXT_SIZE, String(raw));
  }
});

test('aplica o tamanho salvo antes do CSS, sem quebrar com valor inválido ou armazenamento bloqueado', () => {
  assert.equal(bootScale('130'), '1.3');
  assert.equal(bootScale('90'), '0.9');
  // Normal, inválido ou sem escolha: não mexe (o CSS já usa 1).
  assert.equal(bootScale('100'), undefined);
  assert.equal(bootScale('120'), undefined);
  assert.equal(bootScale(null), undefined);
  assert.equal(bootScale('130', { storageFails: true }), undefined);
  // O script de abertura repete a chave e os tamanhos do módulo.
  assert.match(boot, new RegExp(`var TEXT_SIZE_KEY = '${TEXT_SIZE_STORAGE_KEY}';`));
  assert.match(boot, new RegExp(`var TEXT_SIZES = \\[${TEXT_SIZES.map((size) => size.value).join(', ')}\\];`));
});

test('põe o botão "Aa" na barra do leitor com painel acessível', () => {
  const toolbar = html.match(/<div class="reader-toolbar">[\s\S]*?<div class="chapter-heading">/)?.[0] ?? '';
  const toggle = toolbar.match(/<button id="text-size-toggle"[^>]*>/)?.[0] ?? '';
  assert.match(toggle, /aria-expanded="false"/);
  assert.match(toggle, /aria-controls="text-size-panel"/);
  // O mesmo painel tem a versão da Bíblia, as palavras difíceis e o modo simples (o nome do botão avisa).
  assert.match(toggle, /aria-label="Opções de leitura: tamanho do texto, versão da Bíblia, palavras difíceis e modo simples"/);
  // O botão vem antes das setas de capítulo.
  assert.ok(toolbar.indexOf('id="text-size-toggle"') < toolbar.indexOf('class="chapter-arrows"'));
  const panel = toolbar.match(/<div id="text-size-panel"[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? '';
  assert.match(panel, /role="group"/);
  assert.match(panel, /hidden/);
  for (const id of ['text-size-decrease', 'text-size-increase', 'text-size-label', 'text-size-reset']) {
    assert.match(panel, new RegExp(`id="${id}"`), id);
  }
  assert.match(panel, /id="text-size-label"[^>]*aria-live="polite"/);
  // Mantém o versículo lido no lugar e guarda a escolha; servidor entrega o módulo.
  assert.match(app, /keepReadingPosition\(\(\) => applyTextSize\(/);
  assert.match(app, /localStorage\.setItem\(TEXT_SIZE_STORAGE_KEY, String\(/);
  assert.match(server, /'\/src\/text-size\.mjs'/);
});

test('muda só os textos de leitura, sem mexer em menus, botões e versículo do dia', () => {
  assert.match(styles, /:root\s*\{\s*--reading-scale:\s*1;/);
  // Textos de leitura multiplicados pela escala (no celular também).
  const scaled = [
    ['.verse-text {', 18], ['.saved-verse {', 17], ['.mood-verse-text {', 17], ['.mood-prayer-text {', 16],
    ['.study-passage {', 15], ['.study-section-copy {', 15], ['.note-verse {', 15],
  ];
  for (const [selector, size] of scaled) {
    const block = styles.slice(styles.indexOf(`\n${selector}`), styles.indexOf('}', styles.indexOf(`\n${selector}`)));
    assert.match(block, new RegExp(`font-size: calc\\(${size}px \\* var\\(--reading-scale\\)\\);`), selector);
  }
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.verse-text \{\s*font-size: calc\(17px \* var\(--reading-scale\)\);/);
  // Número do versículo fica do mesmo tamanho (coluna estreita), só acompanha a primeira linha.
  assert.match(styles, /\.verse-number \{[^}]*padding-top: calc\(var\(--reading-scale\) \* 16\.2px - 12\.2px\);[^}]*font-size: 14px;/);
  // O versículo do dia (sobre a foto) e a interface não usam a escala.
  for (const selector of ['.daily-verse-text {', '.chapter-heading h2 {', '.verse-action {', '.icon-button {']) {
    const start = styles.indexOf(`\n${selector}`);
    assert.doesNotMatch(styles.slice(start, styles.indexOf('}', start)), /reading-scale/, selector);
  }
});
