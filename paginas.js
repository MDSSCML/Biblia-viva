// Páginas que o Google lê (livros/, versiculos/, passagens/...): os botões e o "de hoje".
// Tudo aqui é um extra. Sem JavaScript, as páginas continuam completas para ler.
(function () {
  'use strict';

  var hoje = new Date();
  var anoDeHoje = hoje.getFullYear();
  /** Número de um dia, o mesmo cálculo do aviso diário do app (pickDailyVerse, em src/notify.mjs). */
  var contarDias = function (ano, mes, dia) { return Math.floor(Date.UTC(ano, mes, dia) / 86400000); };
  var numeroDoDia = contarDias(anoDeHoje, hoje.getMonth(), hoje.getDate());
  var dois = function (n) { return String(n).padStart(2, '0'); };
  var dataDeHoje = anoDeHoje + '-' + dois(hoje.getMonth() + 1) + '-' + dois(hoje.getDate());
  /** Item da vez numa lista que dá a volta. */
  var daVez = function (lista, numero) { return lista[((numero % lista.length) + lista.length) % lista.length]; };

  /** Copia um texto; nos navegadores antigos, usa a seleção de um campo escondido. */
  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
    return new Promise(function (certo, errado) {
      var campo = document.createElement('textarea');
      campo.value = texto;
      campo.setAttribute('readonly', '');
      campo.style.position = 'fixed';
      campo.style.opacity = '0';
      document.body.append(campo);
      campo.select();
      var deu = document.execCommand('copy');
      campo.remove();
      if (deu) certo(); else errado(new Error('copy'));
    });
  }

  /** Botão de copiar, com a resposta escrita nele mesmo e avisada para leitores de tela. */
  function botaoCopiar(nome, texto) {
    var botao = document.createElement('button');
    var volta;
    botao.type = 'button';
    botao.textContent = nome;
    botao.addEventListener('click', function () {
      copiar(texto()).then(function () { return 'Copiado'; }, function () { return 'Não deu para copiar'; }).then(function (resposta) {
        botao.textContent = resposta;
        avisar(resposta);
        clearTimeout(volta);
        volta = setTimeout(function () { botao.textContent = nome; }, 2200);
      });
    });
    return botao;
  }

  var aviso;
  function avisar(texto) {
    if (!aviso) {
      aviso = document.createElement('p');
      aviso.setAttribute('role', 'status');
      aviso.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
      document.body.append(aviso);
    }
    aviso.textContent = '';
    setTimeout(function () { aviso.textContent = texto; }, 60);
  }

  /** Texto de um versículo para copiar: as palavras e a referência, sem os números. */
  function textoDoVersiculo(bloco) {
    var biblia = bloco.querySelector('.biblia');
    var nome = bloco.querySelector('cite, .margem h2');
    var linhas = biblia.classList.contains('versos')
      ? Array.from(biblia.querySelectorAll('p'), function (p) { return p.textContent.trim().replace(/\s+/g, ' '); }).join('\n')
      : biblia.textContent.trim();
    var titulo = biblia.classList.contains('versos') ? bloco.querySelector('.margem p').textContent : nome.textContent;
    return linhas + '\n' + titulo.trim();
  }

  document.querySelectorAll('.versiculo').forEach(function (bloco) {
    var acoes = bloco.querySelector('.acoes');
    var inteiro = bloco.querySelector('.versos');
    if (acoes) acoes.prepend(botaoCopiar(inteiro ? 'Copiar o texto' : 'Copiar o versículo', function () { return textoDoVersiculo(bloco); }));
  });

  // Página de quem criou: copiar o e-mail, para quem não tem um programa de e-mail no aparelho.
  document.querySelectorAll('[data-copiar]').forEach(function (acoes) {
    var origem = document.getElementById(acoes.dataset.copiar);
    acoes.append(botaoCopiar('Copiar o e-mail', function () { return origem.textContent.trim(); }));
  });

  document.querySelectorAll('[data-imprimir]').forEach(function (acoes) {
    var botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = 'Imprimir esta página';
    botao.addEventListener('click', function () { window.print(); });
    acoes.append(botao);
  });

  /** Cria um elemento com texto (nunca HTML). */
  function elemento(nome, texto, classe) {
    var novo = document.createElement(nome);
    if (texto) novo.textContent = texto;
    if (classe) novo.className = classe;
    return novo;
  }

  var lugar = document.getElementById('hoje');

  /** Versículo do dia: o mesmo do aviso diário do aplicativo. */
  function mostrarVersiculo(lista) {
    var item = daVez(lista, numeroDoDia);
    // Hífen que não quebra a linha: "terça-feira" fica inteira.
    var dia = hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace('-', '\u2011');
    var acoes = elemento('p', '', 'acoes');
    var abrir = elemento('a', 'Ler o capítulo no aplicativo');
    abrir.href = '../?versiculo=' + item[0];
    abrir.rel = 'nofollow';
    acoes.append(botaoCopiar('Copiar o versículo', function () { return item[2] + '\n' + item[1]; }));
    if (navigator.share) {
      var enviar = elemento('button', 'Enviar para alguém');
      enviar.type = 'button';
      enviar.addEventListener('click', function () {
        // Cancelar o envio não é erro.
        navigator.share({ text: item[2] + '\n' + item[1] + '\n\n' + item[4], url: location.origin + location.pathname }).catch(function () {});
      });
      acoes.append(enviar);
    }
    acoes.append(abrir);
    var referencia = elemento('p');
    referencia.append(elemento('cite', item[1]));
    lugar.replaceChildren(elemento('h2', 'Versículo de hoje, ' + dia), elemento('blockquote', item[2], 'biblia'), referencia, elemento('p', item[3] + ' ' + item[4]), acoes);
  }

  /** A lista foi feita no ano passado: refaz com o ano de hoje, pela mesma conta do versículo do dia. */
  function refazerLista(lista) {
    var ano = document.getElementById('ano-da-lista');
    if (!ano || ano.textContent === String(anoDeHoje)) return;
    ano.textContent = String(anoDeHoje);
    var descricao = document.querySelector('meta[name="description"]');
    if (descricao) descricao.content = descricao.content.replace(/\b20\d\d\b/, anoDeHoje);
    document.querySelectorAll('details[data-mes]').forEach(function (mes, indice) {
      var resumo = mes.querySelector('summary');
      var nome = resumo.textContent.split(' ').pop();
      var total = new Date(anoDeHoje, indice + 1, 0).getDate();
      mes.dataset.mes = anoDeHoje + '-' + dois(indice + 1);
      resumo.textContent = 'Ver os ' + total + ' versículos de ' + nome;
      mes.querySelector('ol').replaceChildren.apply(mes.querySelector('ol'), Array.from({ length: total }, function (_, i) {
        var item = daVez(lista, contarDias(anoDeHoje, indice, i + 1));
        var dia = elemento('time', (i ? i + 1 : '1º') + ' de ' + nome);
        var abrir = elemento('a', item[1]);
        var linha = elemento('li');
        var margem = elemento('span', '', 'dia');
        dia.setAttribute('datetime', mes.dataset.mes + '-' + dois(i + 1));
        abrir.href = '../?versiculo=' + item[0];
        abrir.rel = 'nofollow';
        margem.append(dia);
        linha.append(margem, ' ', elemento('span', item[2], 'biblia'), ' ', abrir);
        return linha;
      }));
    });
    abrirMesDeHoje();
  }

  /** Abre o mês de hoje na lista do ano e marca o dia. */
  function abrirMesDeHoje() {
    var mes = document.querySelector('details[data-mes="' + dataDeHoje.slice(0, 7) + '"]');
    var doDia = document.querySelector('time[datetime="' + dataDeHoje + '"]');
    if (mes) mes.open = true;
    if (doDia) doDia.closest('li').classList.add('hoje');
  }

  if (lugar && lugar.dataset.versiculos) {
    fetch(lugar.dataset.versiculos).then(function (resposta) {
      if (!resposta.ok) throw new Error(String(resposta.status));
      return resposta.json();
    }).then(function (lista) {
      mostrarVersiculo(lista);
      refazerLista(lista);
    }).catch(function () {
      // Sem internet ou sem o arquivo: a lista do ano, logo abaixo, continua valendo.
      lugar.remove();
    });
    abrirMesDeHoje();
  }

  /** Lugar de um devocional na lista do momento dele: 0 para o primeiro. */
  function lugarNaLista(item) {
    return Array.prototype.indexOf.call(item.parentNode.children, item);
  }

  /** Devocional sugerido para hoje: um por dia. Passa pelo primeiro de cada momento, depois pelo segundo... */
  if (lugar && 'devocionais' in lugar.dataset) {
    var itens = Array.from(document.querySelectorAll('#devocionais li')).sort(function (a, b) { return lugarNaLista(a) - lugarNaLista(b); });
    if (itens.length) {
      var escolhido = itens[numeroDoDia % itens.length];
      var nome = escolhido.querySelector('a');
      var momento = escolhido.closest('.linha').querySelector('h3');
      var ler = elemento('a', 'Ler agora', 'botao');
      ler.href = nome.href;
      var final = elemento('p');
      final.append(ler);
      var resumo = (momento ? momento.textContent + '. ' : '') + escolhido.querySelector('span').textContent;
      lugar.replaceChildren(elemento('h2', 'Para hoje: ' + nome.textContent), elemento('p', resumo), final);
    }
  }

  /** Nos planos com data, marca o dia de hoje. */
  function marcarHoje() {
    var linhaDeHoje = document.querySelector('.plano time[datetime="' + dataDeHoje + '"]');
    if (linhaDeHoje) linhaDeHoje.closest('li').classList.add('hoje');
  }

  // Virada do ano: cada ano escrito na página diz até quando vale. Passou, folhas/ano.mjs troca o ano na página e nos
  // PDFs, sem ninguém precisar publicar de novo. Sem internet para isso, fica o que já estava escrito.
  var anoVencido = Array.from(document.querySelectorAll('[data-ate]')).some(function (no) { return dataDeHoje > no.dataset.ate; });
  if (anoVencido) import('./folhas/ano.mjs').then(function (ano) { return ano.virarAno(document, dataDeHoje); }).then(marcarHoje, marcarHoje);
  else marcarHoje();
}());
