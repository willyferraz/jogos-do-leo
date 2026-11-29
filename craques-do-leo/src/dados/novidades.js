// Novidades de cada versão (aparecem no jogo em "Sobre > Novidades").
// A 0.9 foi a primeira versão oficial. A mais nova fica em cima.
// Para uma versão nova: acrescente um item no começo da lista e mude a versão no package.json.
export const NOVIDADES = [
  {
    versao: '1.0.9',
    data: '29 de novembro de 2026',
    itens: [
      '🥅 Novo modo "Só pênaltis": monte os times e vá direto para a disputa de pênaltis, sem jogar a partida (não conta nas estatísticas).',
    ],
  },
  {
    versao: '1.0.8',
    data: '29 de novembro de 2026',
    itens: [
      '🧤 Luvinha ao lado da bolinha de quem está no gol.',
      '⚽ Pênaltis com mais jeitos de bater: 5 cantos do gol, 6 jeitos de mandar pra fora e o gol de cavadinha!',
      '🔄 O botão "Ver time" ficou em pé, ao lado do campinho, sem tampar nenhum jogador.',
      '🏷️ As etiquetas +2, +4 procuram o lugar mais livre em volta da foto.',
    ],
  },
  {
    versao: '1.0.7',
    data: '29 de novembro de 2026',
    itens: [
      '😂 Muito mais motivos para o craque estar animado ou desanimado: 40 de cada, alguns bem engraçados (tropeçou num calango!).',
      '🔄 Reservas com um jogador de cada posição (sempre com goleiro reserva).',
      '📊 Placar com a posse de bola embaixo do nome de cada time, e chutes mostrados em barras coloridas.',
      '🎯 Avisos de início, intervalo e fim aparecem no meio do campo.',
      '🎨 Cores dos times escolhidas para aparecer bem no fundo do jogo (saíram as escuras e os verdes).',
      '⭐ Frase explicando "Atuais" e "Legends" na escolha dos times.',
      '🗺️ Legenda com cores no quadro "Força dos times".',
      '📶 Barra de progresso ao carregar as fotos, e o jogo abre sem internet.',
    ],
  },
  {
    versao: '1.0.6',
    data: '29 de novembro de 2026',
    itens: [
      '⚡ Tela inicial mais simples e rápida, sem as fotos de enfeite. As fotos dos craques ficaram 10 vezes mais leves e só carregam quando precisa.',
      '🔄 O jogo não recarrega mais sozinho na tela inicial; a versão nova aparece na próxima vez que abrir.',
      '📖 Texto do "Sobre o jogo" atualizado: como o Léo, o papai e o Claude fizeram o jogo juntos.',
    ],
  },
  {
    versao: '1.0.5',
    data: '29 de novembro de 2026',
    itens: [
      '📜 As Novidades ganharam rolagem: dá para arrastar com o dedo ou usar a barrinha do lado.',
      '🔁 No fim do jogo, "Escolher novos times" leva para "Quem vai jogar?", com os mesmos nomes e cores.',
    ],
  },
  {
    versao: '1.0.4',
    data: '29 de novembro de 2026',
    itens: [
      '🏠 Botão "Início" na tela "Quem vai jogar?": dá para voltar à tela inicial (estatísticas, conta) sem perder os nomes e as cores.',
      '🛠️ Tela de administrador para acompanhar quantas partidas cada conta jogou.',
    ],
  },
  {
    versao: '1.0.3',
    data: '28 de novembro de 2026',
    itens: [
      '📋 As 8 instruções agora são uma escolha só: o time segue uma de cada vez, sem misturar ataque e defesa.',
      '🎨 Botões das táticas com desenhos novos, com sombra, brilho e volume.',
    ],
  },
  {
    versao: '1.0.2',
    data: '28 de novembro de 2026',
    itens: [
      '📋 Táticas novas: agora são 8. Chegaram Contra-ataque, Trabalhar a bola, Pressão na saída e Marcação por zona.',
      '⭐ Os craques (os melhores de cada posição) fazem diferença em algumas táticas.',
      '📊 Estatísticas com mais listas: minutos por gol, gols sofridos por jogo, cartões por jogo e muito mais.',
      '✅ Selo de parabéns na tela inicial para quem entrou com a conta Google.',
      '🖼️ Fotos novas de 40 lendas, com o rosto inteiro.',
      '📈 Os sinais + e − da conversa do treinador acompanham o jogador.',
      '🏁 Tela final arrumada, com o botão "Números do jogo".',
    ],
  },
  {
    versao: '1.0.1',
    data: '28 de novembro de 2026',
    itens: [
      '🔑 Login com o botão oficial do Google, dentro do próprio jogo: agora funciona também no app instalado no tablet.',
      '🧤 O goleiro usa o anel da cor do time, igual aos outros jogadores.',
    ],
  },
  {
    versao: '1.0.0',
    data: '28 de novembro de 2026',
    itens: [
      '🏆 Estatísticas! Entre com a conta Google e cada jogo terminado conta nos rankings: goleiros, artilheiros, assistências, mais escalados por posição e cartões.',
      '🙋 Dá para jogar sem entrar também, só que esses jogos não contam nas estatísticas.',
      '🟨 Cartão amarelo deixa o craque desanimado; 🟥 no vermelho, os companheiros do mesmo setor sentem o desfalque.',
      '🧱 Defesa furada (só 1 zagueiro, sem laterais...) agora leva muito mais gols, e aparece um aviso na hora de montar.',
      '↕️ Pontas mais à frente ajudam mais no ataque; mais recuadas, ajudam mais no meio. Quem manda no meio cria mais jogadas.',
      '🖼️ Todas as lendas com foto, e as bolinhas do campo com borda preta e anel da cor do time mais grosso.',
      '😃 A carinha da motivação só aparece na pausa, e as frases dizem se o craque está animado ou desanimado e por quê.',
      '🚑 Aviso para trocar o machucado antes de voltar ao jogo, e os nomes e cores dos times ficam guardados.',
    ],
  },
  {
    versao: '0.9.8',
    data: '28 de novembro de 2026',
    itens: [
      '😃 Motivação para o jogo: quando a partida começa, cada craque aparece motivado (+2), normal ou desanimado (−2).',
      '⚔️ Rivalidades contam: clássicos, seleções rivais, duelos famosos e reencontro com o ex-clube deixam o craque motivado.',
      '😞 Jogar fora da posição ou ter muitas lesões deixa o craque mais desanimado. Dá para resolver com substituições!',
    ],
  },
  {
    versao: '0.9.7',
    data: '28 de novembro de 2026',
    itens: [
      '🔁 Regra nova das substituições: até 5 trocas em no máximo 3 paradas (no intervalo não conta).',
      '📋 Várias trocas ao mesmo tempo aparecem num quadro só, com quem sai e quem entra.',
      '🏠 Botão Início nas telas de escalação, para voltar e escolher de novo Atuais ou Legends.',
      '🏳️ Botão Abandonar na pausa da partida.',
      '🎲 Aleatório de cada time: completa só o time da vez, até no meio da escolha.',
      '↩️ Botão "Desfazer último jogador" com o nome certinho.',
    ],
  },
  {
    versao: '0.9.6',
    data: '28 de novembro de 2026',
    itens: [
      '🏆 Modo Legends: 210 lendas que jogaram entre 1991 e 2020, com muitos craques da Seleção Brasileira.',
      '⭐ Em "Quem vai jogar?" cada time escolhe: Atuais ou Legends. Dá para jogar Atuais contra Legends!',
      '🌎 Entrosamento das lendas pela seleção só vale se jogaram juntas na mesma época.',
      '⚖️ Notas pensadas para Atuais e Legends ficarem equilibrados (testado em milhares de jogos simulados).',
    ],
  },
  {
    versao: '0.9.5',
    data: '28 de novembro de 2026',
    itens: [
      '🔁 Alerta de substituição: "sai" e "entra", com a foto e o nome dos dois.',
      '🥅 Pênalti no meio do jogo aparece na tela grande do gol, igual à disputa de pênaltis.',
      '👟 Marca de assistência nova: chuteira dourada, e vermelha com 3 assistências ou mais.',
      '📐 Botão Posicionamento e legenda da Força dos times sem nada por cima do campo.',
      '📲 No tablet, a versão nova aparece sozinha ao abrir o jogo.',
      '🔇 O som para quando a tela do tablet bloqueia ou o jogo vai para segundo plano.',
      '📋 Resumo final bem mais completo: grandes defesas, quase gols, conversas do treinador e quem ficou motivado ou abalado.',
      '🎶 Três músicas para as telas de escolha: calma, média e animada, todas no mesmo volume (na engrenagem ⚙️).',
    ],
  },
  {
    versao: '0.9.4',
    data: '28 de novembro de 2026',
    itens: [
      '🎵 Sons: música suave nas telas de escolha, torcida durante o jogo, apito do juiz e o grito de gol da arquibancada.',
      '⚙️ Engrenagem no canto da tela: liga e desliga o som e muda o volume.',
      '📰 Tela de Novidades: mostra o que mudou em cada versão (é esta aqui!).',
      '💬 "Sobre o jogo" conta como a ideia nasceu: as escalações do Léo e do papai.',
      '🔁 Com os times prontos, cada um pode trocar 1 craque: toque 2 vezes nele no campo grande.',
      '🎲 Botão "Times aleatórios" para montar os dois times de uma vez.',
      '🗑️ Botão "Apagar tudo" para começar a escolha de novo.',
    ],
  },
  {
    versao: '0.9.3',
    data: '28 de novembro de 2026',
    itens: ['👦 Crédito do Léo na tela inicial.', 'ℹ️ Botão "Sobre" contando como o jogo foi feito.'],
  },
  {
    versao: '0.9.2',
    data: '28 de novembro de 2026',
    itens: ['⚽ Novo nome: Craques do Léo Ferraz.', '🎯 O jogo fica certinho no meio da tela, em qualquer tamanho.'],
  },
  {
    versao: '0.9.1',
    data: '28 de novembro de 2026',
    itens: [
      '🚑 Contusões: um craque pode se machucar no meio do jogo e precisa ser trocado.',
      '🩹 Quem se machuca muito na vida real se machuca mais no jogo. Cansado também.',
      '🔟 Sem trocas sobrando, o time fica com um a menos.',
    ],
  },
  {
    versao: '0.9',
    data: '28 de novembro de 2026  ·  primeira versão oficial',
    itens: [
      '📱 Dá para instalar no tablet: abre em tela cheia e funciona sem internet.',
      '⭐ 210 craques com foto, entrosamento, treinador, pênaltis e editar o posicionamento.',
    ],
  },
];
