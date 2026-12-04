// Tudo que é "conteúdo" do jogo fica aqui: áreas, tipos de evento, equipamentos, nomes e incidentes.
// Para mudar o equilíbrio do jogo, normalmente basta mexer nos números deste arquivo.

// Os 8 atributos de cada servidor (de 1 a 10) e o que cada um faz no jogo.
export const ATRIBUTOS = {
  foco: { nome: 'Foco', icone: '🎯', efeito: 'Menos imprevistos durante o evento.' },
  relacionamento: { nome: 'Relacionamento', icone: '🤝', efeito: 'Acalma quem pediu o evento: perde menos reputação quando dá errado e ganha mais quando dá certo.' },
  audio: { nome: 'Áudio', icone: '🎙️', efeito: 'Cuida do som: microfones, mesa, retorno.' },
  video: { nome: 'Vídeo', icone: '🎥', efeito: 'Cuida das câmeras, do corte, da transmissão e do telão.' },
  reparo: { nome: 'Reparo', icone: '🔧', efeito: 'Conserta na hora o que quebra: o imprevisto atrapalha bem menos.' },
  projetos: { nome: 'Projetos', icone: '📐', efeito: 'Planeja os eventos grandes (sessões solenes e externos médios e grandes).' },
  organizacao: { nome: 'Organização', icone: '🗂️', efeito: 'Cansa menos e não esquece equipamento nos eventos externos.' },
  pontualidade: { nome: 'Pontualidade', icone: '⏰', efeito: 'Chega na hora. Quem atrasa rende metade no evento.' },
};
export const LISTA_ATRIBUTOS = Object.keys(ATRIBUTOS);
export const TECNICOS = ['audio', 'video', 'reparo', 'projetos']; // os que pesam mais no salário

// As áreas que um evento pode exigir (são atributos da equipe somados ao equipamento).
export const AREAS = {
  audio: ATRIBUTOS.audio,
  video: ATRIBUTOS.video,
  projetos: ATRIBUTOS.projetos,
};
export const LISTA_AREAS = Object.keys(AREAS);

// Onde os eventos acontecem. Plenário e Auditório: um evento por dia. Multiuso: são 5 salas
// vizinhas, então cabem até 5 eventos no mesmo dia. Externo: a equipe sai de van pela doca.
// postos: os postos de operação da cabine. Plenário, Auditório e externos têm um posto de áudio e
// um de vídeo; as salas multiuso têm um posto só, que opera áudio e vídeo juntos.
export const LOCAIS = {
// cabine: quantos servidores cabem na cabine. Para ter mais gente no evento, só com o suporte
// (vem da sala do setor, rápido) ou puxando alguém de outra cabine (demora mais).
// Externos não têm cabine: o limite é o da equipe do tipo de evento.
  plenario: { nome: 'Plenário', vagas: 1, postos: ['audio', 'video'], cabine: 3 },
  auditorio: { nome: 'Auditório', vagas: 1, postos: ['audio', 'video'], cabine: 3 },
  multiuso: { nome: 'Sala Multiuso', vagas: 5, postos: ['av'], cabine: 2 },
  externo: { nome: 'Evento externo', vagas: 3, postos: ['audio', 'video'], cabine: null },
};

// Os postos de operação. areas: o que fica sem ninguém se o operador sair do posto.
// Quem está escalado mas não está num posto fica de apoio (palco, microfones, câmeras).
export const POSTOS = {
  audio: { nome: 'Posto de áudio', curto: 'Áudio', icone: '🎙️', areas: ['audio'] },
  video: { nome: 'Posto de vídeo', curto: 'Vídeo', icone: '🎥', areas: ['video'] },
  av: { nome: 'Posto de áudio e vídeo', curto: 'Áudio e vídeo', icone: '🎛️', areas: ['audio', 'video'] },
};

// demanda: quanto de cada área o evento precisa (habilidade da equipe + equipamento).
// equipe: [mínimo, máximo] de servidores. repMin: reputação para o evento começar a aparecer na agenda.
// premio: reputação ganha num evento excelente (metade do premio, arredondado para cima; e o Reconhecimento ganho é premio × 5). cansaco: energia que cada servidor gasta.
// turnos: chance de cair de manhã, de tarde e de noite. fds: se pode acontecer no sábado e no domingo.
// doisTurnos: chance de o evento ocupar dois turnos seguidos (cada turno com a sua equipe).
export const TIPOS_EVENTO = {
  comissao: {
    nome: 'Reunião de Comissão', icone: '🗂️', local: 'multiuso',
    demanda: { audio: 6, video: 5 }, equipe: [1, 2], repMin: 0, premio: 2, cansaco: 20, peso: 5, turnos: [6, 4, 0], fds: false,
  },
  coletiva: {
    nome: 'Coletiva de Imprensa', icone: '🗞️', local: 'multiuso',
    demanda: { audio: 5, video: 6 }, equipe: [1, 2], repMin: 0, premio: 1, cansaco: 15, peso: 3, turnos: [6, 4, 0], fds: false,
  },
  externo_p: {
    nome: 'Evento externo pequeno', icone: '🚐', local: 'externo',
    demanda: { audio: 5, video: 6 }, equipe: [1, 2], repMin: 5, premio: 2, cansaco: 30, peso: 2, turnos: [4, 4, 2], fds: true,
  },
  seminario: {
    nome: 'Seminário', icone: '🎓', local: 'auditorio',
    demanda: { audio: 8, video: 7 }, equipe: [2, 3], repMin: 10, premio: 2, cansaco: 25, peso: 3, turnos: [5, 4, 1], fds: false, doisTurnos: 0.5,
  },
  audiencia: {
    nome: 'Audiência Pública', icone: '🗣️', local: 'auditorio',
    demanda: { audio: 9, video: 9 }, equipe: [2, 3], repMin: 15, premio: 3, cansaco: 30, peso: 4, turnos: [4, 4, 2], fds: true, doisTurnos: 0.3,
  },
  externo_m: {
    nome: 'Evento externo médio', icone: '🚐', local: 'externo',
    demanda: { audio: 8, video: 9, projetos: 5 }, equipe: [2, 3], repMin: 20, premio: 3, cansaco: 40, peso: 2, turnos: [4, 3, 3], fds: true, doisTurnos: 0.3,
  },
  plenario: {
    nome: 'Sessão Ordinária', icone: '🏛️', local: 'plenario',
    demanda: { audio: 12, video: 12, projetos: 4 }, equipe: [3, 3], repMin: 25, premio: 4, cansaco: 35, peso: 4, turnos: [2, 8, 0], fds: false, doisTurnos: 0.4,
  },
  solene: {
    nome: 'Sessão Solene', icone: '🎖️', local: 'plenario',
    demanda: { audio: 11, video: 12, projetos: 8 }, equipe: [2, 3], repMin: 40, premio: 5, cansaco: 40, peso: 2, turnos: [1, 2, 7], fds: true,
  },
  externo_g: {
    nome: 'Evento externo grande', icone: '🚐', local: 'externo',
    demanda: { audio: 12, video: 12, projetos: 10 }, equipe: [4, 5], repMin: 45, premio: 6, cansaco: 50, peso: 1, turnos: [2, 3, 5], fds: true, doisTurnos: 0.6,
  },
};

// ---------- Recursos e imprevistos ----------
// Dificuldades: o "alvo" é quanto o melhor servidor precisa somar (atributo + equipamento) para dar conta.
// perda: quanto a satisfação do organizador cai se der errado [parcial, falhou].
export const DIFICULDADES = {
  1: { nome: 'fácil', alvo: 4, perda: [3, 8] },
  2: { nome: 'média', alvo: 6, perda: [5, 12] },
  3: { nome: 'difícil', alvo: 8, perda: [8, 18] },
  4: { nome: 'muito difícil', alvo: 10, perda: [10, 24] },
};

// Recursos que o evento vai precisar (já se sabe no planejamento). testa: atributos usados.
// grupo: só um recurso de cada grupo por evento.
export const RECURSOS = {
  remota: { nome: 'Participação remota', icone: '💻', dif: 2, testa: ['video', 'foco'], equip: ['sinal', 'computador'] },
  musica_simples: { nome: 'Apresentação musical simples', icone: '🎸', dif: 2, testa: ['audio'], equip: ['mesa', 'micComFio'], grupo: 'musica' },
  musica_complexa: { nome: 'Apresentação musical complexa', icone: '🎻', dif: 3, testa: ['audio', 'projetos'], equip: ['mesa', 'micComFio', 'micSemFio'], grupo: 'musica' },
  headset: { nome: 'Palestrante com headset', icone: '🎧', dif: 2, testa: ['audio'], equip: ['micSemFio'] },
  midias_poucas: { nome: 'Poucas mídias', icone: '🖼️', dif: 1, testa: ['video'], equip: ['exibicao', 'computador'], grupo: 'midias' },
  midias: { nome: 'Mídias', icone: '🎞️', dif: 2, testa: ['video', 'organizacao'], equip: ['exibicao', 'sinal', 'computador'], grupo: 'midias' },
  midias_muitas: { nome: 'Muitas mídias', icone: '📚', dif: 3, testa: ['video', 'organizacao'], equip: ['exibicao', 'sinal', 'computador'], grupo: 'midias' },
  gravacao: { nome: 'Gravação', icone: '📹', dif: 1, testa: ['video'], equip: ['sinal', 'computador'] },
  // Eventos externos: carregar a van com tudo o que o evento precisa (quanto maior o evento, mais difícil).
  van_pequena: { nome: 'Carregar a van', icone: '📦', dif: 1, testa: ['organizacao'], equip: [] },
  van_media: { nome: 'Carregar a van', icone: '📦', dif: 2, testa: ['organizacao'], equip: [] },
  van_grande: { nome: 'Carregar a van', icone: '📦', dif: 3, testa: ['organizacao', 'projetos'], equip: [] },
};

// Chance de cada recurso aparecer em cada tipo de evento.
// Apresentações musicais são mais comuns no Plenário e no Auditório.
export const RECURSOS_POR_TIPO = {
  comissao: { remota: 0.35, gravacao: 0.5, midias_poucas: 0.4 },
  coletiva: { gravacao: 0.6, midias_poucas: 0.3, remota: 0.2 },
  externo_p: { van_pequena: 1, gravacao: 0.6, headset: 0.3, midias_poucas: 0.3 },
  seminario: { midias: 0.5, midias_muitas: 0.25, headset: 0.5, remota: 0.4, gravacao: 0.4, musica_simples: 0.3, musica_complexa: 0.12 },
  audiencia: { remota: 0.5, midias: 0.4, gravacao: 0.5, headset: 0.2, musica_simples: 0.2, musica_complexa: 0.05 },
  externo_m: { van_media: 1, headset: 0.4, midias: 0.4, musica_simples: 0.1, gravacao: 0.4 },
  plenario: { remota: 0.5, midias_poucas: 0.4, gravacao: 0.7, musica_simples: 0.2 },
  solene: { musica_simples: 0.6, musica_complexa: 0.4, midias: 0.5, midias_muitas: 0.2, gravacao: 0.5 },
  externo_g: { van_grande: 1, musica_simples: 0.2, musica_complexa: 0.1, midias: 0.5, headset: 0.4, remota: 0.3 },
};

// Imprevistos: acontecem durante o evento. Quem resolve é a equipe do evento ou o suporte do turno.
export const IMPREVISTOS = {
  midia_ultima: { nome: 'Mídia de última hora', icone: '📎', dif: 2, testa: ['video', 'organizacao'], equip: ['exibicao', 'sinal', 'computador'],
    textos: ['Chegou um vídeo no WhatsApp para passar "agora".', 'O palestrante trocou a apresentação cinco minutos antes.', 'A assessoria pediu para exibir uma foto que ninguém tinha.'] },
  musica_ultima_simples: { nome: 'Apresentação musical de última hora', icone: '🎤', dif: 3, testa: ['audio'], equip: ['mesa', 'micSemFio'],
    textos: ['Apareceu um violonista "rapidinho, só uma música".', 'O coral da escola chegou sem avisar.'] },
  musica_ultima_complexa: { nome: 'Apresentação musical complexa de última hora', icone: '🎺', dif: 4, testa: ['audio', 'projetos'], equip: ['mesa', 'micSemFio', 'micComFio'],
    textos: ['Uma banda de dez integrantes subiu no palco sem passagem de som.', 'Chegou a orquestra da cidade, de surpresa.'] },
  falha_audio_simples: { nome: 'Falha técnica de áudio', icone: '🔊', dif: 2, testa: ['audio', 'reparo'], equip: ['mesa', 'micComFio', 'micSemFio'], textos: 'audio' },
  falha_audio_complexa: { nome: 'Falha técnica de áudio (complexa)', icone: '🔊', dif: 3, testa: ['audio', 'reparo'], equip: ['mesa', 'micComFio', 'micSemFio'], textos: 'audio' },
  falha_video_simples: { nome: 'Falha técnica de vídeo', icone: '📺', dif: 2, testa: ['video', 'reparo'], equip: ['sinal', 'exibicao'], textos: 'video' },
  falha_video_complexa: { nome: 'Falha técnica de vídeo (complexa)', icone: '📺', dif: 3, testa: ['video', 'reparo'], equip: ['sinal', 'exibicao'], textos: 'video' },
};

// Quem pede o evento (só para dar sabor aos textos).
export const SOLICITANTES = {
  comissao: ['Comissão de Educação', 'Comissão de Saúde', 'Comissão de Transporte', 'Comissão de Meio Ambiente', 'Comissão de Cultura', 'Comissão de Orçamento'],
  coletiva: ['Gabinete da Presidência', 'Liderança do Governo', 'Liderança da Oposição', 'Assessoria de Comunicação'],
  seminario: ['Escola do Legislativo', 'Procuradoria da Mulher', 'Ouvidoria', 'Comitê de Acessibilidade'],
  audiencia: ['Comissão de Educação', 'Comissão de Direitos Humanos', 'Comissão de Segurança', 'Comissão de Fiscalização'],
  plenario: ['Mesa Diretora'],
  solene: ['Gabinete da Presidência', 'Mesa Diretora', 'Frente Parlamentar do Esporte'],
  externo_p: ['Assessoria de Comunicação', 'TV Legislativa', 'Gabinete da Presidência'],
  externo_m: ['Comissão de Educação', 'Comissão de Transporte', 'Ouvidoria', 'Escola do Legislativo'],
  externo_g: ['Mesa Diretora', 'Gabinete da Presidência'],
};

// Onde acontecem os eventos externos (só para os títulos).
export const LUGARES_EXTERNOS = [
  'numa escola pública', 'no parque da cidade', 'num centro comunitário', 'na feira do bairro', 'num hospital regional',
  'no estádio', 'na praça central', 'num ginásio', 'na rodoviária', 'num teatro',
];

export const TEMAS = [
  'mobilidade urbana', 'merenda escolar', 'novas ciclovias', 'parques da cidade', 'saúde da família',
  'cultura nas periferias', 'proteção dos animais', 'água e saneamento', 'esporte nas escolas',
  'feiras livres', 'segurança no trânsito', 'acessibilidade', 'bibliotecas públicas', 'turismo',
];

// Evoluções: o gestor troca ⭐ Reconhecimento por projetos que melhoram os equipamentos.
// Cada linha começa no nível 1 (o que o setor já tem). area: em que área a linha ajuda.
// bonus: quanto cada nível soma na área. preco: em ⭐, para chegar a cada nível (o 1º é de graça).
// Os nomes ainda são provisórios.
export const EVOLUCOES = {
  mesa: {
    nome: 'Mesa de som', icone: '🎛️', area: 'audio',
    niveis: ['Mesa analógica com fader chiando', 'Mesa digital de 32 canais', 'Console digital com processamento integrado'],
    bonus: [0.7, 2, 3.5], preco: [0, 120, 300],
  },
  micSemFio: {
    nome: 'Microfones sem fio', icone: '🎤', area: 'audio',
    niveis: ['Sem fio que come pilha AA', 'Sem fio digital profissional', 'Sem fio nível Super Bowl'],
    bonus: [0.7, 2, 3.5], preco: [0, 120, 300],
  },
  micComFio: {
    nome: 'Microfones com fio', icone: '🎙️', area: 'audio',
    niveis: ['Microfone de karaokê com mau contato', 'Microfone dinâmico profissional', 'Microfones de mesa padrão ONU'],
    bonus: [0.7, 2, 3.5], preco: [0, 100, 260],
  },
  exibicao: {
    nome: 'Exibição', icone: '🖥️', area: 'video',
    niveis: ['Projetor com lâmpada gasta', 'Projetor a laser', 'Painel de LED SMD', 'Painel de LED COB fine pitch'],
    bonus: [1, 2, 3.5, 5], preco: [0, 100, 220, 420],
  },
  computador: {
    nome: 'Computador', icone: '💻', area: 'video',
    niveis: ['PC 486 com Windows 95', 'Desktop i5 que veio na licitação', 'Workstation com placa de vídeo de ponta'],
    bonus: [0.7, 2, 3.5], preco: [0, 100, 260],
  },
  sinal: {
    nome: 'Distribuição de sinal', icone: '🔀', area: 'video',
    niveis: ['Splitter HDMI do AliExpress', 'Switch de vídeo', 'Processadora de vídeo'],
    bonus: [1, 2.5, 4.5], preco: [0, 120, 300],
  },
};
// As evoluções são de cada espaço: cada sala tem o seu equipamento (e os externos, o seu kit).
// fator: espaços menores custam menos e o projeto é mais rápido.
export const ESPACOS_EVOLUCAO = {
  p: { nome: 'Plenário', fator: 1 },
  a: { nome: 'Auditório', fator: 1 },
  1: { nome: 'Multiuso 1', fator: 0.5 },
  2: { nome: 'Multiuso 2', fator: 0.5 },
  3: { nome: 'Multiuso 3', fator: 0.5 },
  4: { nome: 'Multiuso 4', fator: 0.5 },
  5: { nome: 'Multiuso 5', fator: 0.5 },
  externo: { nome: 'Kit dos externos', fator: 0.7 },
  // Sala do setor: só o computador do posto de projeto (computador melhor = projetos mais rápidos).
  s: { nome: 'Sala do SUAV', fator: 0.6, linhas: ['computador'] },
};
export const linhasDoEspaco = (espaco) => ESPACOS_EVOLUCAO[espaco].linhas ?? Object.keys(EVOLUCOES);
// Quanto o computador da sala do setor acelera os projetos, por nível.
export const VELOCIDADE_PC_PROJETO = [1, 1.3, 1.6];
// Posto de projeto (na sala do setor): até 2 servidores por turno. Cada turno de trabalho rende o
// atributo Projetos do servidor (menos se estiver cansado). Trabalho de um projeto: TRABALHO_NIVEL × nível × fator.
export const MAX_PROJETO = 2;
export const TRABALHO_NIVEL = 8;
export const LINHAS_POR_AREA = {
  audio: Object.keys(EVOLUCOES).filter((k) => EVOLUCOES[k].area === 'audio'),
  video: Object.keys(EVOLUCOES).filter((k) => EVOLUCOES[k].area === 'video'),
};

export const PRIMEIROS_NOMES = [
  'Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Iara', 'João', 'Kátia', 'Lucas',
  'Marina', 'Nando', 'Olívia', 'Paulo', 'Quésia', 'Rafa', 'Sabrina', 'Tiago', 'Úrsula', 'Vítor', 'Wesley', 'Yasmin',
];
export const SOBRENOMES = ['Souza', 'Lima', 'Prado', 'Rocha', 'Nunes', 'Braga', 'Melo', 'Teles', 'Cunha', 'Farias', 'Moura', 'Queiroz'];

// O que pode dar errado em cada área. Quanto menos preparada a equipe, mais chance de acontecer.
export const INCIDENTES = {
  audio: [
    'Microfonia no meio do discurso! 🙉',
    'O microfone do presidente estava sem pilha.',
    'O retorno da mesa ficou alto demais e ninguém se entendia.',
    'Um deputado falou com o microfone desligado por dois minutos.',
    'Alguém tropeçou no cabo XLR e levou o pedestal junto.',
    'O orador pediu "mais volume" e a resposta veio em forma de microfonia.',
  ],
  video: [
    'A câmera 2 filmou o teto por um bom tempo. 📷',
    'A imagem ficou sem foco no rosto do palestrante.',
    'Cortaram para a câmera errada bem na hora da votação.',
    'Faltou bateria na câmera de mão.',
    'O plano aberto pegou um assessor dormindo na terceira fila.',
  ],
  transmissao: [
    'A transmissão caiu por cinco minutos. 📴',
    'O áudio da live ficou atrasado em relação à imagem.',
    'Esqueceram de colocar o nome do orador na tela.',
    'A internet ficou lenta e a imagem travou.',
    'Alguém da TI reiniciou o switch "rapidinho" no meio da sessão.',
  ],
  projecao: [
    'O projetor não reconheceu o notebook do palestrante. 💻',
    'A apresentação apareceu de cabeça para baixo.',
    'O telão desligou sozinho no meio do vídeo.',
    'A luz ficou forte demais e todo mundo apertou os olhos.',
    'O palestrante trouxe o arquivo num pen drive que só abria no computador dele.',
  ],
};

// Quando alguém atrasa ou esquece algo (Pontualidade e Organização baixas).
export const ATRASOS = [
  '{nome} chegou atrasado(a): "o trânsito estava terrível".',
  '{nome} chegou com o evento começando, ainda com o café na mão.',
  '{nome} errou a sala e foi parar no outro andar.',
];
export const ESQUECIMENTOS = [
  'Esqueceram o cabo HDMI na Casa. Foi no improviso.',
  'O tripé ficou na doca. A câmera foi apoiada numa pilha de livros.',
  'Ninguém trouxe pilha reserva para os microfones sem fio.',
];
export const CONSERTOS = [
  '{nome} resolveu na hora. 🔧',
  'mas {nome} deu um jeito em segundos. 🔧',
  '{nome} trocou o equipamento antes de alguém perceber. 🔧',
];

export const ELOGIOS = [
  'A Mesa Diretora mandou um elogio por e-mail! 💌',
  'Os jornalistas comentaram que a transmissão estava ótima.',
  'O público assistiu tudo sem nenhum problema.',
  'Um deputado agradeceu a equipe no microfone. 👏',
];

// Títulos do gestor conforme a reputação cresce.
export const CARGOS = [
  [0, 'Gestor em teste'],
  [20, 'Gestor de confiança'],
  [40, 'Coordenador respeitado'],
  [60, 'Referência na Casa'],
  [80, 'Lenda do Audiovisual'],
];

export const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
// O ano começa na segunda, 1º de fevereiro, e termina no recesso de fim de ano.
export const INICIO = Date.UTC(2027, 1, 1);
export const FIM = Date.UTC(2027, 11, 18);

// O dia tem 3 turnos de operação.
export const TURNOS = [
  { nome: 'Manhã', icone: '🌅' },
  { nome: 'Tarde', icone: '☀️' },
  { nome: 'Noite', icone: '🌙' },
];
