# SUAV - Suporte Audiovisual 🎙️

Um jogo de gestão (no estilo "tycoon") em que você é o gestor da equipe de audiovisual de uma
Assembleia Legislativa. No fim de cada dia, a agenda do dia seguinte é lançada nos espaços;
você planeja quem trabalha em cada evento e cuida do cansaço e do ânimo do pessoal. O trabalho bem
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

- **O dilema**: escalar os melhores servidores em cada evento e decidir se o Reconhecimento vai para **gente**
  (novos servidores) ou para **infraestrutura** (projetos de evolução). A dificuldade cresce: a cada 3 semanas a
  Casa pede mais eventos por dia (e fica mais exigente), mas a agenda só lança o que a equipe consegue cobrir.
  O que não cabe vira demanda reprimida.
- **📨 SEM** (Sistema Eletrônico de Mensagens): começa com a historinha de abertura da Diretoria-Geral. Toda noite
  chega o resumo do dia (como foi cada evento, um destaque da equipe e o ponto de atenção). A Administração cobra
  quando muitos pedidos ficam sem atendimento ("o seu setor está pequeno demais") e quando o setor só cresce em
  pessoas e não moderniza os equipamentos. A aba mostra quantas mensagens estão sem ler.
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

- **O dia**: tem 3 turnos de operação, 🌅 manhã, ☀️ tarde e 🌙 noite, e o jogo segue o calendário
  de verdade (de segunda a domingo; no fim de semana os eventos são mais raros e só de alguns tipos).
  1. **Planejamento**: a agenda de hoje já está lançada nos espaços (aparece no mapa e na aba Agenda).
     Escale a equipe de cada evento e o suporte de cada turno. A janela mostra a satisfação esperada,
     os recursos e os riscos (chance de atraso...). **Cada servidor trabalha só um turno por dia**, num evento ou no suporte.
  2. **Começar o dia**: os turnos rodam um depois do outro. Quem trabalha naquele turno vai até o
     espaço (ou sai de van pela doca), o evento acontece e o resultado aparece em cima da sala.
     Dá para adiantar o turno. Pode dar microfonia, live caindo, câmera filmando o teto...
     Eventos bons dão reputação, Reconhecimento e experiência (os servidores melhoram com o tempo).
  3. **Fim do dia**: resumo do dia e a agenda de amanhã é lançada. Volta para o planejamento.
- **Satisfação do organizador**: cada evento termina com o organizador 😍 Encantado, 🙂 Satisfeito,
  😐 Insatisfeito ou 😠 Furioso, conforme o desempenho da equipe. É ela que dá reputação e Reconhecimento.
- **Recursos** (já se sabe no planejamento, aparecem como ícones no evento; as bolinhas são a dificuldade):

  | Recurso | Dificuldade | Quem dá conta |
  | --- | --- | --- |
  | 💻 Participação remota | média | Vídeo + Foco |
  | 🎸 Apresentação musical simples | média | Áudio |
  | 🎻 Apresentação musical complexa | difícil | Áudio + Projetos |
  | 🎧 Palestrante com headset | média | Áudio |
  | 🖼️ Poucas mídias | fácil | Vídeo |
  | 🎞️ Mídias | média | Vídeo + Organização |
  | 📚 Muitas mídias | difícil | Vídeo + Organização |
  | 📹 Gravação | fácil | Vídeo |
| 📦 Carregar a van (só externos) | fácil, média ou difícil (pequeno, médio, grande) | Organização (+ Projetos no grande) |

  O melhor servidor da equipe para cada recurso tenta dar conta (com cansaço e equipamento pesando).
  Ao escalar, o ícone fica verde (dá conta), laranja (no sufoco) ou vermelho (não dá conta).
- **Imprevistos** (durante o evento): 📎 mídia de última hora (média), 🎤 apresentação musical de última
  hora (difícil, ou muito difícil se for complexa), 🔊 falha de áudio e 📺 falha de vídeo (simples ou complexa).
  O **🛟 suporte do turno** são servidores escalados de plantão, que esperam na sala do SUAV até
  o gestor mandar. Os imprevistos de um turno acontecem ao mesmo tempo.
- **Eventos externos**: não têm imprevistos nem decisão do gestor durante o evento. O que conta é o que
  já se sabe no planejamento: 📦 **carregar a van** (Organização; mais difícil quanto maior o evento, e no
  grande também Projetos) e os recursos para operar. Escale quem dá conta deles.
- **Cabines e postos**: cada cabine do Plenário e do Auditório tem um 🎙️ posto de áudio e um 🎥 posto
  de vídeo e cabe até 3 servidores. As salas multiuso têm um 🎛️ posto unificado (áudio e vídeo juntos) e
  cabem até 2. Ao escalar, cada servidor senta no posto que combina com ele (dá para trocar), e quem sobra
  fica de 🙋 apoio. Quem está no posto é quem conta de verdade naquela área; posto vazio derruba a satisfação.
  Os externos não têm cabine: têm posto de áudio e de vídeo, e o limite é o da equipe do evento.
- **Quem resolve o imprevisto é o gestor**: no meio do turno o relógio para e aparece a janela do imprevisto.
  Você escolhe quem vai: o 🛟 suporte (vem da sala do setor, rápido), o 🙋 apoio do próprio evento,
  🏃 alguém de **outro espaço** do mesmo turno (demora mais e, se for operador, a operação de lá fica
  descoberta) ou um operador do próprio evento, que larga o posto (no multiuso, áudio e vídeo ficam sem ninguém).
  Cada opção mostra se a pessoa dá conta. Suporte e gente de outro espaço atendem um imprevisto cada.
  Se você não escolher, a equipe do evento se vira sozinha (o suporte não sai da sala sem ordem sua).
- **Música**: apresentações musicais (planejadas ou de última hora) são bem mais comuns no Plenário e no Auditório.
- **Eventos de dois turnos**: alguns eventos (seminários, sessões, externos grandes) ocupam dois
  turnos seguidos no mesmo espaço. Eles aparecem como 1ª e 2ª parte, cada uma com a sua equipe.
- **⭐ Reconhecimento**: cada evento rende Reconhecimento conforme o tamanho e a qualidade
  (Impecável vale tudo, Bom 60%, Deu pro gasto 25%, Desastre nada). No fim do mês a Mesa Diretora
  ainda dá um bônus conforme a reputação. Não tem salário nem verba: é tudo Reconhecimento.
- **😊 Felicidade**: cada servidor tem um nível de felicidade de 0 a 100 (começa em 70), que aparece na
  ficha e na escala. Por enquanto nada muda a felicidade e ela não afeta o jogo; as regras vêm depois.
- **Equipe**: traga servidores novos para o setor (novos nomes todo mês; cada um a mais custa 35% mais,
  até 10), mande para cursos (⭐ 30, 3 dias na sala de Treinamento, +2 no atributo) ou dispense.
- **🛠️ Projetos de evolução**: cada espaço (Plenário, Auditório, cada Multiuso e o kit dos externos) tem o seu
  equipamento, e todos começam no nível 1 de cada linha. Para evoluir é preciso:
  1. o **recurso**: ⭐ Reconhecimento trocado por dinheiro (espaços menores custam menos);
  2. o **projeto**: elaborado no 📐 **posto de projeto** da sala do SUAV. Na aba Agenda, escale até 2 servidores por
     turno no projeto (em vez de operar). Cada turno rende o atributo 📐 Projetos de quem está lá; com dois, anda no dobro.
  O posto faz um projeto de cada vez, e não dá para pular nível (o painel COB só depois do SMD, que só vem depois do laser).
  Linhas e níveis (nomes provisórios; preços do Plenário e do Auditório):

  | Área | Linha | Níveis |
  | --- | --- | --- |
  | 🎙️ Áudio | 🎛️ Mesa de som | mesa analógica com fader chiando → mesa digital de 32 canais (⭐ 120) → console digital com processamento integrado (⭐ 300) |
  | 🎙️ Áudio | 🎤 Microfones sem fio | sem fio que come pilha AA → sem fio digital profissional (⭐ 120) → nível Super Bowl (⭐ 300) |
  | 🎙️ Áudio | 🎙️ Microfones com fio | microfone de karaokê com mau contato → dinâmico profissional (⭐ 100) → microfones de mesa padrão ONU (⭐ 260) |
  | 🎥 Vídeo | 🖥️ Exibição | projetor com lâmpada gasta → projetor a laser (⭐ 100) → painel LED SMD (⭐ 220) → painel LED COB fine pitch (⭐ 420) |
  | 🎥 Vídeo | 💻 Computador | PC 486 com Windows 95 → desktop i5 que veio na licitação (⭐ 100) → workstation com placa de vídeo de ponta (⭐ 260) |
  | 🎥 Vídeo | 🔀 Distribuição de sinal | splitter HDMI do AliExpress → switch de vídeo (⭐ 120) → processadora de vídeo (⭐ 300) |

  Todas as cabines têm computador (no posto de vídeo, e no posto unificado do multiuso, junto com a mesa de som).
  A **sala do SUAV** também tem o seu: o computador do posto de projeto, que acelera todos os projetos (×1; ×1,3; ×1,6).
  Cada linha soma na sua área naquele espaço e ajuda nos recursos e imprevistos que usam aquele equipamento
  (headset usa os microfones sem fio; música usa a mesa e os microfones; mídias usam a exibição e o sinal; gravação e
  participação remota usam o sinal). Quanto mais evoluído o equipamento do espaço, menos problemas: as falhas técnicas ficam mais raras e mais simples, e os problemas operacionais (mídia e música de última hora) aparecem menos, porque o equipamento novo dá conta sem virar imprevisto.
- **Reputação**: sobe com eventos bons e abre eventos maiores (e o cargo do gestor). Esfria um
  pouco todo mês, e quanto mais famoso o setor, mais a Casa exige.
- **Fim**: o ano vai de 1º de fevereiro até o recesso, em 18 de dezembro. Perde quem zerar a reputação.

## O prédio

| No mapa | O que é | Eventos |
| --- | --- | --- |
| Multiuso 1 a 5 | fileira de cima, cada uma com mesa de 4 lugares (microfones gooseneck), plateia de 20 (4 fileiras de 5) e cabine azul no canto | Reunião de Comissão, Coletiva de Imprensa |
| Plenário | à direita, mesa de 5 lugares e 3 fileiras de bancadas na diagonal de cada lado, viradas para a mesa; cabine no canto de baixo | Sessão Ordinária, Sessão Solene |
| Auditório | embaixo, cabine alta à esquerda e palco à direita, com as cadeiras viradas para o palco | Seminário, Audiência Pública |
| Portaria | ponta esquerda do corredor | |
| Saída para carros | à esquerda, onde fica a van | Eventos externos: a equipe busca os cases na oficina, carrega a van e sai |
| Sala do SUAV | embaixo: sala do gestor, oficina de reparos (também depósito dos cases) e treinamento (com a mesa do instrutor) | onde a equipe fica quando não tem evento |

Na sala do SUAV tem uma estação de trabalho para cada pessoa da equipe (aparecem conforme a equipe cresce) e duas
mesas de projeto fixas, na frente da sala do gestor, onde se fazem os projetos de evolução.
Cada espaço tem tela: nas multiuso, atrás da mesa; no plenário e no auditório, uma de cada lado da mesa diretora,
com o projetor pendurado no teto. Tela de projeção nos níveis 1 e 2 de Exibição e painel de LED nos níveis 3 e 4.

O mapa fica limpo: cada sala mostra só o nome. Quando tem evento, aparece um botão ⓘ que abre a informação.
Imprevistos viram um ❗ em cima da sala: clicar mostra o que houve e quem pode resolver; quando o turno fecha, o ❗ some.

As cabines têm meia parede de vidro. As grandes (plenário e auditório) têm 3 assentos: mesa de som, PC e apoio.
As das multiuso têm 2: mesa e PC. Um operador dá conta das duas e, se tiver um segundo, ele senta no PC.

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
