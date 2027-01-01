// Código QR: transforma um endereço na figura de pontos que a câmera do celular lê. Sem dependências.
//
// Segue a norma ISO/IEC 18004: modo de bytes, correção de erros M (lê com até 15% da figura suja ou rasgada) e versões
// 1 a 6, que guardam endereços de até 106 letras. Quem desenha a figura é o PDF (folhas/pdf.mjs).

/** Por versão: bytes de dados em cada bloco, quantos blocos, bytes de correção por bloco e centro do quadrado menor. */
const VERSOES = [null, [16, 1, 10, 0], [28, 1, 16, 18], [44, 1, 26, 22], [32, 2, 18, 26], [43, 2, 24, 30], [27, 4, 16, 34]];

// Contas do campo de 256 números usado na correção de erros: multiplicar vira somar expoentes.
const POTENCIA = [];
const EXPOENTE = [];
for (let i = 0, x = 1; i < 255; i += 1) {
  POTENCIA[i] = x;
  EXPOENTE[x] = i;
  x <<= 1;
  if (x > 255) x ^= 0x11d;
}
const vezes = (a, b) => (a && b ? POTENCIA[(EXPOENTE[a] + EXPOENTE[b]) % 255] : 0);

/** Bytes de correção (Reed-Solomon) de um bloco de dados. */
function correcao(dados, quantos) {
  let gerador = [1];
  for (let i = 0; i < quantos; i += 1) {
    const maior = Array(gerador.length + 1).fill(0);
    gerador.forEach((fator, j) => {
      maior[j] ^= fator;
      maior[j + 1] ^= vezes(fator, POTENCIA[i]);
    });
    gerador = maior;
  }
  const resto = [...dados, ...Array(quantos).fill(0)];
  for (let i = 0; i < dados.length; i += 1) {
    const fator = resto[i];
    if (fator) gerador.forEach((g, j) => { resto[i + j] ^= vezes(g, fator); });
  }
  return resto.slice(dados.length);
}

/** As oito máscaras da norma: cada uma inverte pontos numa trama, para a figura não ter manchas grandes. */
const MASCARAS = [
  (l, c) => (l + c) % 2 === 0,
  (l) => l % 2 === 0,
  (l, c) => c % 3 === 0,
  (l, c) => (l + c) % 3 === 0,
  (l, c) => (Math.floor(l / 2) + Math.floor(c / 3)) % 2 === 0,
  (l, c) => ((l * c) % 2) + ((l * c) % 3) === 0,
  (l, c) => (((l * c) % 2) + ((l * c) % 3)) % 2 === 0,
  (l, c) => (((l + c) % 2) + ((l * c) % 3)) % 2 === 0,
];

/** Nota de uma figura pronta, pelas quatro regras da norma: quanto menor, mais fácil para a câmera. */
function nota(figura) {
  const n = figura.length;
  let total = 0;
  let escuros = 0;
  for (const fila of [...figura, ...figura.map((_, c) => figura.map((linha) => linha[c]))]) {
    let seguidos = 1;
    for (let i = 1; i <= n; i += 1) {
      if (i < n && fila[i] === fila[i - 1]) {
        seguidos += 1;
        continue;
      }
      if (seguidos >= 5) total += seguidos - 2;
      seguidos = 1;
    }
    const texto = fila.join('');
    for (let i = 0; i + 11 <= n; i += 1) if (['10111010000', '00001011101'].includes(texto.slice(i, i + 11))) total += 40;
  }
  for (let l = 0; l < n; l += 1) {
    for (let c = 0; c < n; c += 1) {
      escuros += figura[l][c];
      if (l && c && figura[l][c] === figura[l - 1][c] && figura[l][c] === figura[l][c - 1] && figura[l][c] === figura[l - 1][c - 1]) total += 3;
    }
  }
  return total + Math.floor(Math.abs((escuros / (n * n)) * 100 - 50) / 5) * 10;
}

/**
 * Figura de um código QR.
 * @param {string} texto Endereço.
 * @returns {Array<Array<0|1>>} Linhas de pontos; 1 = escuro. A margem branca em volta fica por conta de quem desenha.
 */
export function codigoQr(texto) {
  const bytes = [...new TextEncoder().encode(texto)];
  const versao = VERSOES.findIndex((v) => v && v[0] * v[1] - 2 >= bytes.length);
  if (versao < 0) throw new Error(`Endereço comprido demais para o código QR: ${texto}`);
  const [porBloco, blocos, deCorrecao, centro] = VERSOES[versao];
  const n = 17 + versao * 4;
  const emBits = (numero) => numero.toString(2).padStart(8, '0');

  // Dados: o modo (0100 = bytes), o tamanho, o texto, o fim e o enchimento até completar a versão.
  let bits = `0100${emBits(bytes.length)}${bytes.map(emBits).join('')}`;
  bits += '0'.repeat(Math.min(4, porBloco * blocos * 8 - bits.length));
  bits += '0'.repeat((8 - (bits.length % 8)) % 8);
  const dados = bits.match(/.{8}/g).map((oito) => parseInt(oito, 2));
  for (let i = 0; dados.length < porBloco * blocos; i += 1) dados.push(i % 2 ? 0x11 : 0xec);

  // Os blocos vão intercalados: um estrago num canto tira um pouco de cada um, e não um bloco inteiro.
  const partes = Array.from({ length: blocos }, (_, i) => dados.slice(i * porBloco, (i + 1) * porBloco));
  const deReserva = partes.map((parte) => correcao(parte, deCorrecao));
  const fila = [];
  for (let i = 0; i < porBloco; i += 1) partes.forEach((parte) => fila.push(parte[i]));
  for (let i = 0; i < deCorrecao; i += 1) deReserva.forEach((parte) => fila.push(parte[i]));
  const todos = fila.map(emBits).join('');

  // Partes fixas: os três cantos, o quadrado menor, as linhas de contagem, o ponto escuro e o lugar do formato.
  const base = Array.from({ length: n }, () => Array(n).fill(null));
  const quadro = (l0, c0, lado) => {
    for (let l = -1; l <= lado; l += 1) {
      for (let c = -1; c <= lado; c += 1) {
        if (l0 + l < 0 || c0 + c < 0 || l0 + l >= n || c0 + c >= n) continue;
        const dentro = l >= 0 && c >= 0 && l < lado && c < lado;
        // Só os três cantos grandes têm moldura branca por fora.
        if (!dentro && lado === 5) continue;
        base[l0 + l][c0 + c] = dentro && Math.min(l, c, lado - 1 - l, lado - 1 - c) !== 1 ? 1 : 0;
      }
    }
  };
  quadro(0, 0, 7);
  quadro(0, n - 7, 7);
  quadro(n - 7, 0, 7);
  if (centro) quadro(centro - 2, centro - 2, 5);
  for (let i = 8; i < n - 8; i += 1) {
    base[6][i] ??= i % 2 ? 0 : 1;
    base[i][6] ??= i % 2 ? 0 : 1;
  }
  for (let i = 0; i < 9; i += 1) {
    base[8][i] ??= 0;
    base[i][8] ??= 0;
    if (i < 8) {
      base[8][n - 1 - i] ??= 0;
      base[n - 1 - i][8] ??= 0;
    }
  }
  base[n - 8][8] = 1;

  // Os dados sobem e descem em colunas de dois pontos, da direita para a esquerda.
  const livres = [];
  for (let c = n - 1, sobe = true; c > 0; c -= 2, sobe = !sobe) {
    if (c === 6) c -= 1;
    for (let i = 0; i < n; i += 1) {
      const l = sobe ? n - 1 - i : i;
      for (const coluna of [c, c - 1]) if (base[l][coluna] === null) livres.push([l, coluna]);
    }
  }

  let melhor = null;
  MASCARAS.forEach((mascara, qual) => {
    const figura = base.map((linha) => [...linha]);
    livres.forEach(([l, c], i) => { figura[l][c] = Number(todos[i] ?? 0) ^ (mascara(l, c) ? 1 : 0); });
    // Formato: a correção M (00) e a máscara, com a proteção própria da norma, escritos duas vezes.
    let resto = qual << 10;
    for (let i = 4; i >= 0; i -= 1) if (resto & (1 << (i + 10))) resto ^= 0x537 << i;
    const formato = ((qual << 10) | resto) ^ 0x5412;
    for (let i = 0; i < 15; i += 1) {
      const bit = (formato >> i) & 1;
      if (i < 6) figura[i][8] = bit;
      else if (i < 8) figura[i + 1][8] = bit;
      else figura[n - 15 + i][8] = bit;
      if (i < 8) figura[8][n - 1 - i] = bit;
      else if (i === 8) figura[8][7] = bit;
      else figura[8][14 - i] = bit;
    }
    const valor = nota(figura);
    if (!melhor || valor < melhor.valor) melhor = { valor, figura };
  });
  return melhor.figura;
}
