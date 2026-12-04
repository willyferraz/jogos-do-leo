# Jogos do Léo 🎮

Os jogos que o Léo e o papai estão criando juntos. Cada jogo fica na sua própria pasta.

| Jogo | Pasta | O que é |
| --- | --- | --- |
| ⚽ **Craques do Léo Ferraz** | [`craques-do-leo/`](craques-do-leo/) | Futebol para dois: monte o time com craques de verdade e desafie o adversário. |
| 🎙️ **SUAV - Suporte Audiovisual** | [`suav/`](suav/) | Gestão: chefie o audiovisual de uma Assembleia Legislativa, com equipe, eventos e verba. Como rodar no [README do jogo](suav/README.md). |

📖 **[A história de como o Craques do Léo Ferraz foi feito](craques-do-leo/README.md)**, contada para o Léo ler quando crescer.
🎮 Jogue em https://willyferraz.github.io/jogos-do-leo/

## Preparando o notebook (só na primeira vez)

1. Instale o **Node.js** em https://nodejs.org (botão verde "LTS").
2. Instale o **Git** em https://git-scm.com.
3. Instale o **VS Code** em https://code.visualstudio.com.
4. Baixe o projeto, no terminal do VS Code:
   ```
   git clone https://github.com/willyferraz/jogos-do-leo.git
   ```

## Jogando um jogo

Entre na pasta do jogo e rode os comandos dele. Para o Craques do Léo Ferraz (detalhes em [COMO-FUNCIONA.md](craques-do-leo/COMO-FUNCIONA.md)):
```
cd C:\Users\willy\jogos-do-leo\craques-do-leo
npm install
npm run dev
```
O `npm install` só é preciso na primeira vez e quando o jogo ganhar peças novas.

## Pegando a versão mais nova

```
cd C:\Users\willy\jogos-do-leo
git pull
```
Depois entre na pasta do jogo e rode `npm install` e `npm run dev`.

## Criando um jogo novo

Cada jogo novo ganha uma pasta aqui na raiz (por exemplo `corrida-do-leo/`), com o seu
próprio `package.json`, `README.md` e código. Assim um jogo não atrapalha o outro.
