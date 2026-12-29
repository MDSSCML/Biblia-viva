/**
 * As fotos do app: de quem é cada uma, com que licença e onde ela está.
 *
 * tools/gerar-devocionais.mjs lê esta lista para montar os créditos (data/devocionais.json e
 * assets/fotos/LEIA-ME.md). Só entra foto livre para usar, mudar e publicar, com a licença conferida no
 * registro do acervo de onde ela veio (o campo "registro").
 *
 * Tamanhos em assets/fotos/:
 * - <nome>.webp: 1200 x 800, para a tela inteira. É baixada quando aparece pela primeira vez.
 * - mini/<nome>.webp: 480 x 320, para os cartões. Vem na instalação e fica no lugar da grande sem internet.
 * - link/<nome>.jpg: 1200 x 630, para a prévia do link enviado (o WhatsApp não mostra WebP em todo celular).
 */

/** Endereço de cada licença. A CC BY-SA pede crédito à vista, com link e o aviso de que a foto foi mudada. */
export const LICENCAS = {
  'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br',
  'Domínio público': null,
  'Licença Unsplash': 'https://unsplash.com/license',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br',
};

/** Acervos de onde as fotos vieram e o arquivo que registra a licença de cada uma. */
export const REGISTROS = {
  'budgie': 'https://github.com/BuddiesOfBudgie/budgie-backgrounds/blob/main/README.md',
  'ubuntu-budgie': 'https://github.com/UbuntuBudgie/budgie-wallpapers/blob/master/debian/copyright',
  'elementary': 'https://github.com/elementary/wallpapers/blob/deb-packaging/debian/copyright',
  'pop': 'https://github.com/pop-os/wallpapers/blob/master/README.md',
  'solus': 'https://github.com/getsolus/artwork/blob/main/Attribution',
};

/** Cada foto: [o que mostra, autor, licença, endereço da foto ou do autor, registro]. */
export const FOTOS = {
  // Abrem os devocionais (e o cartão de cada situação).
  'duna': ['Pessoas subindo uma duna no deserto', null, 'CC0', 'https://github.com/BuddiesOfBudgie/budgie-backgrounds', 'budgie'],
  'mar-agitado': ['Ondas agitadas perto das pedras', 'Ryan McGilchrist', 'CC0', 'https://magdeleine.co/photo-ryan-mcgilchrist-n-897/', 'ubuntu-budgie'],
  'lago-parado': ['Lago parado entre as montanhas', 'Sean Afnan', 'Domínio público', 'https://unsplash.com/@sean82?photo=i17Ln-C-qhE', 'pop'],
  'barcos': ['Dois barcos na praia, com o sol baixo', 'Quangpraha', 'CC0', 'https://pixabay.com/photos/boats-3051610/', 'ubuntu-budgie'],
  'pegadas': ['Pegadas na areia', 'David Emrich', 'Licença Unsplash', 'https://unsplash.com/photos/A9mr3TPoj0k', 'elementary'],
  'areia-e-estrelas': ['Céu com estrelas sobre o deserto', 'Jared Evans', 'Domínio público', 'https://unsplash.com/photos/Wwg1TzCuV9E', 'pop'],
  'estrelas': ['Rastro das estrelas numa noite longa', 'Ahmadreza Sajadi', 'Domínio público', 'https://unsplash.com/photos/55xd_uiUYEE', 'pop'],
  'nilo': ['Barcos a vela no rio Nilo, no Egito', 'Marc Ryckaert', 'CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/User:MJJR', 'solus'],
  'janela': ['Janela de uma casa antiga de madeira', 'Stefan Serena', 'CC0', 'https://magdeleine.co/photo-by-stefan-serena-n-1304/', 'ubuntu-budgie'],
  'estrada': ['Estrada no meio da mata', 'Monika Murren', 'CC0', 'https://magdeleine.co/photo-by-monika-murren-n-1640/', 'ubuntu-budgie'],
  'capim-dourado': ['Capim dourado ao vento', 'Matt Hoffman', 'CC0', 'https://unsplash.com/photos/kmGgAs77k-g', 'ubuntu-budgie'],
  'nao-me-esquecas': ['Flores azuis de não-me-esqueças', null, 'CC0', 'https://github.com/BuddiesOfBudgie/budgie-backgrounds', 'budgie'],
  // Ficam atrás da oração.
  'sol-na-montanha': ['Sol aparecendo atrás da montanha', 'Eberhard Grossgasteiger', 'CC0', 'https://magdeleine.co/photo-by-eberhard-grossgasteiger-n-1228/', 'ubuntu-budgie'],
  'mar-calmo': ['Mar calmo e céu claro', 'Didier Baertschiger', 'CC0', 'https://magdeleine.co/photo-didier-baertschiger-n-577/', 'ubuntu-budgie'],
  'luz-na-mata': ['Raios de sol entre as árvores', 'Eric Li', 'CC0', 'https://unsplash.com/photos/Bkd2eSTq6Nk', 'ubuntu-budgie'],
  'praia': ['Ondas na praia ao entardecer', 'Quino Al', 'CC0', 'https://unsplash.com/photos/3c_akLTXTek', 'ubuntu-budgie'],
  'canion': ['Cânion sob um céu rosado', 'Jad Limcaco', 'Domínio público', 'https://unsplash.com/photos/JEq_2UJoTtg', 'pop'],
  'clareira': ['Luz do sol numa mata escura', 'Annie Spratt', 'CC0', 'https://magdeleine.co/photo-annie-spratt-n-774/', 'ubuntu-budgie'],
  'trapiche': ['Trapiche de madeira ao anoitecer', 'Paul Carmona', 'CC0', 'https://unsplash.com/photos/ces8_Bo7bhQ', 'elementary'],
  'nuvens-no-mar': ['Nuvens baixas sobre a costa', 'Pasquale Vitiello', 'CC0', 'https://magdeleine.co/photo-by-pasquale-vitiello-n-1201/', 'ubuntu-budgie'],
  'campo': ['Campo aberto perto de um lago', 'Peter Thomas', 'Licença Unsplash', 'https://unsplash.com/photos/Dxod5pdRtsk', 'elementary'],
  'vale': ['Vale entre paredões de pedra', 'Aniket Deole', 'Licença Unsplash', 'https://unsplash.com/photos/M6XC789HLe8', 'elementary'],
  'plantacao': ['Plantação verde na encosta', null, 'CC0', 'https://github.com/BuddiesOfBudgie/budgie-backgrounds', 'budgie'],
  'cachoeira': ['Pessoa de braços abertos diante da cachoeira', 'Jared Erondu', 'CC0', 'https://magdeleine.co/photo-by-jared-erondu-n-435/', 'ubuntu-budgie'],
};
