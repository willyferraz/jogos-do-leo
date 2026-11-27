# Jogos do Léo ⚽

Projeto de jogos feito pelo Léo e pelo papai. Os jogos rodam no navegador (Chrome, Edge, Firefox),
feitos com [Phaser 3](https://phaser.io/) e [Vite](https://vite.dev/).

## Craques do Léo

Um jogo de futebol para duas pessoas no mesmo computador. Ganha quem montar o melhor time!

1. **Esquema tático**: cada um escolhe o desenho do time (4-3-3, 4-4-2, 4-2-3-1 ou 3-5-2).
2. **Escalação**: um de cada vez, cada um **arrasta** um craque da base para uma posição do
   seu campo (ou clica no craque e depois na posição). São 50 craques dos principais times
   da Europa, separados em Goleiros, Defesa, Meio-campo e Ataque. Quem pegou primeiro, levou.
   Errou? Use o botão **Desfazer**.
3. **Reservas automáticos**: quando os 22 titulares estão escolhidos, cada time recebe
   7 reservas (1 goleiro, 2 de defesa, 2 de meio e 2 de ataque). O reserva sempre tem nota
   **menor que a média dos titulares** daquele setor, e entra o melhor que respeita essa regra.
   Assim ninguém tem a sorte de ganhar um reserva craque. Se não sobrar ninguém na base,
   entra um "jogador da base" com nota um pouco menor.
4. **Partida**: simulada minuto a minuto, com troca de passes, laterais subindo no ataque,
   marcação na bola, chutes, defesas, faltas, cartões, pênaltis, intervalo e acréscimos.
   No fim aparecem a posse de bola e os chutes de cada time.
5. **Substituições**: aperte **ESPAÇO** para pausar. Clique num jogador do campo e depois
   num reserva para trocar. Cada time pode fazer até 5 trocas, como no futebol de verdade.
   No intervalo a tela de trocas abre sozinha.

### Como a força funciona

- Cada jogador tem uma **nota** (até 100) na posição dele.
- Se jogar **fora da posição**, a nota cai. Quanto mais longe, mais cai.
  Na escalação a nota aparece colorida: **verde** é a posição certa, **amarelo** é parecida,
  **laranja** e **vermelho** são longe. Um atacante no gol fica com nota bem baixa!
- Durante o jogo os jogadores **cansam**. A barra de energia aparece na pausa.
  Um reserva descansado entra com toda a força.
- Quem tem o **meio-campo** mais forte fica mais com a bola. **Ataque** forte contra
  **defesa** fraca cria mais chances de gol. Um bom **goleiro** defende mais.

As notas são estimativas nossas, pensadas para o jogo. Os clubes são da temporada 2025/26.

---

## Preparando o notebook (só na primeira vez)

### 1. Instalar o Node.js
O Node.js é o programa que roda as ferramentas do jogo.

1. Entre em https://nodejs.org
2. Baixe a versão **LTS** (o botão verde) e instale, clicando em "Próximo" até o fim.
3. Para conferir, abra o **Terminal** (no Windows, procure por "PowerShell" ou "Prompt de Comando")
   e digite:
   ```
   node -v
   ```
   Se aparecer algo como `v22.x.x`, deu certo.

### 2. Instalar o Git
O Git guarda o histórico do projeto e conversa com o GitHub.

- **Windows**: baixe em https://git-scm.com e instale com as opções padrão.
- **Mac**: no Terminal, digite `git --version`. Se não estiver instalado, o Mac oferece instalar.

### 3. Instalar o VS Code
É o editor onde vocês vão ver e mudar o código.

- Baixe em https://code.visualstudio.com e instale.

### 4. Baixar o projeto do GitHub
No Terminal, escolha uma pasta (por exemplo, Documentos) e digite:
```
cd Documentos
git clone https://github.com/willyferraz/jogos-do-leo.git
cd jogos-do-leo
```

### 5. Instalar as peças do jogo
Ainda dentro da pasta `jogos-do-leo`:
```
npm install
```
Isso baixa o Phaser e o Vite. Leva um minutinho e só precisa ser feito de novo quando
o projeto ganhar uma peça nova.

---

## Rodando o jogo (todo dia)

Dentro da pasta `jogos-do-leo`, no Terminal:
```
npm run dev
```
O navegador abre sozinho com o jogo (em `http://localhost:5173`).

Deixe o Terminal aberto enquanto joga. Quando você salvar uma mudança no VS Code,
o jogo atualiza sozinho no navegador. Para parar, volte ao Terminal e aperte `Ctrl + C`.

Dica: no VS Code, abra a pasta do projeto em **Arquivo > Abrir Pasta** e use o terminal
dele em **Terminal > Novo Terminal**. Assim fica tudo num lugar só.

---

## Onde fica cada coisa

```
jogos-do-leo/
├── index.html                  a página que mostra o jogo
├── src/
│   ├── config.js               nomes e cores dos times
│   ├── main.js                 configuração do jogo (tamanho da tela, cenas)
│   ├── dados/
│   │   ├── jogadores.js        os 50 craques (nome, clube, posição, nota)
│   │   └── posicoes.js         posições, formações e quanto a nota cai fora da posição
│   ├── logica/
│   │   ├── partida.js          o "motor" que simula a partida
│   │   ├── reservas.js         a regra dos reservas automáticos
│   │   └── escalacao.js        prepara o time para a partida
│   └── scenes/                 as telas do jogo
│       ├── CenaTitulo.js       tela de início
│       ├── CenaMontagem.js     esquema tático, escolha dos titulares e reservas
│       ├── CenaPartida.js      a partida
│       ├── CenaPausa.js        pausa e substituições
│       └── CenaFim.js          resultado final
├── tests/                      testes automáticos do motor (npm test)
└── public/assets/
    ├── imagens/                desenhos do Léo, escudos, uniformes
    └── sons/                   sons e músicas
```

## Mudanças fáceis para fazer com o Léo

- **Nomes e cores dos times**: em `src/config.js`. O primeiro time escolhe primeiro.
- **Regra dos reservas**: em `src/logica/reservas.js` (quantos de cada setor e quem pode ser escolhido).
- **Mudar a nota de um jogador ou adicionar um craque**: em `src/dados/jogadores.js`.
  Para adicionar, copie uma linha, troque os dados e use um `id` novo (51, 52...).
- **Velocidade da partida**: em `src/scenes/CenaPartida.js`, mude `MS_POR_MINUTO`
  (1000 = 1 segundo por minuto de jogo). Durante o jogo também tem o botão de velocidade.
- **Número de trocas**: em `src/logica/partida.js`, mude `MAX_TROCAS`.

## Testes

```
npm test
```
Roda centenas de partidas de mentira para conferir se o motor funciona
(se o jogo sempre termina, se a média de gols faz sentido, se as trocas respeitam o limite).

## Gerar a versão para publicar

```
npm run build
```
Cria a pasta `dist/`, que pode ser colocada num site (por exemplo, GitHub Pages) mais para frente.
