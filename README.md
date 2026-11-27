# Jogos do Léo 🎮

Projeto de jogos feito pelo Léo e pelo papai. Os jogos rodam no navegador (Chrome, Edge, Firefox),
feitos com [Phaser 3](https://phaser.io/) e [Vite](https://vite.dev/).

Por enquanto existe só um esqueleto: uma tela de título e um personagem (uma bolinha laranja)
que anda pela tela e pega estrelas.

## Como jogar

- **Setas do teclado**: andar
- **Clique do mouse (ou toque na tela)**: o personagem anda até o lugar clicado
- **Espaço** na tela de título: começar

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
├── index.html              a página que mostra o jogo
├── src/
│   ├── main.js             configuração do jogo (tamanho da tela, cenas)
│   └── scenes/
│       ├── CenaTitulo.js   tela de título
│       └── CenaJogo.js     o jogo em si (personagem e estrelas)
└── public/assets/
    ├── imagens/            desenhos do Léo, personagens, cenários
    └── sons/               sons e músicas
```

## Mudanças fáceis para testar com o Léo

- **Nome na tela**: em `src/scenes/CenaTitulo.js`, troque o texto `'Jogos do Léo'`.
- **Velocidade do personagem**: em `src/scenes/CenaJogo.js`, mude `const VELOCIDADE = 250;`.
- **Cor do céu**: em `src/main.js`, mude `backgroundColor: '#87ceeb'`.
- **Cor do personagem**: em `src/scenes/CenaJogo.js`, mude `0xff9800` (laranja) para outra cor,
  como `0x2196f3` (azul) ou `0xe91e63` (rosa).

## Gerar a versão para publicar

```
npm run build
```
Cria a pasta `dist/`, que pode ser colocada num site (por exemplo, GitHub Pages) mais para frente.
