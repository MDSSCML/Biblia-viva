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
  // Abrem os devocionais (e o cartão de cada situação): primeira leva.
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
  // Abrem os devocionais: segunda leva.
  'montanha-na-neblina': ['Montanhas com neblina entre os picos', 'Rosan Harmens', 'CC0', 'https://unsplash.com/photos/TLJImI78VRg', 'ubuntu-budgie'],
  'janela-fechada': ['Janela de madeira fechada numa parede vermelha', 'Marko Tabak', 'CC0', 'https://stocksnap.io/photo/antique-building-TC1VEFJ1O7', 'ubuntu-budgie'],
  'arvore-ao-entardecer': ['Árvore sem folhas diante do céu do entardecer', 'Aabhas Lall', 'CC BY-SA 4.0', 'https://discourse.ubuntubudgie.org/t/ubuntu-budgie-20-04-wallpaper-contest/2753', 'ubuntu-budgie'],
  'enseada': ['Praia numa enseada, com o mar calmo', 'Relja Trdenic', 'CC0', 'https://github.com/UbuntuBudgie/budgie-wallpapers', 'ubuntu-budgie'],
  'barco-no-cais': ['Corrente de um barco preso no cais', 'Alex Klopcic', 'CC0', 'https://stocksnap.io/photo/wood-wooden-RAA02Y0NML', 'ubuntu-budgie'],
  'lago-de-inverno': ['Montanhas com neve refletidas num lago', 'Pitchanok', 'CC0', 'https://skitterphoto.com/photos/8323/trakking', 'ubuntu-budgie'],
  'beira-da-janela': ['Beira de uma janela antiga, com uma pena', 'Jill Heyer', 'CC0', 'https://magdeleine.co/photo-by-jill-heyer-n-252/', 'ubuntu-budgie'],
  'caderno-antigo': ['Caderno antigo escrito à mão, com uma flor seca', 'Phan Minh Cuong An', 'CC0', 'https://magdeleine.co/photo-by-phan-minh-cuong-an-n-1319/', 'ubuntu-budgie'],
  'gota-de-agua': ['Gota caindo na água', 'Rudy van der Veen', 'CC0', 'https://skitterphoto.com/photos/8422/drop-of-water', 'ubuntu-budgie'],
  'banco-na-calcada': ['Banco branco debaixo de uma janela', 'Jacob Vlijm', 'CC0', 'https://github.com/UbuntuBudgie/budgie-wallpapers', 'ubuntu-budgie'],
  'deserto': ['Deserto de terra vermelha com grandes rochas', 'Jasper van der Meij', 'Domínio público', 'https://unsplash.com/photos/eKpO8DlBvo0', 'pop'],
  'rosa-branca': ['Rosa branca aberta, com botões em volta', 'Monika Murren', 'CC0', 'https://magdeleine.co/photo-by-monika-murren-n-1576/', 'ubuntu-budgie'],
  // Ficam atrás da oração: primeira leva.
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
  // Ficam atrás da oração: segunda leva.
  'rochedos': ['Paredão de pedra com neve e mata no outono', 'Benjamin Voros', 'CC0', 'https://unsplash.com/photos/yrwpJwDNSHE', 'elementary'],
  'noite-estrelada': ['Céu estrelado sobre as árvores', 'Adrian Pelletier', 'CC0', 'https://magdeleine.co/photo-by-adrian-pelletier-n-1572/', 'ubuntu-budgie'],
  'lua-cheia': ['Lua cheia no céu azul-escuro', 'Tim McCartney', 'Domínio público', 'https://unsplash.com/photos/9T-ECH-1Tj0', 'pop'],
  'espuma-do-mar': ['Onda chegando na areia, vista de cima', 'Nattu Adnan', 'Licença Unsplash', 'https://unsplash.com/photos/Ai2TRdvI6gM', 'elementary'],
  'via-lactea': ['Via Láctea numa noite limpa', 'Bryant Stiven Salazar Aguirre', 'CC0', 'https://magdeleine.co/photo-by-bryant-stiven-salazar-aguirre-n-1374-2/', 'ubuntu-budgie'],
  'agua-clara': ['Lago de água clara na beira da mata', 'Brodie Vissers', 'CC0', 'https://magdeleine.co/photo-by-brodie-vissers-n-1527/', 'ubuntu-budgie'],
  'samambaias': ['Samambaias verdes na sombra', 'Mykyta Martynenko', 'Licença Unsplash', 'https://unsplash.com/photos/_1UF_3TlKcQ', 'elementary'],
  'rochedo-na-praia': ['Rochedo na praia, com o mar ao fundo', 'Jacob Vlijm', 'CC0', 'https://github.com/UbuntuBudgie/budgie-wallpapers', 'ubuntu-budgie'],
  'flores-do-campo': ['Flores brancas e roxas do campo', 'Birch Landing Home', 'CC0', 'https://magdeleine.co/photo-by-birch-landing-home-n-1593/', 'ubuntu-budgie'],
  'casa-no-lago': ['Casa de pedra na beira do lago, à noite', 'John Badham', 'CC BY-SA 4.0', 'https://github.com/getsolus/artwork', 'solus'],
  'tangerinas': ['Tangerinas maduras no pé', 'Erwan Hesry', 'CC0', 'https://unsplash.com/photos/_omuigahLco', 'ubuntu-budgie'],
  'lago-e-montanhas': ['Lago diante de montanhas com neve', null, 'CC0', 'https://github.com/BuddiesOfBudgie/budgie-backgrounds', 'budgie'],
};
