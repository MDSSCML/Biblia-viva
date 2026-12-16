import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { THEME_COLORS, THEME_STORAGE_KEY, nextTheme, resolveTheme } from '../src/theme.mjs';
import { emotions } from '../src/emotions.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
const boot = readFileSync(new URL('../src/theme-boot.js', import.meta.url), 'utf8');

/**
 * Roda src/theme-boot.js num ambiente simulado, como o navegador faria no <head>.
 * @param {{saved?: string|null, prefersDark?: boolean, storageFails?: boolean}} options Situação simulada.
 * @returns {{theme: string|undefined, metaColor: string|undefined}} Tema aplicado e cor da barra do navegador.
 */
function runBoot({ saved = null, prefersDark = false, storageFails = false } = {}) {
  const attributes = {};
  const meta = { content: '#f5f2e9', setAttribute(name, value) { this[name] = value; } };
  const window = {
    matchMedia: (query) => ({ matches: query === '(prefers-color-scheme: dark)' && prefersDark }),
    localStorage: {
      getItem(key) {
        if (storageFails) throw new Error('bloqueado');
        return key === THEME_STORAGE_KEY ? saved : null;
      },
    },
  };
  const document = {
    documentElement: { setAttribute: (name, value) => { attributes[name] = value; } },
    querySelector: (selector) => (selector === 'meta[name="theme-color"]' ? meta : null),
  };
  vm.runInNewContext(boot, { window, document });
  return { theme: attributes['data-theme'], metaColor: meta.content };
}

/**
 * Lê o valor de uma variável CSS dentro de um bloco.
 * @param {string} block Texto do bloco CSS.
 * @param {string} name Nome da variável (com --).
 * @returns {string} Cor em hexadecimal.
 */
function cssVar(block, name) {
  const value = block.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  assert.ok(value, `variável ${name} no tema escuro`);
  return value;
}

/**
 * Contraste WCAG entre duas cores hexadecimais (1 a 21).
 * @param {string} first Cor do texto.
 * @param {string} second Cor do fundo.
 * @returns {number} Razão de contraste.
 */
function contrast(first, second) {
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
      .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const darkRoot = styles.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1] ?? '';

test('decide o tema pela escolha salva e, sem escolha, pelo sistema', () => {
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
  assert.equal(resolveTheme('roxo', true), 'dark', 'valor inválido segue o sistema');
  assert.equal(nextTheme('dark'), 'light');
  assert.equal(nextTheme('light'), 'dark');
  assert.equal(nextTheme(undefined), 'dark');
});

test('aplica o tema antes do CSS em todas as situações, sem depender do app', () => {
  // Escolha salva vale mais que o sistema.
  assert.deepEqual(runBoot({ saved: 'dark' }), { theme: 'dark', metaColor: THEME_COLORS.dark });
  assert.deepEqual(runBoot({ saved: 'light', prefersDark: true }), { theme: 'light', metaColor: THEME_COLORS.light });
  // Sem escolha, acompanha o sistema.
  assert.deepEqual(runBoot({ prefersDark: true }), { theme: 'dark', metaColor: THEME_COLORS.dark });
  assert.deepEqual(runBoot({}), { theme: 'light', metaColor: THEME_COLORS.light });
  // Armazenamento bloqueado não quebra a página.
  assert.deepEqual(runBoot({ storageFails: true, prefersDark: true }), { theme: 'dark', metaColor: THEME_COLORS.dark });
});

test('mantém o script de abertura igual ao módulo do tema', () => {
  // src/theme-boot.js não pode importar módulos; a chave e as cores são repetidas lá.
  assert.match(boot, new RegExp(`var STORAGE_KEY = '${THEME_STORAGE_KEY}';`));
  assert.match(boot, new RegExp(`light: '${THEME_COLORS.light}'`));
  assert.match(boot, new RegExp(`dark: '${THEME_COLORS.dark}'`));
  // A cor clara da barra do navegador é a mesma do HTML, e a escura é a do fundo escuro.
  assert.match(html, new RegExp(`<meta name="theme-color" content="${THEME_COLORS.light}">`));
  assert.equal(cssVar(darkRoot, '--page'), THEME_COLORS.dark);
});

test('carrega o script de abertura no head, antes do CSS e sem adiar, para não piscar claro', () => {
  const head = html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? '';
  const bootTag = head.match(/<script[^>]*src="\.\/src\/theme-boot\.js"[^>]*><\/script>/)?.[0];
  assert.ok(bootTag, 'script no head');
  assert.doesNotMatch(bootTag, /\b(defer|async|type="module")\b/);
  assert.ok(head.indexOf(bootTag) < head.indexOf('href="./styles.css"'), 'antes do CSS');
  // O servidor local entrega os dois arquivos do tema.
  assert.match(server, /'\/src\/theme-boot\.js'/);
  assert.match(server, /'\/src\/theme\.mjs'/);
});

test('oferece um botão acessível de lua e sol na barra de navegação', () => {
  const sidebar = html.match(/<aside class="sidebar"[\s\S]*?<\/aside>/)?.[0] ?? '';
  const button = sidebar.match(/<button id="theme-toggle"[\s\S]*?<\/button>/)?.[0] ?? '';
  assert.match(button, /type="button"/);
  assert.match(button, /aria-pressed="false"/);
  assert.match(button, /aria-label="Modo noturno"/);
  // Os ícones são decorativos; quem lê a tela ouve o rótulo e o estado.
  assert.equal((button.match(/<svg[^>]*aria-hidden="true"/g) ?? []).length, 2);
  // O app sincroniza o botão antes de registrar os demais eventos.
  assert.match(app, /initializeTheme\(\);\s*(?:\w+\(\);\s*)*bindEvents\(\);/);
  assert.match(app, /setAttribute\('aria-pressed', String\(dark\)\)/);
});

test('define o tema escuro com controles nativos escuros e textos legíveis', () => {
  assert.match(darkRoot, /color-scheme:\s*dark;/);
  const paper = cssVar(darkRoot, '--paper');
  const page = cssVar(darkRoot, '--page');
  // Pares principais de texto e fundo: mínimo 4,5 (WCAG AA para texto normal).
  const pairs = [
    ['texto sobre cartão', cssVar(darkRoot, '--ink'), paper],
    ['texto sobre fundo', cssVar(darkRoot, '--ink'), page],
    ['texto secundário', cssVar(darkRoot, '--muted'), paper],
    ['texto apagado', cssVar(darkRoot, '--night-faint'), paper],
    ['texto do versículo', cssVar(darkRoot, '--night-text'), paper],
    ['link verde', cssVar(darkRoot, '--green'), paper],
    ['botão principal', cssVar(darkRoot, '--night-on-fill'), cssVar(darkRoot, '--night-fill')],
    ['botão principal (hover)', cssVar(darkRoot, '--night-on-fill'), cssVar(darkRoot, '--night-fill-hover')],
    ['caixa de oração', cssVar(darkRoot, '--night-warm-ink'), cssVar(darkRoot, '--night-warm-bg')],
    ['remover/excluir', cssVar(darkRoot, '--rose'), paper],
  ];
  for (const [label, text, background] of pairs) {
    assert.ok(contrast(text, background) >= 4.5, `${label}: ${contrast(text, background).toFixed(2)}`);
  }
});

test('dá a cada emoção uma paleta escura própria e legível', () => {
  for (const emotion of emotions) {
    const block = styles.match(new RegExp(`:root\\[data-theme="dark"\\] \\[data-emotion="${emotion.id}"\\]\\s*\\{([^}]*)\\}`))?.[1];
    assert.ok(block, `paleta escura de ${emotion.id}`);
    const ratio = contrast(cssVar(block, '--mood-ink'), cssVar(block, '--mood-bg'));
    assert.ok(ratio >= 4.5, `${emotion.id}: ${ratio.toFixed(2)}`);
  }
});
