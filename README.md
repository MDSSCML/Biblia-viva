# Bíblia Viva

Um leitor bíblico web, responsivo e sem dependências de build.

## Iniciar

Abra um terminal nesta pasta e rode:

```powershell
python -m http.server 4173
```

Depois, acesse `http://localhost:4173`. O navegador precisa de internet para carregar livros e capítulos.

## Recursos do MVP

- Navegação pelos livros e capítulos da Bíblia.
- Busca por referência (por exemplo, `João 3:16`) e busca textual em toda a Bíblia, sem diferenciar acentos ou caixa.
- Resultados globais mostram livro, capítulo e versículo; exibem no máximo 50 inicialmente e permitem carregar páginas adicionais. Favoritos e anotações continuam disponíveis em cada resultado.
- Explora 17 temas bíblicos e reúne, sem duplicatas, todos os versos que correspondem às palavras e expressões relacionadas no corpus BPM local; resultados grandes podem ser percorridos em páginas.
- No tema Raiva, a busca reúne palavras relacionadas, como “ira”, “irado” e “fúria”, e diferencia acentos para não confundir “ira” com “irá”; os outros temas mantêm a busca sem diferenciar acentos.
- Gera um cartão PNG com identidade visual, referência e texto integral do versículo, com opção de incluir uma foto JPEG, PNG ou WebP de até 10 MB. O envio da imagem e o compartilhamento de texto são opções separadas: o menu nativo recebe somente o PNG ou somente o texto, nunca os dois juntos.
- Favoritos e anotações salvos no navegador.
- Plano de leitura inicial de sete dias, com progresso local.
- Retoma o último livro e capítulo lidos após recarregar a página.
- Exporta e importa um arquivo JSON com favoritos, anotações, progresso do plano e posição de leitura. A importação valida o arquivo e pede confirmação antes de substituir os dados atuais.

## Texto e privacidade

O texto padrão é a **Bíblia Portuguesa Mundial (BPM)**. A busca textual lê o arquivo USFX local `corpus/por-bpm.usfx.xml`; a origem, licença declarada e identificação exata do arquivo estão em [corpus/README.md](corpus/README.md). O índice inclui somente os livros presentes tanto no corpus como na lista BPM devolvida pela API. A consulta textual é processada localmente e não é enviada pela rede.

O leitor continua usando [bible-api.com](https://bible-api.com/) para obter a lista de livros, carregar capítulos e resolver referências. Esse serviço é externo, requer internet, pode ficar indisponível e limita requisições; consulte sua documentação antes de disponibilizar o app publicamente. Segundo a política publicada pelo serviço, logs técnicos podem incluir IP, horário e referência solicitada, com retenção de até 30 dias. A busca textual não baixa o conteúdo bíblico pela API nem integra outra tradução ou serviço.

Favoritos, anotações, progresso e posição de leitura não são enviados à API: ficam no `localStorage` do navegador em uso. Use **Exportar backup** para baixar uma cópia local; **Importar backup** substitui os dados atuais somente após validação e confirmação. A gravação é feita como uma única substituição local, então uma falha de armazenamento não aplica parcialmente o backup. Guarde o arquivo exportado em local seguro: qualquer pessoa com acesso a ele poderá ler favoritos e anotações. Não há conta nem sincronização.

O cartão de versículo e o recorte opcional da foto são processados localmente no navegador, sem imagens externas. A foto escolhida só entra no PNG e a imagem ou o texto só é enviado quando a pessoa usuária confirma o menu de compartilhamento do dispositivo; também é possível baixar o PNG para anexá-lo manualmente. Favoritos, anotações e demais dados locais não são incluídos.

## Testes

```powershell
node --test test\bible-core.test.mjs
node --check src\app.mjs
node --check src\bible-core.mjs
node --check src\share-card.mjs
```
