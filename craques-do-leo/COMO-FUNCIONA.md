# Craques do Léo Ferraz: como funciona ⚙️

Esta é a parte técnica: como rodar, as regras e onde fica cada coisa.
A história de como o jogo foi feito está no [README](README.md).

Um jogo de futebol para duas pessoas no mesmo computador ou tablet, feito pelo Léo e pelo papai.
Ganha quem montar o melhor time e der as melhores instruções durante o jogo!
Feito com [Phaser 3](https://phaser.io/) e [Vite](https://vite.dev/), roda no navegador.

## Como rodar

No terminal do VS Code (a primeira parte do caminho pode mudar no seu computador):
```
cd C:\Users\willy\jogos-do-leo\craques-do-leo
npm install
npm run dev
```
O navegador abre sozinho no jogo. Para parar, aperte `Ctrl + C` no terminal.
Para pegar a versão nova: pare o jogo, rode `git pull` e depois `npm install` e `npm run dev`.

## Como se joga

0. **Quem vai jogar?**: escreva o nome de cada time (pode ser o Léo, o papai ou um amigo) e
   escolha a cor entre 32 opções. Se um time pega uma cor, o outro não pode usar nenhuma cor
   da mesma família (por exemplo, nenhum outro tom de azul).
   Sempre começa com Léo (azul bem claro) e Papai (amarelo).
1. **Esquema tático**: cada um escolhe o desenho do time entre 8 opções: 4-3-3, 4-4-2,
   4-2-3-1, 4-1-4-1, 4-3-1-2 (losango), 3-4-3, 5-3-2 e 3-5-2.
   **Editar posicionamento** (botão "Mudar" no cartão, ou "Posicionamento" antes do primeiro craque):
   arraste as bolinhas pelo campo. Cada região colorida é uma posição; levar um meio-campo
   para a beirada de trás vira lateral, por exemplo. Limites: 1 GOL (fixo), 1 LE, 1 LD,
   até 4 ZAG, 3 VOL, 4 MC, 3 MEI, 3 ATA, 1 PE e 1 PD. As barras "Jeito do time" mostram
   como fica a defesa, o meio e o ataque. O desenho muda o jogo: mais gente na frente cria mais,
   mas defende menos, e um time com pouca gente atrás leva contra-ataques.
   Durante a partida o esquema não muda.
2. **Escalação**: um de cada vez, cada um coloca um craque numa posição do seu campo.
   Dá para **arrastar** a carta até a bolinha, ou **tocar numa bolinha vazia** e depois no craque.
   Ao tocar na bolinha, a lista já mostra os jogadores daquela posição, com foto.
   Cada posição tem a sua aba (GOL, LD, ZAG, LE, VOL, MC, MEI, PD, PE, ATA), sem barra de rolagem.
   O meio-campo usa tons de azul: escuro = volante (VOL), médio = meio-campo (MC), claro = meia (MEI).
   Exceções (craques que jogam bem em mais de uma posição): Vitinha também de volante, Raphinha (centroavante) também nas duas pontas,
   Messi também de ponta direita e Cristiano Ronaldo também de ponta esquerda. Dá para criar outras em `POSICOES_EXTRAS`, no arquivo `src/dados/posicoes.js`.
   São 210 craques (21 por posição), a maioria dos grandes times da Europa. Quem pegou primeiro, levou.
   Errou? Use o botão **Desfazer**. Para tirar um craque, toque 2 vezes nele no campo.
   **Times aleatórios** (antes do primeiro craque) monta os dois times sozinho; **Apagar tudo** recomeça.
   Com os dois times prontos, quem está no campo grande pode fazer **1 troca final** (toque 2 vezes no craque).
3. **Reservas automáticos**: cada time recebe 7 reservas (1 goleiro, 2 de defesa, 2 de meio e
   2 de ataque), sempre com nota **menor que a média dos titulares** daquele setor.
4. **Partida**: simulada minuto a minuto, com passes, chutes, defesas, faltas, cartões,
   pênaltis, intervalo e acréscimos.
5. **Instruções**: durante o jogo, cada time pode mudar a instrução a qualquer momento
   (veja abaixo).
6. **Substituições**: aperte **ESPAÇO** para pausar. Clique num jogador do campo e depois
   num reserva para trocar. Até 5 trocas por time. No intervalo a tela de trocas abre sozinha.

## O que deixa um time mais forte

- **Posição certa**: cada jogador tem uma nota na posição dele. Fora dela a nota cai
  (verde = posição certa, amarelo = parecida, laranja e vermelho = longe). Posições
  parecidas perdem pouco (meio-campista de volante perde 6%); muito diferentes perdem
  bastante (centroavante na lateral perde 40%). A tabela completa está em `src/dados/posicoes.js`.
- **Entrosamento** (tracejado entre os dois no campo):
  - **linha roxa (+4 cada)**: jogaram juntos no mesmo clube por **5 temporadas completas ou mais** (é raro);
  - **linha verde (+2 cada)**: jogadores da **mesma seleção**, ou que jogaram juntos no mesmo clube
    por **3 ou 4 temporadas completas**;
  - **linha laranja (+1 cada)**: jogaram juntos no mesmo clube por **1 ou 2 temporadas completas**;
  - menos de 1 temporada completa juntos: nada.
  Cada jogador ganha no máximo +6. Só vale entre setores vizinhos: goleiro com defesa,
  defesa com defesa e meio, meio com todos (menos o goleiro), ataque com meio e ataque.
- **Como manter as carreiras (refazer sempre que entrar um craque novo)**: em
  `src/dados/carreiras.js` cada craque tem a lista `[clube, primeira temporada, última temporada]`
  (a temporada é o ano em que começa: 2023 = 2023/24). Ao adicionar um jogador:
  1. pesquise a carreira dele (Wikipédia ou Transfermarkt) e escreva todos os clubes, com empréstimos
     no clube onde ele jogou de fato;
  2. se ele trocou de clube no meio de uma temporada, coloque aquele ano nos dois clubes: o jogo
     entende que naquele ano ele não completou a temporada em nenhum dos dois;
  3. confira também a carreira dos craques que jogaram com ele, e atualize quem mudou de clube;
  4. rode `npm test`. O jogo calcula sozinho os pares verdes e laranjas a partir dessa tabela.
- **Cansaço**: todo mundo cansa durante o jogo e corre menos. Um reserva entra descansado.
- **Rivalidades**: quando um jogador faz gol, os rivais dele no outro time reagem.
  Goleiros e defensores ficam **abalados** (-5) e meias e atacantes ficam **motivados** (+4)
  até o fim do jogo. São rivais: jogadores de clássicos (Real Madrid x Barcelona,
  Manchester City x Manchester United, Bayern x Dortmund...), de seleções rivais
  (Brasil x Argentina, Espanha x Portugal...) e duelos famosos (Messi x Cristiano Ronaldo).

## Instruções durante o jogo

Cada botão tem um desenho para o Léo entender sem ler: um campinho visto de cima, com o time atacando para cima.

| Instrução | Desenho | O que faz | Bom contra | Cuidado |
| --- | --- | --- | --- | --- |
| Normal | bola no meio | Joga do jeito de sempre | | |
| Pelo meio | uma seta amarela pelo meio | Ataca com meias e centroavante contra os zagueiros | zagueiros fracos | retranca fecha o meio |
| Pelas laterais | duas setas pelos lados | Ataca com pontas e laterais contra os laterais | laterais fracos e retranca | |
| Pressionar | setas vermelhas em cima da bola | Rouba a bola lá na frente (mais posse) | times que tocam a bola | cansa muito, faz mais faltas e quem passa da pressão acha espaço |
| Tudo ao ataque | três setas laranja para frente | Muito mais chances de gol | quando precisa virar o jogo | o adversário também chega muito e o time cansa |
| Retranca | um muro de tijolos na frente do gol | Todo mundo defende | segurar uma vitória | ataca pouco e perde para quem ataca pelas laterais |

## Treinador

Embaixo das instruções ficam três botões do treinador, cada um com um desenho:

| Botão | Desenho | O que faz |
| --- | --- | --- |
| Incentivar | carinha feliz | anima o time |
| Orientar | prancheta com a jogada | explica o que fazer |
| Dar bronca | carinha brava | chama a atenção do time |

Cada jogador tem um jeito: uns gostam de incentivo, outros de orientação, outros de bronca (aparece na tela de pausa: 👏, 📋 ou 😠).
Quem gosta do jeito escolhido joga um pouquinho melhor por alguns minutos e ganha um **+** verde no campo.
Bronca em quem não gosta atrapalha um pouco (**−** vermelho). Depois de conversar, o treinador precisa esperar um tempo para falar de novo.
Qual é a melhor hora de usar cada coisa? Isso vocês descobrem jogando!

## Som

Todos os sons são feitos pelo próprio jogo, com código (Web Audio), sem arquivos de áudio: música suave nas
telas de escolha, torcida durante a partida, apito do juiz e o grito de gol. Fica em `src/som.js`.
A engrenagem ⚙️ no canto de cima liga e desliga o som e muda o volume. O navegador só deixa o som tocar
depois do primeiro toque na tela.

## Contusões

Durante o jogo um craque pode se machucar (mais ou menos uma vez a cada 2 ou 3 partidas).
Aparece o alerta **"Machucou!"** com a foto dele, e a tela de trocas abre com ele marcado:
o jogo só continua depois de escolher o reserva que entra. Se o time já fez as 5 trocas
(ou não tem ninguém no banco), ele sai e o time fica com um a menos.
Quem tem histórico de muitas lesões na carreira se machuca bem mais, e o cansaço aumenta a chance.
O histórico de cada craque fica em `src/dados/lesoes.js` (levantado nas biografias da Wikipédia
e conferido com as lesões mais conhecidas).

## Onde fica cada coisa

```
craques-do-leo/
├── index.html                  a página que mostra o jogo
├── src/
│   ├── config.js               nomes e cores dos times
│   ├── main.js                 configuração do jogo (tamanho da tela, cenas)
│   ├── icones.js               os desenhos dos botões (para quem ainda não lê)
│   ├── ui.js                   botões, campo e fotos usados em várias telas
│   ├── dados/
│   │   ├── jogadores.js        os 210 craques (nome, clube, seleção, posição, nota, foto)
│   │   ├── posicoes.js         posições, formações e quanto a nota cai fora da posição
│   │   ├── rivalidades.js      rivais e entrosamento
│   │   ├── taticas.js          as instruções do jogo
│   │   └── treinador.js        incentivar, orientar e dar bronca
│   ├── logica/
│   │   ├── partida.js          o "motor" que simula a partida
│   │   ├── reservas.js         a regra dos reservas automáticos
│   │   └── escalacao.js        prepara o time para a partida
│   └── scenes/                 as telas do jogo
├── tests/                      testes automáticos do motor (npm test)
├── ferramentas/simular.js      técnicos robôs jogam milhares de partidas para conferir o equilíbrio
├── CREDITOS_FOTOS.md           autores e licenças das fotos
└── public/assets/
    ├── jogadores/              fotos dos craques (<id>.png)
    ├── imagens/                desenhos do Léo, escudos, uniformes
    └── sons/                   sons e músicas
```

## Mudanças fáceis para fazer com o Léo

- **Nomes e cores que aparecem primeiro**: em `src/config.js` (lá também estão as 32 cores e as famílias).
- **Notas e jogadores**: em `src/dados/jogadores.js`. Para adicionar um craque, copie uma
  linha, use um `id` novo (211, 212...) e, se tiver foto, salve como
  `public/assets/jogadores/211.png` (quadrada, de preferência 128 x 128) e marque `foto: true`.
- **Rivalidades**: em `src/dados/rivalidades.js`.
- **Velocidade da partida**: em `src/scenes/CenaPartida.js`, mude `MS_POR_MINUTO`.
- **Número de trocas**: em `src/logica/partida.js`, mude `MAX_TROCAS`.

## Fotos

As fotos vêm do [Wikimedia Commons](https://commons.wikimedia.org), com licenças livres
(Creative Commons ou domínio público). Os autores e as licenças estão em
[CREDITOS_FOTOS.md](CREDITOS_FOTOS.md). Elas foram recortadas e diminuídas para o jogo.

## Testes

```
npm test
```
Roda milhares de partidas de mentira para conferir o motor: se o jogo termina, se times
iguais ficam equilibrados, se as instruções funcionam e se os reservas seguem a regra.

## Conferir o equilíbrio

`npm run simular` faz técnicos robôs jogarem milhares de partidas entre si e mostra quantas cada um ganhou.
Serve para conferir que nenhuma estratégia fica imbatível depois de mudar alguma regra.
(O resultado mostra os segredos do jogo: se não quiser saber, não leia!)

## Ideias para quando o jogo for online

Lembrar o Willy disto quando formos colocar o jogo na internet.

- **Histórico das partidas**: guardar o resultado de cada jogo, a data, os times, quem fez os gols e quem deu as **assistências**, e os cartões.
- **Estatísticas dos craques**, que vão crescendo conforme vocês jogam:
  - artilheiros e gols por minuto jogado;
  - assistências;
  - cartões amarelos e vermelhos;
  - goleiros com menos gols sofridos por jogo e por minuto jogado;
  - craques mais escolhidos.
- **Onde guardar**: no Firebase (Firestore), com login só da conta do Willy. Ninguém mais acessa por enquanto.
- O GitHub não serve bem como banco de dados (cada jogo viraria um "commit"); o Firebase tem um plano grátis que dá e sobra para isso.
- Até lá dá para guardar no próprio navegador como teste, mas some se trocar de computador.

## Jogar no tablet (Android)

O jogo fica em **https://willyferraz.github.io/jogos-do-leo/**. Ele só é publicado quando alguém manda
(GitHub > Actions > **Publicar o jogo** > **Run workflow**; veja `.github/workflows/publicar.yml`).
As novidades de cada versão ficam em `src/dados/novidades.js` e aparecem no jogo em **Sobre > Novidades**. No tablet, abra esse endereço no **Chrome**, toque no menu ⋮
e em **"Adicionar à tela inicial"** (ou **"Instalar app"**). O ícone abre o jogo em tela cheia e
funciona sem internet depois da primeira vez (as fotos ficam guardadas no aparelho).
A versão aparece no canto da tela de título.
