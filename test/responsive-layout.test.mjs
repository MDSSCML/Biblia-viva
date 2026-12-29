import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/**
 * Extrai uma regra CSS balanceando chaves para validar os contratos responsivos.
 * @param {string} source Folha de estilos.
 * @param {string} marker Início da regra ou media query.
 * @returns {string} Conteúdo da regra, incluindo suas regras internas.
 */
function extractCssBlock(source, marker) {
  const markerIndex = source.indexOf(marker);
  assert.notEqual(markerIndex, -1, `regra CSS encontrada: ${marker}`);
  const openIndex = source.indexOf('{', markerIndex);
  let depth = 0;
  for (let index = openIndex; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(openIndex + 1, index);
  }
  assert.fail(`regra CSS fechada: ${marker}`);
}

test('oferece compartilhamento do site com foto de prévia pública', () => {
  // Confere o endereço compartilhado e a imagem lida pelos aplicativos de mensagens.
  const site = 'https://mdsscml.github.io/Biblia-viva/';
  assert.match(html, new RegExp(`<meta property="og:url" content="${site}">`));
  assert.match(html, new RegExp(`<meta property="og:image" content="${site}assets/paisagem-diaria.jpg">`));
  assert.match(html, /<meta property="og:title" content="Bíblia Viva[^"]*">/);
  assert.match(html, /<meta property="og:description" content="[^"]+">/);
  const aside = html.match(/<aside\b[\s\S]*?<\/aside>/);
  assert.ok(aside);
  const link = aside[0].match(/<a\b[^>]*href="(https:\/\/wa\.me\/\?text=[^"]+)"[^>]*>[\s\S]*?Compartilhar Bíblia[\s\S]*?<\/a>/);
  assert.ok(link);
  assert.ok(new URL(link[1]).searchParams.get('text').includes(site));
  assert.equal((html.match(/https:\/\/wa\.me\/\?text=/g) ?? []).length, 1);
});

test('organiza o estudo em blocos visuais e adapta os cartões para celular', () => {
  // Confere que avisos, passagem, consentimento e resultado ficam agrupados separadamente.
  const studyDialog = html.match(/<dialog id="study-dialog"[\s\S]*?<\/dialog>/);
  assert.ok(studyDialog);
  for (const section of ['study-info-grid', 'study-passage-card', 'study-consent-card']) {
    assert.match(studyDialog[0], new RegExp(`class="[^"]*${section}`));
  }
  assert.match(studyDialog[0], /id="study-result"[^>]*role="region"/);
  assert.match(studyDialog[0], /id="study-consent" type="checkbox"/);

  const dialog = extractCssBlock(styles, '.study-dialog {');
  const infoGrid = extractCssBlock(styles, '.study-info-grid {');
  const result = extractCssBlock(styles, '.study-result {');
  const compact = extractCssBlock(styles, '@media (max-width: 560px)');
  assert.match(dialog, /width:\s*min\(760px,/);
  assert.match(infoGrid, /grid-template-columns:\s*repeat\(2,/);
  assert.match(result, /line-height:\s*1\.8;/);
  assert.match(compact, /\.study-info-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s);
});

test('exibe cada seção do estudo em um cartão legível sem interpretar HTML da resposta', () => {
  // Confere títulos visíveis e inserção segura do texto devolvido pela IA.
  assert.match(app, /function renderStudyResult\(study\)/);
  assert.match(app, /sectionTitle\.textContent = section\.title/);
  assert.match(app, /subsectionTitle\.textContent = subsection\.title/);
  assert.match(app, /paragraph\.textContent = paragraphText/);
  assert.doesNotMatch(app, /studyResult\.innerHTML/);

  const result = extractCssBlock(styles, '.study-result {');
  const card = extractCssBlock(styles, '.study-section-card {');
  const title = extractCssBlock(styles, '.study-section-heading h4 {');
  const subsection = extractCssBlock(styles, '.study-subsection {');
  const compact = extractCssBlock(styles, '@media (max-width: 560px)');
  assert.match(result, /display:\s*grid;/);
  assert.match(card, /border-radius:\s*12px;/);
  assert.match(title, /font-family:\s*Georgia/);
  assert.match(subsection, /border-top:\s*1px solid/);
  assert.match(compact, /\.study-section-card\s*\{[^}]*padding:\s*16px;/s);
});

test('mantém a lateral rolável e a navegação móvel em uma faixa acessível', () => {
  // Confere os contratos que evitam conteúdo inacessível em janelas baixas e estreitas.
  const sidebar = extractCssBlock(styles, '.sidebar {');
  const mobile = extractCssBlock(styles, '@media (max-width: 720px)');
  const mobileSidebar = extractCssBlock(mobile, '.sidebar {');
  const mobileNav = extractCssBlock(mobile, '.primary-nav {');
  assert.match(sidebar, /overflow-y:\s*auto;/);
  assert.match(mobileSidebar, /overflow:\s*visible;/);
  assert.match(mobileNav, /display:\s*flex;/);
  assert.match(mobileNav, /overflow-x:\s*auto;/);
  assert.doesNotMatch(mobileNav, /grid-template-columns/);
});

test('reorganiza seletores em telas estreitas e mantém busca e diálogos utilizáveis', () => {
  // Confere foco visível, quebra dos seletores e rolagem interna dos diálogos.
  const compact = extractCssBlock(styles, '@media (max-width: 420px)');
  const mobile = extractCssBlock(styles, '@media (max-width: 720px)');
  const dialog = extractCssBlock(styles, '.note-dialog {');
  const searchButton = extractCssBlock(mobile, '.search-form button {');
  assert.match(styles, /\.search-form:focus-within\s*\{[^}]*outline:/s);
  assert.match(compact, /\.reader-toolbar\s*\{[^}]*display:\s*grid;/s);
  assert.match(searchButton, /min-height:\s*44px;/);
  assert.match(dialog, /max-height:\s*calc\(100vh\s*-/);
  assert.match(dialog, /overflow-y:\s*auto;/);
  assert.match(styles, /max-height:\s*calc\(100dvh\s*-/);
});

test('coloca ações do versículo abaixo do texto entre 421 e 520 pixels', () => {
  // Mantém a coluna do texto livre nessa faixa sem alterar o layout em telas maiores.
  const mediumMobile = extractCssBlock(styles, '@media (min-width: 421px) and (max-width: 520px)');
  const verseRow = extractCssBlock(mediumMobile, '.verse-row {');
  const verseActions = extractCssBlock(mediumMobile, '.verse-actions {');
  const mobile = extractCssBlock(styles, '@media (max-width: 720px)');
  const regularVerseRow = extractCssBlock(mobile, '.verse-row {');
  assert.match(verseRow, /grid-template-columns:\s*24px\s+minmax\(0,\s*1fr\);/);
  assert.match(verseActions, /grid-column:\s*2;/);
  assert.match(verseActions, /justify-self:\s*start;/);
  assert.match(regularVerseRow, /grid-template-columns:\s*24px\s+minmax\(0,\s*1fr\)\s+auto;/);
});

test('alinha as ações dos favoritos à direita inclusive em telas estreitas', () => {
  // Mantém a quebra dos botões sem trocar o alinhamento no celular.
  const actions = extractCssBlock(styles, '.saved-actions {');
  const compact = extractCssBlock(styles, '@media (max-width: 420px)');
  assert.match(actions, /justify-content:\s*flex-end;/);
  assert.match(actions, /flex-wrap:\s*wrap;/);
  assert.doesNotMatch(compact, /\.saved-actions\s*\{[^}]*justify-content:\s*flex-start;/s);
});

test('respeita o movimento reduzido ao rolar até passagens e temas', () => {
  // O modo automático consulta a rolagem CSS, que fica suave só sem redução de movimento.
  assert.match(styles, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\s*\{\s*scroll-behavior:\s*smooth;/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*scroll-behavior:\s*auto\s*!important;/);
  // 5: passagens, temas, barra do leitor (2) e o cartão "Instalar app" (PWA).
  // 6: inclui a abertura da leitura do plano (topo do leitor).
  // 8: inclui abrir um capítulo pelo mapa da leitura e acompanhar o versículo lido em voz alta.
  // 9: inclui abrir um capítulo pela introdução do livro.
  // 10: inclui o que aparece depois do "Amém" num devocional.
  assert.equal((app.match(/scrollIntoView\(\{ behavior: 'auto'/g) ?? []).length, 10);
  assert.doesNotMatch(app, /scrollIntoView\(\{ behavior: 'smooth'/);
});

test('mantém o cabeçalho do capítulo fixo sem criar uma área de rolagem própria', () => {
  // Confere o posicionamento e a compensação da navegação móvel.
  const card = extractCssBlock(styles, '.reader-card {');
  const heading = extractCssBlock(styles, '.chapter-heading {');
  const mobile = extractCssBlock(styles, '@media (max-width: 720px)');
  const mobileHeading = extractCssBlock(mobile, '.chapter-heading {');
  const mobileVerse = extractCssBlock(mobile, '.verse-row {');
  assert.match(card, /overflow:\s*clip;/);
  assert.match(heading, /position:\s*sticky;/);
  assert.match(heading, /top:\s*0;/);
  assert.match(heading, /background:\s*var\(--paper\);/);
  assert.match(mobileHeading, /top:\s*var\(--sidebar-height,\s*7rem\);/);
  assert.match(mobileVerse, /--sidebar-height/);
  assert.match(mobileVerse, /--chapter-heading-height/);
});
