# SUAV - Suporte Audiovisual 🎙️

Um jogo de gestão (no estilo "tycoon") em que você é o gestor da equipe de audiovisual de uma
Assembleia Legislativa. Todo dia chegam pedidos de comissões, gabinetes e da Mesa Diretora;
você aceita os eventos, escala a equipe e cuida do cansaço e do ânimo do pessoal. O trabalho bem
feito rende **⭐ Reconhecimento**, a moeda do jogo, que você troca por novos servidores, cursos
e investimento em equipamento. O prédio aparece em visão isométrica, com a equipe
andando de verdade pelos corredores até o evento.

Feito com [Vite](https://vite.dev/) e JavaScript puro (o mapa é desenhado num `<canvas>`, sem imagens).

## Como rodar

```
cd C:\Users\willy\jogos-do-leo\suav
npm install
npm run dev
```
O navegador abre sozinho no jogo. Para parar, aperte `Ctrl + C` no terminal.
Para rodar os testes: `npm test`.

## Como se joga

- **Servidores**: cada um tem 8 atributos, de 1 a 10:

  | Atributo | O que faz no jogo |
  | --- | --- |
  | 🎯 Foco | Menos imprevistos durante o evento |
  | 🤝 Relacionamento | O melhor da equipe nisso segura a bronca quando dá errado (perde menos reputação) e, se for muito bom, rende +1 quando dá certo |
  | 🎙️ Áudio | Cobre a exigência de som do evento |
  | 🎥 Vídeo | Cobre câmeras, transmissão e telão |
  | 🔧 Reparo | O melhor da equipe pode consertar o imprevisto na hora (atrapalha bem menos) |
  | 📐 Projetos | Exigido nos eventos grandes: Sessão Ordinária, Sessão Solene e externos médio e grande |
  | 🗂️ Organização | Gasta menos energia e não esquece equipamento nos eventos externos |
  | ⏰ Pontualidade | Quem atrasa rende metade naquele evento (não tem curso para isso) |

- **Pedidos**: cada pedido mostra o evento, o local, o dia, quanto ele exige de 🎙️ Áudio, 🎥 Vídeo
  e 📐 Projetos e quantos servidores precisa.
  Responda até o fim do dia seguinte: recusar custa 1 de reputação; ignorar custa 2.
- **Agenda**: escale a equipe de cada evento. A janela mostra a qualidade esperada, área por área,
  e avisa dos riscos (chance de atraso, ninguém bom de reparo...). Um servidor só faz um evento por dia. Cansaço e ânimo baixos pioram o trabalho.
- **Encerrar o dia**: os eventos de hoje acontecem. Pode dar microfonia, live caindo, câmera
  filmando o teto... Quanto mais preparada a equipe, menos imprevistos.
  Eventos bons dão reputação e experiência (os servidores melhoram sozinhos com o tempo).
- **⭐ Reconhecimento**: cada evento rende Reconhecimento conforme o tamanho e a qualidade
  (Impecável vale tudo, Bom 60%, Deu pro gasto 25%, Desastre nada). No fim do mês a Mesa Diretora
  ainda dá um bônus conforme a reputação. Não tem salário nem verba: é tudo Reconhecimento.
- **Equipe**: traga servidores novos para o setor (novos nomes todo mês; cada um a mais custa 35% mais,
  até 10), mande para cursos (⭐ 30, 3 dias na sala de Treinamento, +2 no atributo) ou dispense.
- **Compras** (investimentos): Som, Câmeras e Transmissão têm 4 níveis cada (⭐ 90, 200 e 380); Som ajuda o Áudio, Câmeras e
  Transmissão ajudam o Vídeo, e equipamento velho quebra mais.
- **Reputação**: sobe com eventos bons e abre eventos maiores (e o cargo do gestor). Esfria um
  pouco todo mês, e quanto mais famoso o setor, mais a Casa exige.
- **Fim**: o ano tem 10 meses de sessão legislativa (um mês = 20 dias úteis). Perde quem zerar a reputação.

## O prédio

| No mapa | O que é | Eventos |
| --- | --- | --- |
| Plenário | grande, um evento por dia | Sessão Ordinária, Sessão Solene |
| Auditório | grande, um evento por dia | Seminário, Audiência Pública |
| Multiuso 1 a 5 | pequenas e vizinhas (divisórias), até 5 eventos no mesmo dia | Reunião de Comissão, Coletiva de Imprensa |
| Doca | a van do setor | Eventos externos pequeno, médio e grande: a equipe carrega a van e sai pelo portão |
| Sala do SUAV | onde a equipe fica quando não tem evento | |
| Treinamento | onde fica quem está em curso | |

O mapa é desenhado em texto em [`src/mapa/planta.js`](src/mapa/planta.js): uma grade para o chão
(paredes, portas e salas) e outra para os móveis. Para mudar o prédio, é só redesenhar as letras.

## Onde fica cada coisa

| Arquivo | O que tem |
| --- | --- |
| `src/logica/dados.js` | Conteúdo e números do jogo: eventos, áreas, equipamentos, nomes, imprevistos |
| `src/logica/jogo.js` | As regras (sem tela), testadas em `tests/` |
| `src/mapa/planta.js` | O mapa do prédio em texto e o caminho que as pessoas fazem |
| `src/mapa/iso.js` | O desenho isométrico, as pessoas andando e a van |
| `src/main.js` e `src/estilo.css` | As telas: topo, abas, janelas |

O jogo salva sozinho no navegador (localStorage). No `npm run dev`, o console do navegador tem
`suav.estado` para espiar e mexer no jogo durante os testes.
