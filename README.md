# Mural da Princesa Beca

Mural estático em HTML, CSS e JavaScript, com Firebase compat 10.12.2, Firestore, autenticação Google no chat e hospedagem compatível com GitHub Pages. Sem etapa de build.

Esta revisão parte do commit `863aa8dfa5ecbc64ba2a1b026558730300e7d1f5` e preserva os textos pessoais, cores, fontes, personagens, GIFs, músicas e funções existentes. Nenhuma alteração de dados, regras de acesso ou publicação acompanha estes arquivos.

## Arquivos

- `index.html`: documento com idioma, charset, viewport e scripts na ordem original.
- `mural.css` e `refinements.css`: estilos originais e ajustes de acabamento/responsividade.
- `mural.js`: cartões, filtros, respostas, imagens, música atual e contagens.
- `data-services.js`: paginação compartilhada e agregação de contagens.
- `music-date.js`: data da música do dia.
- `chat.js` e `chat.css`: chat privado com autenticação existente.
- `musicas.html`: histórico paginado.
- `assets/`: 22 arquivos extraídos de 40 ocorrências Base64; bytes e animações originais preservados. Caminhos relativos funcionam no subdiretório do GitHub Pages.

## Consultas, filtros e tempo real

O mural busca páginas de 24 mensagens, com `where` para humor, personagem, fixados e intervalo de mês/ano, ordenadas por `createdAt` descendente. O histórico de músicas usa páginas de 10, filtradas por `type == music-history` e ordenadas por `dateISO` descendente. “Carregar mais” faz uma nova consulta com cursor; não apenas revela dados já baixados.

Após obter o limite de uma página do servidor, um listener acompanha o intervalo fixo `(cursor anterior, último documento]`. A primeira página tem a borda recente aberta; a última, quando o fim é conhecido, tem a borda antiga aberta. Assim, uma nova mensagem não expulsa o último cartão de um `limit()` móvel e não cria uma lacuna entre páginas. IDs desduplicam os resultados. `docChanges()` restringe o trabalho aos documentos alterados; o DOM dos demais cartões permanece intacto. Respostas e rascunhos do cartão aberto são preservados.

Trade-offs: há uma leitura inicial para determinar cada cursor e uma assinatura para o intervalo. A primeira página pode entregar até 24 documentos na consulta e novamente até 24 na assinatura. O número de listeners e a memória crescem com as páginas abertas; todos são encerrados ao trocar filtros ou sair da página. Novas mensagens recebidas podem ampliar o intervalo recente durante uma sessão. `createdAt` deve permanecer imutável após a confirmação do timestamp pelo servidor. Não há listener para o histórico ainda não aberto.

Filtros operam no servidor, inclusive em mensagens antigas; não se limitam aos cartões carregados. O filtro mensal usa `AAAA-MM`. Os limites seguem o calendário local do navegador, como as datas do mural original. O relógio do chat continua em America/Sao_Paulo.

## Contagens globais

As contagens usam a API REST oficial `runAggregationQuery` com `COUNT`, sem transferir corpo ou Base64 das mensagens. A chamada usa o ID token do usuário conectado quando existe e continua sujeita às mesmas regras do Firestore. Não usa Admin SDK, credenciais privilegiadas nem regras alternativas. Um documento antigo é consultado com `limit(1)` para descobrir o primeiro mês; essa leitura ainda pode conter mídia legada.

Totais de mensagens, humor, personagem, fixados e cada mês são independentes da página visível. Atualizam na abertura, após alterações recebidas (com debounce de 1,2 s) e a cada 60 s enquanto a página está visível. Não são um snapshot transacional conjunto: mudanças concorrentes podem causar uma diferença temporária entre contadores. Erros são indicados sem apresentar a quantidade carregada como total global. Agregações e listeners têm custos de leitura; histórias com muitos anos geram uma contagem por mês. Para grande escala, preferir agregados mantidos por backend confiável, sem conceder permissão de escrita de contadores a visitantes.

Referência: https://firebase.google.com/docs/firestore/query-data/aggregation-queries

## Configuração pendente antes de publicar

1. Revisar e criar os índices de `firestore.indexes.json` no projeto Firebase existente. O arquivo cobre as sete combinações de igualdade de humor/personagem/fixado com `createdAt DESC`, além do histórico de músicas. O `firebase.json` fornecido configura somente os índices. Com Firebase CLI já autenticado, o comando é `firebase deploy --only firestore:indexes --project muraldabebeca`. **Esse comando não foi executado.** Esperar os índices ficarem prontos antes de publicar o HTML.
2. Confirmar, em homologação ou com contas autorizadas, as consultas e agregações com as regras reais. Não afrouxar regras para resolver erros. As consultas com filtros podem falhar com indicação de índice ausente até a criação dos índices.
3. Validar que as mensagens possuem `createdAt` e que os documentos `music-history` possuem `dateISO` (string ISO ou `null`). O código original já grava esses campos. `orderBy` não inclui documentos em que o campo não existe. Se houver registros antigos sem o campo, fazer auditoria e backup e definir preenchimento não destrutivo antes de ativar a paginação; nenhuma migração foi executada.
4. Validar login Google no domínio autorizado e teste em aparelhos reais com teclado Android/iOS. Publicar pelo fluxo habitual do GitHub Pages somente depois da revisão.

## Imagens e compatibilidade

As imagens estáticas saíram do HTML para recursos cacheáveis; as imagens anexadas continuam compatíveis com `images`, `imageData` e `imageUrl`. Mantidos o lazy loading, o tratamento de GIF pequeno e a compressão de imagens existentes. Novas imagens comprimidas guardam também largura e altura; as antigas usam espaço reservado de proporção 4:3 com `object-fit: contain`.

**Mídia enviada ainda pode ser Base64 dentro do documento Firestore.** Lazy loading não economiza esses bytes na leitura do documento. O fluxo original converte GIFs maiores que 480 KiB pela compressão de imagem e pode perder animação; os GIFs decorativos extraídos e os pequenos uploads são preservados byte a byte.

Separar uploads em Firebase Storage é a próxima otimização possível, mas depende de bucket, regras de acesso adequadas, autenticação para uploads, eventual plano de cobrança e controle de custos. Não se deve abrir o Storage publicamente para manter uploads anônimos. Nenhum bucket, custo, regra ou migração foi criado. O campo `images[].url` já permite manter compatibilidade com mídia externa quando essa configuração existir. Não apagar os campos antigos em uma migração sem backup e verificação dos arquivos.

## Chat e privacidade

Mantida a janela de 100 mensagens e a espera por uma resposta do servidor antes de mostrar mensagens privadas a uma nova sessão. Snapshots de cache não autorizam acesso. Fechar, sair ou trocar de conta encerra a assinatura e limpa a interface e o mapa de nós. Respostas assíncronas de uma sessão anterior não alteram o texto da sessão atual.

Os nós são identificados por ID. Mudanças apenas de metadados não recriam a conversa. Envio pendente, confirmação e falha são explícitos; falhas preservam o texto. A rolagem só acompanha novas mensagens quando a pessoa já está perto do final. Não foi adicionada persistência de mensagens privadas.

## Validação

Os testes fornecidos usam Edge headless/Playwright e um Firestore simulado, sem leitura ou escrita de dados de produção. Foram exercitados 320, 375, 390, 768, 1024 e 1440 px, textos longos, filtros, mês/ano, paginação, novas mensagens, cartões abertos, respostas, imagens, erros, chat e histórico. Viewport reduzido simula espaço do teclado, mas não substitui aparelho real.

As capturas de comparação bloqueiam serviços externos e usam fontes de fallback; URLs das três famílias de fontes originais foram preservadas. O benchmark compara condições locais equivalentes com gzip, cache desativado, rede limitada e dados sintéticos. Não representa Core Web Vitals nem latência do Firebase em produção. Consulte o relatório e JSON de evidências entregues com esta revisão.

Para executar os testes locais: `npm install` e `npm test` na pasta do projeto. É necessário Microsoft Edge instalado (os testes usam o canal `msedge`). As dependências são apenas de desenvolvimento; o site não precisa de npm ou build para funcionar. Artefatos gerados ficam em `tests/artifacts/`.
