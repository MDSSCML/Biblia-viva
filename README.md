# Bíblia Viva

Um leitor bíblico web, responsivo e sem dependências de build.

## Iniciar

Abra um terminal nesta pasta e rode:

```powershell
python -m http.server 4173
```

Depois, acesse `http://localhost:4173`. O navegador precisa de internet para carregar livros e capítulos.

## Recursos do MVP

- Navegação pelos livros e capítulos da Bíblia, com identificação do capítulo visível durante a leitura.
- Cartão de versículo do dia com foto de paisagem, data e hora locais e seleção aleatória do corpus BPM local, sem repetição enquanto o histórico permanecer disponível; permite abrir o capítulo, favoritar e compartilhar. O compartilhamento diário inclui o título, a data e a hora locais de abertura no texto e em destaque no PNG.
- Busca por referência (por exemplo, `João 3:16`) e busca textual em toda a Bíblia, sem diferenciar acentos ou caixa.
- Resultados globais mostram livro, capítulo e versículo; exibem no máximo 50 inicialmente e permitem carregar páginas adicionais. Favoritos e anotações continuam disponíveis em cada resultado.
- Explora 17 temas bíblicos e reúne, sem duplicatas, todos os versos que correspondem às palavras e expressões relacionadas no corpus BPM local; resultados grandes podem ser percorridos em páginas.
- No tema Raiva, a busca reúne palavras relacionadas, como “ira”, “irado” e “fúria”, e diferencia acentos para não confundir “ira” com “irá”; os outros temas mantêm a busca sem diferenciar acentos.
- Gera um cartão PNG com identidade visual, referência e texto integral do versículo, com opção de incluir uma foto JPEG, PNG ou WebP de até 10 MB. O envio da imagem e o compartilhamento de texto são opções separadas: o menu nativo recebe somente o PNG ou somente o texto, nunca os dois juntos.
- Favoritos e anotações salvos no navegador.
- Plano de leitura inicial de sete dias, com progresso local.
- Retoma o último livro e capítulo lidos após recarregar a página.
- Exporta e importa um arquivo JSON com favoritos, anotações, progresso do plano e posição de leitura. A importação valida o arquivo e pede confirmação antes de substituir os dados atuais.
- Interface responsiva para celulares, tablets e desktops, com navegação móvel rolável, foco visível, controles acessíveis ao toque e diálogos adaptados a telas baixas.

## Texto e privacidade

O texto padrão é a **Bíblia Portuguesa Mundial (BPM)**. A busca textual lê o arquivo USFX local `corpus/por-bpm.usfx.xml`; a origem, licença declarada e identificação exata do arquivo estão em [corpus/README.md](corpus/README.md). O índice inclui somente os livros presentes tanto no corpus como na lista BPM devolvida pela API. A consulta textual é processada localmente e não é enviada pela rede.

O leitor continua usando [bible-api.com](https://bible-api.com/) para obter a lista de livros, carregar capítulos e resolver referências. Esse serviço é externo, requer internet, pode ficar indisponível e limita requisições; consulte sua documentação antes de disponibilizar o app publicamente. Segundo a política publicada pelo serviço, logs técnicos podem incluir IP, horário e referência solicitada, com retenção de até 30 dias. A busca textual não baixa o conteúdo bíblico pela API nem integra outra tradução ou serviço.

O cartão diário usa todos os livros e versículos disponíveis no arquivo BPM local, sem consultar a API para sorteá-los. A primeira seleção conserva a passagem exibida na data da atualização e considera usadas as 12 referências do ciclo anterior. Uma ordem embaralhada compacta fica no `localStorage`: a mesma data local mantém a passagem; ao retornar em outra data, avança uma posição, mesmo que vários dias tenham passado. Ao esgotar o acervo, o cartão avisa e não reinicia automaticamente. O botão de leitura depende da API e pode não abrir livros do corpus que ela não disponibiliza.

A proteção entre abas exige navegador com Web Locks e contexto seguro (por exemplo, HTTPS ou localhost). Se o armazenamento falhar, o relógio retroceder ou o estado salvo for incompatível ou estiver corrompido, o cartão informa o erro em vez de prometer ausência de repetição. Limpar os dados do site, usar outro navegador/dispositivo ou restaurar um estado antigo perde o histórico e pode causar repetições; o backup de favoritos e anotações **não inclui** esse histórico. Depois de apagado, o histórico não pode ser recuperado nem distinguido de uma primeira utilização.

Favoritos, anotações, progresso e posição de leitura não são enviados à API: ficam no `localStorage` do navegador em uso. Use **Exportar backup** para baixar uma cópia local; **Importar backup** substitui os dados atuais somente após validação e confirmação. A gravação é feita como uma única substituição local, então uma falha de armazenamento não aplica parcialmente o backup. Guarde o arquivo exportado em local seguro: qualquer pessoa com acesso a ele poderá ler favoritos e anotações. Não há conta nem sincronização.

O cartão diário usa uma fotografia local de Denali, de Tim Rains / National Park Service, disponibilizada em [domínio público](https://npgallery.nps.gov/AssetDetail/2C5A97C9-1DD8-B71C-0762857084D025D1). A imagem não precisa ser baixada durante o uso do aplicativo.

O cartão de versículo e o recorte opcional da foto são processados localmente no navegador, sem imagens externas. A foto escolhida só entra no PNG e a imagem ou o texto só é enviado quando a pessoa usuária confirma o menu de compartilhamento do dispositivo; também é possível baixar o PNG para anexá-lo manualmente. Favoritos, anotações e demais dados locais não são incluídos.

## Testes

```powershell
node --test test\*.test.mjs
node --check src\app.mjs
node --check src\bible-core.mjs
node --check src\share-card.mjs
node --check test\responsive-layout.test.mjs
```
