# Craques do Léo Ferraz ⚽

### A história de como este jogo foi feito

> Léo, este texto é para você ler quando crescer.
> Ele conta como você e o papai fizeram o seu primeiro jogo de videogame, em novembro de 2026,
> quando você tinha 6 anos e ainda estava aprendendo a ler.

Para jogar: **https://willyferraz.github.io/jogos-do-leo/**
A parte técnica (como rodar, as regras e onde fica cada coisa) está em [COMO-FUNCIONA.md](COMO-FUNCIONA.md).

---

## Antes do jogo: as escalações

Tudo começou bem antes de qualquer computador. O Léo e o papai passavam um tempão montando
escalações. Cada um fazia o seu time ideal, com os craques que mais gostava, e os dois discutiam
quem tinha o melhor time.

Depois de um tempo, a gente começou a colocar essas escalações no Gemini, uma inteligência
artificial, para ele simular as partidas e dizer quem ganhava. Era divertido, mas faltava
alguma coisa: ver o jogo acontecendo, fazer as trocas, gritar no gol.

Daí veio a ideia: **e se a gente fizesse o nosso próprio jogo?** Um lugar para montar os times,
ver quem ganha e fazer aquela resenha boa entre pai e filho, discutindo quem é melhor jogador do que quem.

O jogo foi feito com a ajuda do **Claude**, outra inteligência artificial. O papai explicava o que
queria, falando (muitas vezes com você do lado, ouvindo e dando palpite), e o Claude escrevia o código,
desenhava as telas, procurava as fotos dos jogadores e testava tudo com milhares de partidas de mentirinha.

---

## Sexta-feira, 27 de novembro de 2026, à noite

### 19h36: "Estamos começando a fazer um jogo"

A primeira mensagem do papai foi assim:

> *"Estamos começando a fazer um projeto de um jogo que eu vou fazer com meu filho, Léo.
> Ele é uma criança de 6 anos..."*

Antes de pensar no jogo, foi preciso preparar o notebook. O papai instalou o Node.js, o VS Code
e o Git, que são as ferramentas de quem programa. Deu erro logo de cara: o Windows não deixava os
comandos rodarem, e o Git ainda não estava instalado. Resolvido isso, apareceu na tela o primeiro
"jogo": uma bolinha amarela que andava com as setas e pegava estrelas. Era só um teste, para
ver se tudo funcionava.

| A primeira tela | O "jogo" de teste |
| --- | --- |
| ![Primeira tela](historia/01-esqueleto-titulo.jpg) | ![Bolinha pegando estrelas](historia/02-esqueleto-jogo.jpg) |

### 20h03: a ideia do jogo

O papai mostrou um site de futebol chamado 7a0 como inspiração. Mas o nosso jogo seria diferente:

> *"O nosso é um jogo para eu e ele jogarmos montando escalações e fazendo jogos simulados
> utilizando regras do futebol. A habilidade será de quem montar melhores times para enfrentar o outro."*

As primeiras regras foram estas:
- jogadores de verdade dos principais times da Europa, cada um com uma nota;
- quem joga fora da sua posição fica pior;
- 11 titulares e 7 reservas;
- a barra de espaço pausa o jogo para fazer substituições.

### 20h20: a primeira versão

Uma hora depois, o **Craques do Léo** já existia: 50 craques, um de cada vez escolhendo,
a escalação e uma partida simulada com bolinhas correndo no campo.

| Escolha dos craques | Escalação |
| --- | --- |
| ![Primeira versão: escolha](historia/03-v1-escolha.jpg) | ![Primeira versão: escalação](historia/04-v1-escalacao.jpg) |
| **A partida** | **As substituições** |
| ![Primeira versão: partida](historia/05-v1-partida.jpg) | ![Primeira versão: trocas](historia/06-v1-substituicoes.jpg) |

Era tudo bem simples: texto pequeno, bolinhas com letras e muita coisa escrita.

### 20h45: tudo numa tela só

A escolha e a escalação viraram uma tela só: você arrasta o craque direto para a bolinha do
campo. Os reservas passaram a ser escolhidos sozinhos, sempre um pouco piores que os titulares.

| Escolher o esquema | Arrastar o craque | Reservas automáticos |
| --- | --- | --- |
| ![Esquema](historia/07-v2-esquema.jpg) | ![Arrastar](historia/08-v2-arrastar.jpg) | ![Reservas](historia/09-v2-reservas.jpg) |

### 21h30: fotos, cores e um jogo para quem ainda não lê

Aqui o jogo começou a ganhar a cara de hoje:
- **100 craques**, quase todos com foto, baixadas do Wikimedia Commons (fotos livres para usar);
- **8 esquemas táticos**: 4-3-3, 4-4-2, 4-2-3-1, 4-1-4-1, 4-3-1-2, 3-4-3, 5-3-2 e 3-5-2;
- a tela **"Quem vai jogar?"**: sempre começa com Léo e Papai, mas dá para trocar o nome
  (para quando um amigo quiser jogar) e escolher entre 32 cores. Se um pega azul, o outro não pode
  pegar nenhum azul, para não confundir;
- o **treinador**: durante o jogo dá para incentivar, orientar ou dar bronca no time.
  Cada craque tem um jeito e gosta mais de um deles.

E então veio a regra mais importante do jogo todo. O papai pediu:

> *"O foco principal desse jogo é eu poder jogar junto com o Léo, que ainda não sabe ler.
> Então você pode deixar escrito tudo, mas você tem que achar um ícone para que o Léo entenda."*

Desde então, **todo botão tem um desenho**: carinha feliz para incentivar, prancheta para orientar,
carinha brava para dar bronca, setas para atacar e um muro de tijolos para a retranca.

| Quem vai jogar? | Botões com desenhos |
| --- | --- |
| ![Quem vai jogar](historia/10-quem-vai-jogar.jpg) | ![Botões com desenhos](historia/11-botoes-com-desenhos.jpg) |

### 21h50: "está parecendo o Elifoot de 1998"

O papai achou o visual velho, parecido com o Elifoot, um jogo de futebol famoso de quando ele era
criança. Pediu algo moderno, inspirado no Football Manager, mas com cores vivas para criança.
O jogo passou para Full HD, ganhou letras novas, painéis com sombra e fotos recortadas no rosto
(antes às vezes só aparecia um olho ou a boca do jogador!).

| Tela inicial | Montagem |
| --- | --- |
| ![Visual novo: título](historia/12-visual-novo-titulo.jpg) | ![Visual novo: montagem](historia/13-visual-novo-montagem.jpg) |
| **Partida** | **Fim de jogo** |
| ![Visual novo: partida](historia/14-visual-novo-partida.jpg) | ![Visual novo: fim](historia/15-visual-novo-fim.jpg) |

### 22h00: o segredo do jogo

O papai pediu uma coisa especial. O Claude devia jogar milhares de partidas entre "técnicos robôs"
para ter certeza de que nenhuma estratégia ficava imbatível, e de que um técnico esperto conseguia
vencer mesmo com um time um pouco pior. Mas com uma condição:

> *"Eu não quero que você me conte qual é a regra. A gente vai ter que descobrir isso jogando juntos."*

Por isso, até hoje, nem o papai sabe a melhor hora de fazer cada coisa. É para vocês dois descobrirem.

### 22h15 até a meia-noite: muitas ideias seguidas

O papai ia jogando com você e mandando ideias, uma atrás da outra:
- o meio-campo foi separado em **volante, meio-campo e meia** (VOL, MC e MEI), cada um com um tom de azul;
- alguns craques jogam bem em mais de uma posição: **Vitinha** de volante, **Raphinha** de atacante e
  nas pontas, **Messi** na ponta direita e **Cristiano Ronaldo** na ponta esquerda;
- o **entrosamento**: uma linha tracejada liga craques que jogaram juntos na seleção ou no mesmo clube,
  e os dois ficam um pouco melhores;
- **marcas no campo** ao lado de quem fez gol, deu assistência (uma chuteira laranja) ou levou cartão;
- **disputa de pênaltis** quando o jogo empata, com cada um escolhendo quem bate;
- tocar **2 vezes** num craque tira ele do campo;
- a **comemoração do gol** ficou mais longa, com a foto grande de quem marcou.
  Foi por sua causa: você sempre perguntava **"gol de quem?"** e não dava tempo de ver;
- um **placar grande**, porque o pequeno ninguém entendia;
- o **pênalti durante o jogo**: o time escolhe o batedor, e a chance de gol vem do aproveitamento
  real dele na carreira;
- **alertas com a foto** do jogador em todo cartão e pênalti;
- o **cansaço** ficou mais leve no primeiro tempo;
- a bola virou a **bola clássica de gomos pretos e brancos**, como a da Copa de 1970;
- a **tela final** mostra tudo o que aconteceu: gols, assistências, cartões, trocas e cada pênalti.

Numa disputa de pênaltis, o time do papai errou 3 seguidos e ele achou que era defeito. O Claude
simulou 5.000 disputas e viu que era só azar: acontece mais ou menos 1 vez a cada 35.

### Meia-noite e meia: 210 craques

O papai pediu **21 craques em cada posição**, 210 no total, e só jogadores que tivessem foto.
Entraram até alguns que jogam no Brasil. As regras do entrosamento também foram revisadas uma por uma,
olhando a carreira de cada craque. Uns 30 erros foram corrigidos, a maioria de empréstimos contados errado.

Já era tarde. O papai perguntou se podia fechar o notebook. Podia: o trabalho continuava na nuvem.
Durante a madrugada, as fotos de todos os 210 craques foram baixadas, e milhares de partidas foram
jogadas para caçar defeitos. Um deles congelava a tela na revanche quando alguém era expulso.

---

## Sábado, 28 de novembro de 2026, de manhã

### 8h20: ver os dois times e a bola de estrelas

- Com os times prontos, um botão troca o campo grande entre **Léo e Papai**, e passar o dedo
  numa linha de entrosamento mostra de onde ela vem (clube e anos, ou seleção).
- A marca de gol era muito parecida com a bola do jogo. O papai mandou desenhos de bolas diferentes,
  e a marca virou uma **bola dourada de estrelas**, que fica **vermelha no hat-trick** (3 gols).
- Quem jogou junto **5 anos ou mais** ganhou uma **linha roxa**, que vale mais. Ninguém pode
  ganhar mais que +6 de entrosamento, para não ficar forte demais.

![Marca de gol](historia/16-marca-de-gol.jpg)

### 8h50: o seu próprio esquema

Agora dá para **arrastar as bolinhas** e inventar o esquema que quiser. Cada parte do campo é uma
posição, mas com limites: só um goleiro, só um lateral de cada lado, até 4 zagueiros, e por aí vai.
Um time com muita gente no ataque cria mais, mas leva contra-ataques.

Logo depois vieram as **contusões**: um craque pode se machucar no meio do jogo e precisa sair.
Quem se machuca muito na vida real se machuca mais no jogo também.

| Editar posicionamento | Machucou! |
| --- | --- |
| ![Editor](historia/17-editor-posicionamento.jpg) | ![Machucou](historia/18-machucou.jpg) |

### 9h05: versão 0.9, o jogo vai para o tablet

O papai perguntou se dava para jogar no tablet. Dava! O jogo foi publicado num site, e no tablet
ele vira um ícone, abre em tela cheia e funciona até sem internet. Essa foi a **versão 0.9**,
a primeira versão oficial.

Depois vieram:
- **0.9.1**: as contusões;
- **0.9.2**: o jogo ficou centralizado na tela e ganhou o nome **Craques do Léo Ferraz**;
- **0.9.3**: na tela inicial, a frase *"Desenvolvido por Leonardo Ferraz aos seus 6 anos de idade,
  com a ajuda do Claude · Novembro de 2026"* e o botão **Sobre**, que conta esta história em resumo.

Enquanto isso você perguntava: *"Papai, queria jogar, sabe quando?"* 😄

| Tela inicial | Sobre o jogo | Novidades |
| --- | --- | --- |
| ![Tela inicial](historia/19-tela-inicial.jpg) | ![Sobre](historia/20-sobre.jpg) | ![Novidades](historia/21-novidades.jpg) |

### 9h20: o som do estádio

O jogo ganhou som, todo feito pelo próprio jogo, com código, sem gravação nenhuma:
- música suave e baixinha nas telas de escolha;
- a torcida cantando o jogo inteiro;
- o apito do juiz por cima da torcida, na falta, no cartão e no pênalti;
- e o **grito de gol** da arquibancada, que cobre todo o resto.

O papai não quis botão de som em todas as telas, então ficou só uma engrenagem pequenininha ⚙️ no canto.

### 9h30: o Neymar

Depois de montar o time inteiro, você viu que o **Neymar** estava na lista e ficou doido para tê-lo
no time. Mas não dava para trocar sem desfazer tudo. Então o jogo mudou: com os times prontos,
cada um pode fazer **uma troca final**. Toca 2 vezes no craque e escolhe outro.
Também entraram os botões **Times aleatórios** (com o aviso: *"a graça desse jogo é você montar
o seu elenco junto com a pessoa que está ao seu lado"*) e **Apagar tudo**.

![Troca final](historia/22-troca-final.jpg)

### 9h35: versão 0.9.4

Tudo isso foi publicado na **versão 0.9.4**, para vocês testarem o som no tablet.

---

## Em números

- **14 horas** da primeira mensagem até a versão 0.9.4 (com uma noite de sono no meio).
- **Mais de 50 versões** salvas no GitHub, uma para cada ideia.
- **210 craques**, todos com foto.
- **8 esquemas** prontos, e quantos mais vocês inventarem.
- **Milhares de partidas** jogadas por técnicos robôs para deixar o jogo justo.

## As regras que nasceram de vocês dois

| Ideia | De onde veio |
| --- | --- |
| Tudo tem desenho | O Léo ainda não sabia ler |
| Comemoração longa com foto | O Léo perguntava "gol de quem?" |
| Placar grande | O Léo não sabia quem estava ganhando |
| Troca final de um craque | O Léo queria o Neymar |
| O segredo do jogo fica escondido | Para o papai não levar vantagem sobre o Léo |
| Times começam com Léo (azul) e Papai (amarelo) | Porque o jogo é de vocês dois |

## O que ainda vem por aí

Uma ideia guardada para quando o jogo for para a internet: um **histórico de todas as partidas**,
com quem fez os gols, as assistências e os cartões, e as estatísticas dos craques (artilheiros,
goleiros que levam menos gols, os mais escolhidos). Assim, daqui a muitos anos, vai dar para lembrar:
*"olha esse jogo, quando a gente jogou com esse time e esse craque fez gol!"*

---

<sub>As fotos dos jogadores são do Wikimedia Commons, com licenças livres. Os autores estão em
[CREDITOS_FOTOS.md](CREDITOS_FOTOS.md). Os horários são de Brasília.</sub>
