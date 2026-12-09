# SUAV: lógica completa do jogo

Este arquivo descreve todas as regras do jogo em português, com as fórmulas, e mostra em que arquivo do código cada regra fica.

## Como comentar e propor mudanças

Não precisa saber programar. Escreva em português, do jeito que você explicaria numa conversa.

Há dois jeitos de mandar uma proposta:

- **Issue no GitHub.** Abra uma [issue nova](https://github.com/willyferraz/jogos-do-leo/issues/new), uma por ideia. Precisa de uma conta gratuita no GitHub.
- **Mensagem direta para o Willy.** Mande por mensagem, citando a seção deste arquivo.

**Uma ideia por proposta.** Assim cada uma pode ser discutida, aceita ou descartada separadamente.

Uma boa proposta responde a quatro perguntas:

- **Quando acontece?** Em que momento, em que espaço e com que chance.
- **O que acontece?** O que o jogador vê.
- **O que o jogador pode fazer?** As escolhas, se houver.
- **Qual o efeito?** O que sobe ou desce: qualidade, reputação, ⭐ Reconhecimento, energia, felicidade.

Não precisa acertar os números. Escreva "perde um pouco" ou "perde muito", e o ajuste é feito testando.

**Exemplo:**

> Queda de energia. Acontece em 3% dos turnos, na Casa toda. Todos os eventos internos do turno param por um tempo. O gestor escolhe entre esperar o gerador (−10 de qualidade em todos) ou mandar alguém religar o nobreak da cabine (teste de Reparo, dif. 3). Se falhar, os eventos perdem 20 de qualidade e a reputação cai 2.

As propostas viram regra no código, com teste automático.

## Onde fica no GitHub

Tudo fica na pasta [`suav/`](https://github.com/willyferraz/jogos-do-leo/tree/claude/project-thread-56zfrz/suav) do repositório.

| Arquivo | O que tem |
| --- | --- |
| [src/logica/jogo.js](src/logica/jogo.js) | Todas as regras: agenda, escala, qualidade, preparação do evento, imprevistos, resultado, dia e turno. São funções puras, sem tela. **É aqui que entram eventos inesperados, interrupções e penalidades.** |
| [src/logica/dados.js](src/logica/dados.js) | Todo o conteúdo e os números de equilíbrio: atributos, locais, tipos de evento, dificuldades, recursos, imprevistos, textos e evoluções. |
| [src/main.js](src/main.js) | A interface. Chama as funções de `jogo.js`, mostra as janelas, pausa o turno quando há imprevisto e liga os ❗ do mapa. |
| [src/mapa/](src/mapa) | Só o visual: a planta do prédio (`planta.js`) e o desenho isométrico (`iso.js`). Não decide nada do jogo. |
| [tests/jogo.test.js](tests/jogo.test.js) | Os testes automáticos (`npm test`). Toda regra nova deve ganhar um teste aqui. |
| [README.md](README.md) | Como rodar o jogo e uma visão geral. |

Para rodar: `cd suav && npm install && npm run dev`.

O sorteio tem semente (`criarSorteio(semente)`), então a mesma partida pode ser repetida nos testes. No navegador, `window.suav` dá acesso ao estado do jogo para depurar.

## Visão geral e ciclo do dia

O jogador é o gestor do SUAV, o setor de audiovisual de uma Casa Legislativa. O ano vai de segunda, 1º de fevereiro de 2027, até o recesso, em 18 de dezembro. O gestor escala servidores nos eventos que a Casa pede e decide onde gastar a moeda do jogo.

Os números principais do estado (`novoJogo`):

- ⭐ **Reconhecimento** é a moeda do jogo.
  - Começa em 60.
  - Vem dos eventos bem feitos e do bônus mensal.
  - Paga contratações, cursos e projetos.
- **Reputação** vai de 0 a 100.
  - Começa em 10.
  - Libera tipos de evento maiores e aumenta a exigência.
  - Se chegar a 0, é derrota.
  - No recesso, é vitória, com um título conforme a reputação, de "Gestor em teste" a "Lenda do Audiovisual".
- **Equipe**: começa com 3 servidores e chega a no máximo 10.
- **Equipamentos**: cada espaço tem um nível em cada linha de evolução. Tudo começa no nível 1.

### Planejamento, operação e fechamento do dia

1. **Planejamento** (`fase: 'planejamento'`). O gestor vê a agenda do dia e escala as pessoas nos eventos, no plantão de suporte e no posto de projeto. Cada servidor trabalha **um turno só por dia**.
2. **Operação** (`iniciarDia`). Rodam os 3 turnos: manhã, tarde e noite. Cada turno passa por três passos:
   - `abrirTurno`: os eventos do turno começam, e saem os atrasos, os incidentes e os imprevistos (`prepararEvento`). Se houver imprevisto, a tela pausa e mostra um ❗ no mapa.
   - O gestor clica no ❗ e escolhe quem resolve cada imprevisto (`designarImprevisto`). Se não escolher, a equipe do evento se vira (`escolhaPadrao`).
   - `fecharTurno`: os eventos terminam e sai o resultado (`concluirEvento`). O posto de projeto trabalha. Quem ficou na sala descansa, com +8 de energia.
3. **Fechamento** (`fecharDia`), depois da noite. Ele recupera a energia, termina os cursos, faz a virada de mês, confere o fim de jogo, lança a agenda de amanhã e manda as mensagens do SEM.

```
Planejamento → [Manhã: abrir → ❗ decisões → fechar] → [Tarde …] → [Noite …] → fecharDia → próximo dia
```

## Servidores

Cada servidor tem 8 atributos, de 1 a 10 (`ATRIBUTOS`, em dados.js):

| Atributo | Efeito no jogo |
| --- | --- |
| 🎯 Foco | Menos imprevistos. A média de Foco da equipe multiplica a chance de imprevisto. |
| 🤝 Relacionamento | O melhor da equipe segura a perda de reputação (a partir de 5) e aumenta o ganho (a partir de 8). |
| 🎙️ Áudio | Cobre a área de áudio e os desafios de áudio. |
| 🎥 Vídeo | Cobre a área de vídeo e os desafios de vídeo. |
| 🔧 Reparo | Entra nas falhas técnicas, em média com Áudio ou Vídeo. |
| 📐 Projetos | Cobre a área de projetos dos eventos grandes e dá a velocidade do posto de projeto. |
| 🗂️ Organização | Faz gastar menos energia e carregar melhor a van. |
| ⏰ Pontualidade | A chance de atraso é (9 − Pontualidade) × 4%. Quem atrasa rende metade. |

Outros campos do servidor:

- **Energia** (de 0 a 100) multiplica quase tudo.
  - Nas áreas, pesa `0,5 + energia/200` (de 50% a 100%).
  - Nos desafios, pesa `0,6 + energia/250` (de 60% a 100%).
  - Cada evento gasta `cansaço do tipo × (1,15 − Organização × 0,04)`.
  - O plantão de suporte gasta 6, mais 10 por chamado atendido.
  - O posto de projeto gasta 12.
  - Quem não trabalhou no turno recupera 8.
  - A noite recupera 25. No fim de semana, quem folgou recupera 45.
- **XP**
  - Cada evento dá XP nas áreas da demanda do tipo, mais 3 de Foco.
  - Quem resolveu um imprevisto ganha 6 de Reparo.
  - O atributo sobe 1 ponto ao juntar `20 + atributo × 10` de XP.
- **Curso** (`treinar`)
  - Custa ⭐ 30.
  - O servidor fica 3 dias fora da escala e volta com +2 no atributo.
  - Pontualidade não se aprende em curso.
- **Contratação**
  - Custa o `custo` do candidato × (1 + 35% por servidor acima de 3).
  - Chegam 3 candidatos novos por mês.
- **Felicidade** (de 0 a 100) existe no estado e começa em 70, mas ainda **não tem regra nenhuma**. É um ponto em aberto.

## Espaços, eventos e agenda

### Espaços (`LOCAIS`)

| Local | Eventos por turno | Postos de operação | Cabe na cabine |
| --- | --- | --- | --- |
| Plenário (`p`) | 1 | áudio + vídeo | 3 |
| Auditório (`a`) | 1 | áudio + vídeo | 3 |
| Multiuso (`1` a `5`) | 5 salas | 1 posto de áudio e vídeo | 2 |
| Externo (van) | até 3 | áudio + vídeo | sem cabine |

### Tipos de evento (`TIPOS_EVENTO`)

Cada tipo de evento define:

- a demanda por área;
- a equipe [mínimo, máximo];
- a reputação mínima para aparecer (`repMin`);
- o prêmio e o cansaço;
- o peso no sorteio e a chance de cair em cada turno;
- se pode cair no fim de semana;
- a chance de ocupar dois turnos.

| Tipo | Local | Demanda (áudio/vídeo/projetos) | Equipe | Rep. mín. | Prêmio |
| --- | --- | --- | --- | --- | --- |
| Reunião de Comissão | multiuso | 6 / 5 / – | 1–2 | 0 | 2 |
| Coletiva de Imprensa | multiuso | 5 / 6 / – | 1–2 | 0 | 1 |
| Externo pequeno | externo | 5 / 6 / – | 1–2 | 5 | 2 |
| Seminário | auditório | 8 / 7 / – | 2–3 | 10 | 2 |
| Audiência Pública | auditório | 9 / 9 / – | 2–3 | 15 | 3 |
| Externo médio | externo | 8 / 9 / 5 | 2–3 | 20 | 3 |
| Sessão Ordinária | plenário | 12 / 12 / 4 | 3 | 25 | 4 |
| Sessão Solene | plenário | 11 / 12 / 8 | 2–3 | 40 | 5 |
| Externo grande | externo | 12 / 12 / 10 | 4–5 | 45 | 6 |

### Como a agenda é lançada (`gerarAgenda`)

A agenda de amanhã sai no fim de hoje.

- **Quantos eventos a Casa pede** (`demandaDoDia`):
  - Dia útil: de 1 a 3, mais 1 a cada 3 semanas de jogo, mais 1 a cada 40 de reputação.
  - Fim de semana: chance de 45% de ter 1 ou 2 eventos. A chance cresce 0,5% por semana.
- O tipo é sorteado pelo `peso`, entre os tipos liberados pela reputação.
- **Capacidade**
  - A agenda só aceita o evento se a soma das equipes mínimas couber no número de servidores disponíveis.
  - Quem está em curso não conta como disponível.
  - Evento de dois turnos conta a equipe duas vezes.
- **Demanda reprimida**
  - Cada evento que não coube soma 1 em `reprimida`.
  - Com 4 ou mais, a Administração manda uma bronca no SEM, no máximo uma vez a cada 7 dias, e o contador zera.
  - Na virada da semana, o contador cai pela metade.
- **Turno e sala**
  - O jogo sorteia o turno preferido do tipo. Se o espaço estiver ocupado, tenta outro turno.
  - Evento de dois turnos vira duas partes, cada uma com a sua equipe. Se cair à noite, ele começa à tarde.
- **Recursos** (`sortearRecursos`)
  - Cada tipo tem chances de pedir recursos que já se conhecem no planejamento: participação remota, música, mídias, gravação, headset ou carregar a van.
  - Entra só um recurso de cada grupo (mídias, música), sempre o mais difícil.

### Dificuldade dos desafios (`DIFICULDADES`)

Recursos e imprevistos têm dificuldade de 1 a 4. Cada dificuldade tem um alvo e uma perda de qualidade para os resultados parcial e falhou:

| Dif. | Nome | Alvo | Perda parcial | Perda falhou |
| --- | --- | --- | --- | --- |
| 1 | fácil | 4 | 3 | 8 |
| 2 | média | 6 | 5 | 12 |
| 3 | difícil | 8 | 8 | 18 |
| 4 | muito difícil | 10 | 10 | 24 |

O alvo real cresce com a fama: `alvo × (1 + reputação/300)`.

O resultado depende da força do servidor:

- **ok**: força ≥ alvo;
- **parcial**: força ≥ alvo − 2;
- **falhou**: abaixo disso.

## Escala, postos e cobertura

### Escala (`alternarEscala`)

- A escala só pode ser feita no planejamento.
- Cada servidor tem um turno por dia, seja em evento, suporte ou projeto (`tecnicoLivre`).
- O máximo de pessoas no evento é o menor entre a equipe máxima do tipo e o tamanho da cabine (`maxEquipe`).
- Ao entrar, o servidor senta no posto livre em que ele é melhor.
- Se não sobrar posto, ele fica de **apoio** (palco, microfones, câmeras).
- O gestor pode trocar as pessoas de posto com `definirPosto`.

### Plantão de suporte (`alternarSuporte`)

São servidores de plantão na sala do setor durante um turno. Eles não estão em evento nenhum, mas podem ser chamados para resolver imprevistos de qualquer espaço interno naquele turno. É a resposta rápida.

### Cobertura da área (`coberturaArea`)

A cobertura é calculada para cada área da demanda (áudio, vídeo, projetos):

- O **valor de cada pessoa** é `atributo da área × (0,5 + energia/200) × (0,5 se atrasou)`.
- **Quem está num posto** conta 100% se o posto cobre a área e 25% se não cobre. O posto de áudio e vídeo da multiuso cobre as duas áreas.
- **Quem está de apoio** conta com pesos 0,6, 0,35, 0,2 e 0,1, do melhor para o pior (`PESOS_APOIO`).
- **O equipamento do espaço** soma os bônus das linhas da área (`bonusEquipamento`). A área de projetos não tem equipamento.

### Exigência e previsão (`previsao`)

- A **exigência** é `1 + reputação/110 + semanas × 0,01`. Quanto mais famoso o setor e mais tarde no ano, mais a Casa exige.
- A **nota da área** é `min(1, cobertura / (demanda × exigência))`.
- A **qualidade prevista** é a média das notas, ponderada pela demanda, × 100. Depois vêm os descontos:
  - −15 por pessoa que falta para o mínimo da equipe;
  - a perda de cada **recurso** em que o melhor escalado não dá conta (veja "Dificuldade dos desafios");
  - sem ninguém escalado, a qualidade fica em no máximo 10.
- A tela mostra essa barra antes do evento.
- Junto da barra aparecem avisos de risco, que não entram nela:
  - a chance de alguém atrasar;
  - o Foco médio;
  - o melhor Reparo;
  - o melhor Relacionamento;
  - a Organização média.

### Força num desafio (`forcaNoDesafio`)

Esta fórmula vale para os recursos e para os imprevistos:

`média dos atributos testados × (0,6 + energia/250) × (0,5 se atrasou) + bônus do equipamento`

O bônus do equipamento é a média dos bônus das linhas envolvidas no desafio × 1,5.

## Quando o evento começa: atrasos, incidentes e imprevistos

Tudo isso acontece em `prepararEvento`, que `abrirTurno` chama para cada evento do turno. É a parte principal para quem for mexer em eventos inesperados.

### 1. Atrasos (⏰ Pontualidade)

Cada escalado tem chance de atraso `chanceAtraso = max(0, (9 − Pontualidade) × 0,04)`. Com Pontualidade 9 ou 10, nunca atrasa. Com Pontualidade 1, atrasa em 32% das vezes.

Quem atrasa:

- rende metade na cobertura e nos desafios;
- não pode ser chamado para resolver imprevisto;
- gera um incidente de texto com peso 3, ou seja, −3 de qualidade.

### 2. Eventos externos são diferentes

Os externos não têm imprevisto nem decisão do gestor durante o evento. Conta só o que foi planejado: carregar a van (um recurso de Organização) e os outros recursos. Se a van falhar, aparece um texto de esquecimento. A perda já está no recurso.

### 3. Incidente de projetos

Se o tipo tem demanda de projetos, a chance desse incidente é `(1 − nota de projetos) × 0,8`. Se acontecer, ele tem peso 8 ("o roteiro mudou três vezes").

### 4. Imprevistos (`IMPREVISTOS`)

Os imprevistos são desafios que precisam de alguém para resolver.

| Imprevisto | Dif. | Testa | Equipamento envolvido |
| --- | --- | --- | --- |
| Mídia de última hora | 2 | Vídeo, Organização | exibição, sinal, computador |
| Música de última hora (simples) | 3 | Áudio | mesa, mic sem fio |
| Música de última hora (complexa) | 4 | Áudio, Projetos | mesa, mic sem fio, mic com fio |
| Falha de áudio (simples / complexa) | 2 / 3 | Áudio, Reparo | mesa, mics |
| Falha de vídeo (simples / complexa) | 2 / 3 | Vídeo, Reparo | sinal, exibição |

As chances são sorteadas para cada evento. Nas fórmulas, `evo` é o quanto a área já evoluiu no espaço: 0 quando tudo está no nível 1 e 1 quando tudo está no máximo.

- O **fator de Foco** é `1,25 − Foco médio × 0,07`.
  - Com Foco 10 ele vale 0,55, e com Foco 2, 1,11.
  - Ele multiplica só as falhas técnicas.
- **Mídia de última hora**: a chance é `(0,10 + 0,10 se o evento tem mídias) × (1 − 0,6 × evo vídeo)`.
- **Música de última hora**: a chance é `chance do local × (1 − 0,5 × evo áudio)`.
  - A chance do local é 10% no Plenário e no Auditório, 4% nos externos e 2% na multiuso.
  - A Sessão Solene soma 6%.
  - Em 35% das vezes, a música é complexa.
- **Falha técnica**: há uma chance para áudio e outra para vídeo.
  - A chance é `((1 − nota da área) × 0,6 + 0,1 − 0,08 × evo) × fator de Foco`.
  - A chance de ser complexa é `0,45 − 0,3 × evo`.
  - Por isso, equipe fraca na área e equipamento velho quebram mais.

Um evento pode ter vários imprevistos ao mesmo tempo, até 4: mídia, música, áudio e vídeo. Cada um ganha um texto sorteado de `INCIDENTES` ou da sua própria lista.

Tudo fica guardado em `ev.andamento = { atrasados, incidentes, imprevistos, cedidos }`.

## Quem resolve o imprevisto: decisão do gestor e penalidades

Quando há imprevistos no turno, o jogo pausa e mostra um ❗ vermelho na sala. O gestor clica no ❗ e escolhe quem vai resolver. Depois que alguém é escolhido, o ❗ fica âmbar. O gestor também pode deixar para depois e clicar em "Seguir o turno ▶".

### As quatro origens possíveis (`opcoesDe`)

As opções aparecem nesta ordem. Dentro de cada origem, o mais forte vem primeiro.

| Origem | Quem é | Força | Custo escondido |
| --- | --- | --- | --- |
| **suporte** | O plantão do turno, que vem da sala do setor | normal | Atende só 1 imprevisto no turno e gasta +10 de energia. |
| **apoio** | Quem está de apoio no próprio evento | normal | Nenhum. É a escolha "grátis". |
| **outro** | Alguém de outro espaço interno, no mesmo turno | −1,5 (`DEMORA_OUTRO_ESPACO`) | Atende só 1 imprevisto e põe +2 de perda no evento que recebeu a ajuda. Se a pessoa era operador, o posto dela fica descoberto **no outro evento**. |
| **operador** | Um operador do próprio evento larga o posto | normal | A área do posto fica descoberta neste evento. |

Regras:

- Quem chegou atrasado não aparece na lista.
- Os externos não recebem nem cedem gente.
- Quem já está resolvendo algo no próprio espaço não sai de lá.

### Sem decisão (`escolhaPadrao`)

Se o gestor não escolher ninguém, a equipe do evento se vira:

- vai o melhor do apoio, se ele estiver a até 2 pontos do melhor operador;
- senão, vai o melhor operador, que deixa o posto descoberto;
- sem ninguém disponível, o imprevisto falha.

### Resultado e penalidade de cada imprevisto (`concluirEvento`)

- A força final é `valor da opção + sorteio de −1 a +1`, comparada com o alvo da dificuldade.
- A **perda de qualidade do imprevisto** depende do resultado:
  - Com resultado ok, a perda é 2. Mesmo resolvido, o imprevisto atrapalha um pouco.
  - Com resultado parcial ou falhou, a perda vem da tabela de dificuldades. Por exemplo, dif. 3 parcial perde 8, e falhou perde 18.
  - Cada área descoberta por um operador que largou o posto soma +4, ou +8 se ele era o único da equipe. Cada posto conta uma vez só, mesmo que o mesmo operador resolva dois imprevistos.
  - A ajuda de outro espaço soma +2.
- **O evento que cedeu alguém também é penalizado.**
  - Ele ganha um incidente como "Fulano saiu para ajudar em X e o áudio ficou sem operação".
  - O peso é 4 por área descoberta.
  - Por isso, `fecharTurno` conclui por último os eventos que cederam gente.

### Exemplos de decisão

- **Falha de vídeo na Reunião de Comissão.** A sala 2 tem 1 pessoa no posto de áudio e vídeo.
  - Se o gestor manda o operador, a perda é +8, porque ele é o único da equipe, mais a perda da falha se der errado.
  - Se chama o suporte, a perda é só a da falha.
- **Duas salas com problema e um suporte só.** O suporte vai para uma das salas. A outra tem duas saídas:
  - puxar um apoio do Plenário, com −1,5 de força e +2 de perda;
  - deixar a própria equipe se virar.

## Resultado do evento

Isto também acontece em `concluirEvento`:

1. **Qualidade final**: `qualidade prevista (já com os recursos) − soma dos pesos dos incidentes − soma das perdas dos imprevistos + sorteio de −3 a +3`. O resultado fica entre 0 e 100.
2. **Conceito**, que é a satisfação de quem pediu o evento:
   - 85 ou mais: 😍 Encantado.
   - 70 a 84: 🙂 Satisfeito.
   - 50 a 69: 😐 Insatisfeito.
   - Abaixo de 50: 😠 Furioso.
3. **Reputação**: a variação depende do conceito e do prêmio do tipo de evento.
   - Encantado: `+ arredondar para cima (prêmio / 2)`.
   - Satisfeito: +1 se o prêmio for 4 ou mais. Senão, 0.
   - Insatisfeito: 0.
   - Furioso: `− prêmio`. Uma Sessão Solene furiosa custa −5, e um Externo grande, −6.
4. **🤝 Relacionamento**, do melhor da equipe nesse atributo:
   - Se a reputação ia cair e ele tem 5 ou mais, a queda diminui em `(Relacionamento − 3) / 2`, arredondado para baixo. A queda nunca vira ganho.
   - Se a reputação ia subir e ele tem 8 ou mais, ela sobe +1, e o setor ganha +5 de Reconhecimento.
5. **⭐ Reconhecimento ganho**: `prêmio × 5 × fator`. O fator é 1 para Encantado, 0,6 para Satisfeito, 0,25 para Insatisfeito e 0 para Furioso.
6. **Energia e XP** da equipe mudam como explicado em "Servidores". Num evento Encantado, sai um elogio de texto.
7. O resultado vai para o `historico`, que guarda no máximo 60 itens, e para o relatório do dia.

### Virada de mês e fim de jogo (`fecharDia`)

- Na virada do mês:
  - a Mesa Diretora dá um bônus de ⭐ `reputação / 2`;
  - a reputação cai 5, porque a Casa sempre quer mais;
  - chegam 3 candidatos novos.
- Reputação 0 é derrota. Chegar ao recesso é vitória.

### O que ainda não existe

Hoje não há penalidade direta para:

- evento sem ninguém, além da qualidade baixa (no máximo 10);
- evento cancelado;
- reclamação formal;
- perda de Reconhecimento.

O Reconhecimento só diminui quando o gestor gasta.

## Equipamentos, evoluções e projetos

Cada espaço tem o seu próprio equipamento: o Plenário, o Auditório, cada uma das 5 multiuso, o kit dos externos e a sala do SUAV. São 6 linhas de equipamento, e cada uma dá um bônus por nível (`EVOLUCOES`):

| Linha | Área | Bônus por nível | Preço (⭐) |
| --- | --- | --- | --- |
| Mesa de som | áudio | 0,7 / 2 / 3,5 | – / 120 / 300 |
| Mic sem fio | áudio | 0,7 / 2 / 3,5 | – / 120 / 300 |
| Mic com fio | áudio | 0,7 / 2 / 3,5 | – / 100 / 260 |
| Exibição | vídeo | 1 / 2 / 3,5 / 5 | – / 100 / 220 / 420 |
| Computador | vídeo | 0,7 / 2 / 3,5 | – / 100 / 260 |
| Distribuição de sinal | vídeo | 1 / 2,5 / 4,5 | – / 120 / 300 |

O equipamento entra em três lugares:

1. Na **cobertura da área**, com a soma dos bônus das linhas da área.
2. Nos **desafios**, com a média das linhas envolvidas × 1,5.
3. Na **chance de imprevisto**. Quanto mais evoluída a área (`evolucaoDaArea`), menos falhas, menos falhas complexas e menos mídia ou música de última hora.

### Como evoluir

- O gestor paga o preço × o fator do espaço (`iniciarProjeto`). O fator é:
  - 1 no Plenário e no Auditório;
  - 0,5 em cada multiuso;
  - 0,7 nos externos;
  - 0,6 na sala do SUAV.
- O projeto precisa ser elaborado no **posto de projeto** da sala do setor.
  - Cabem até 2 servidores por turno.
  - Só um projeto anda por vez.
- O **trabalho total** é `8 × nível × (0,5 + fator/2)`.
- O **rendimento por turno** é `Projetos × (0,5 + energia/200) × velocidade do PC`. O PC da sala do SUAV dá velocidade 1, 1,3 ou 1,6.
- Quem trabalha no projeto gasta 12 de energia e ganha 4 de XP em Projetos.
- Ao concluir, o nível sobe e o mapa muda: a mesa de som troca de estilo, e a tela vira painel de LED.

## SEM, o Sistema Eletrônico de Mensagens

O SEM é a caixa de entrada do gestor. Fica em `estado.sem`, guarda no máximo 80 mensagens, e as mensagens entram por `mensagem()`. Hoje chegam:

- **Boas-vindas** da Diretoria-Geral, no dia 1.
- **Avisos do sistema** (`noticia`): servidor chegou ou saiu, curso começou ou terminou, recurso de projeto garantido, evolução concluída.
- **Relatório do dia**, toda noite, com:
  - o conceito de cada evento;
  - um destaque, que é quem resolveu um imprevisto ou brilhou num evento;
  - um ponto de atenção, se algum evento ficou abaixo de 50%.
- **Cobrança de equipe** da Administração, quando a demanda reprimida chega a 4 ou mais. No máximo uma vez a cada 7 dias.
- **Cobrança de tecnologia**, no máximo uma vez a cada 10 dias, quando três coisas acontecem juntas:
  - a equipe tem 5 ou mais pessoas;
  - ela cresceu mais do que os equipamentos evoluíram;
  - não há projeto em andamento.

O SEM é um bom canal para novos eventos de história, como pedidos de última hora, reclamações formais e advertências.

## Pontos em aberto (onde a ajuda é bem-vinda)

O que o jogo ainda **não** tem, e onde cada coisa entraria no código:

1. **Interrupções no meio do turno.** Hoje todos os imprevistos de um evento saem de uma vez, em `prepararEvento`. Algumas ideias:
   - imprevistos em ondas, como no início, no meio e no fim do evento;
   - um imprevisto que aparece no meio de outro;
   - um evento que estoura o horário e invade o turno seguinte.
2. **Imprevisto não atendido.** Hoje, se o gestor não escolhe ninguém, o jogo decide sozinho (`escolhaPadrao`). Poderia haver um prazo, com a perda crescendo enquanto o ❗ fica vermelho.
3. **Eventos inesperados fora dos eventos.** Nada disto tem regra ainda:
   - pedido de evento extra em cima da hora;
   - servidor que falta ou adoece;
   - equipamento que quebra e fica fora até o conserto;
   - queda de energia ou de internet na Casa toda;
   - visita importante.

   Essas regras entrariam em `abrirTurno` ou em `fecharDia`.
4. **Penalização de falhas mais forte.** Hoje a falha só tira qualidade, e com isso reputação. Algumas ideias:
   - perder ⭐ em evento Furioso;
   - advertência formal no SEM;
   - o solicitante que ficou furioso pede menos eventos, ou fica mais exigente por um tempo;
   - uma sequência de falhas leva a uma auditoria.
5. **Felicidade dos servidores.** O campo existe (começa em 70), mas não faz nada ainda.
   - Ela poderia cair com cansaço, plantão demais e fim de semana trabalhado.
   - Poderia subir com elogio, curso e folga.
   - Felicidade baixa poderia virar falta, atraso ou pedido de transferência.
6. **Memória de quem pediu o evento.** Hoje o `solicitante` é só texto. Ele poderia guardar a satisfação de cada comissão e gabinete.

### Como contribuir sem quebrar nada

- As regras ficam em `jogo.js`, como funções puras que recebem `(estado, sorteio)`. A tela, em `main.js`, só chama essas funções e mostra o resultado.
- Números e textos novos vão em `dados.js`. Um imprevisto novo, por exemplo, é uma entrada nova em `IMPREVISTOS`, com `dif`, `testa`, `equip` e `textos`.
- Use sempre o `sorteio` recebido, nunca `Math.random()`, para os testes poderem repetir a partida.
- Cada regra nova ganha um teste em `tests/jogo.test.js`. Rode `npm test` antes de enviar.
- O caminho mais fácil é descrever a regra em português, com as fórmulas, no estilo deste documento. O Willy passa para o código.
