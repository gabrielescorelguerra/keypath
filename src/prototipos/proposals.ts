/** Texto das propostas: mostrado na visão geral e no painel "Sobre esta direção". */

export type DirectionId = 'a' | 'b' | 'c'

export interface Proposal {
  readonly id: DirectionId
  readonly letter: string
  readonly name: string
  readonly tagline: string
  readonly concept: string
  readonly architecture: readonly string[]
  readonly navigation: string
  readonly flows: readonly string[]
  readonly visible: readonly string[]
  readonly onDemand: readonly string[]
  readonly pros: readonly string[]
  readonly cons: readonly string[]
  readonly start: string
  readonly tour: readonly { readonly label: string; readonly screen: string }[]
}

export const PROPOSALS: readonly Proposal[] = [
  {
    id: 'a',
    letter: 'A',
    name: 'Estúdio com estante',
    tagline: 'Quatro lugares claros, uma estante sempre à mão e a aula em modo foco.',
    concept:
      'O KeyPath vira um estúdio com quatro cômodos, um para cada intenção: Hoje, Aprender, Praticar e Evolução. A Biblioteca deixa de ser um lugar para onde se vai e vira uma estante que se puxa de qualquer tela. Ao abrir uma aula, a casa inteira some e fica só a aula.',
    architecture: [
      'Hoje — retomar, tocar agora, revisar. Nada de níveis ou números.',
      'Aprender — o sumário dos cursos; os módulos abrem no lugar, mostrando as aulas.',
      'Aula — tela própria, sem barra lateral. As etapas ficam no topo, como compassos.',
      'Praticar — a bancada: sessão, ferramentas de treino, repertório e ensaios num lugar só.',
      'Evolução — nível por área, competências sob demanda, pauta de prática, “o que já sei”.',
      'Consultar — gaveta global (botão ou tecla /): verbetes e acordes, sem sair da tela.',
    ],
    navigation:
      'Trilho estreito de madeira com quatro destinos e o botão Consultar. Ajustes, MIDI e backup no rodapé do trilho. Na aula, o trilho dá lugar a uma barra fina com as etapas.',
    flows: [
      'Hoje → Continuar → aula em foco → concluir parte → próxima parte → aula concluída → praticar isto.',
      'Aula → “Consultar” → verbete ao lado, a aula continua visível → fechar.',
      'Hoje → Tocar agora → sessão aberta na bancada → desafio de acordes → encerrar.',
      'Evolução → área → competências → “estudar em” leva à aula certa.',
    ],
    visible: [
      'Uma ação principal por tela',
      'Etapas da aula no topo',
      'Estado de cada módulo no sumário',
    ],
    onDemand: [
      'Níveis por área (só em Evolução)',
      'Verbetes (gaveta)',
      'Materiais e músicas da aula (gaveta)',
      'Diagnóstico (“o que já sei”) dentro de Evolução',
      'Configurações no rodapé do trilho',
    ],
    pros: [
      'Mais fácil de aprender: cada intenção tem um endereço.',
      'Migração pequena: reaproveita quase todas as telas atuais, reorganizadas.',
      'Resolve a confusão trilha × aula: níveis saem da navegação e vão para Evolução.',
      'Modo foco dá à aula a calma que hoje falta.',
    ],
    cons: [
      'Ainda são quatro lugares + gaveta: menos “mágico” que a B.',
      'Aprender e Praticar continuam separados; o elo depende de bons atalhos.',
      'O mapa de relações entre assuntos fica implícito (só os pré-requisitos).',
    ],
    start: 'a-hoje',
    tour: [
      { label: 'Hoje', screen: 'a-hoje' },
      { label: 'Aprender', screen: 'a-aprender' },
      { label: 'Aula em foco', screen: 'a-aula' },
      { label: 'Praticar', screen: 'a-praticar' },
      { label: 'Evolução', screen: 'a-evolucao' },
    ],
  },
  {
    id: 'b',
    letter: 'B',
    name: 'Sessão guiada',
    tagline: 'Diga quanto tempo tem; o KeyPath monta a sessão e conduz do aquecimento ao fim.',
    concept:
      'Em vez de lugares, momentos. A tela inicial pergunta quanto tempo você tem e propõe um programa, como o de um recital: aquecer, aprender, aplicar, fechar. A sessão roda em tela cheia e junta aula, treino e repertório num fluxo só. Tudo o mais — explorar, consultar, evolução — mora numa estante que se abre por cima.',
    architecture: [
      'Início — a intenção (15, 30 ou 60 min) e o programa da sessão.',
      'Sessão — tela cheia, em movimentos: aquecer, aprender, aplicar, fechar.',
      'Fim da sessão — o que você fez, o que mudou, o que vem amanhã; vira uma página do diário.',
      'Estante — sobreposição com Explorar, Consultar, Prática livre e Evolução.',
    ],
    navigation:
      'Sem barra lateral. O botão Estante (e a busca) abre tudo o que não é a sessão. Dentro da sessão, só os movimentos e o cronômetro.',
    flows: [
      'Início → 30 min → Começar → aquecer (acordes) → parte da aula → aplicar numa música → anotar → fim.',
      'Sessão → “?” → consulta por baixo → volta para o mesmo ponto.',
      'Início → Estante → Explorar → escolher outro módulo → ele entra no programa de hoje.',
    ],
    visible: ['O tempo disponível e o programa', 'Na sessão: só o movimento atual'],
    onDemand: [
      'Mapa de cursos (Estante › Explorar)',
      'Biblioteca (Estante › Consultar)',
      'Níveis e diário (Estante › Evolução)',
      'Ferramentas avulsas (Estante › Prática livre)',
    ],
    pros: [
      'Menor carga cognitiva: uma decisão (quanto tempo) e o resto vem pronto.',
      'Junta teoria e prática de verdade — é a direção mais próxima de Brilliant e Headspace.',
      'Cria hábito: o fim de cada sessão vira diário e alimenta a evolução.',
    ],
    cons: [
      'Explorar livremente fica a um clique a mais.',
      'Exige lógica nova: montar programas por tempo e saber quando parar uma aula no meio.',
      'Quem quer só consultar um acorde ou abrir uma cifra sente a estrutura como desvio.',
      'Arriscada para o uso no culto/ensaio, que não é “sessão de estudo”.',
    ],
    start: 'b-inicio',
    tour: [
      { label: 'Início', screen: 'b-inicio' },
      { label: 'Sessão', screen: 'b-sessao' },
      { label: 'Fim da sessão', screen: 'b-fim' },
      { label: 'Estante', screen: 'b-estante' },
    ],
  },
  {
    id: 'c',
    letter: 'C',
    name: 'Atlas de tópicos',
    tagline: 'Um mapa vivo dos assuntos. Cada tópico reúne aula, verbete, prática e músicas.',
    concept:
      'Hoje o mesmo assunto aparece em quatro lugares: módulo (Aprender), verbete (Biblioteca), competência (Trilha) e exercício. O Atlas junta tudo num objeto só — o Tópico — e desenha os tópicos num mapa ligado por pré-requisitos. Você vê onde está, o que já domina e o que se abre depois.',
    architecture: [
      'Atlas — o mapa: cursos em faixas, níveis em colunas, linhas de pré-requisito.',
      'Tópico — uma página com quatro abas: Entender (aula), Consultar (verbete), Tocar (exercícios e treino), Ouvir (músicas).',
      'Lente de domínio — o próprio Atlas, colorido pelo que você domina: é a Evolução.',
      'Estúdio — sessão, ferramentas e repertório, fora do mapa.',
    ],
    navigation:
      'Barra superior com Atlas, Estúdio e busca. Do mapa para o tópico e de volta; dentro do tópico, abas.',
    flows: [
      'Atlas → “você está aqui” → Tópico → Entender → concluir parte → a cor do nó muda no mapa.',
      'Tópico → Consultar → o verbete do mesmo assunto, sem trocar de página.',
      'Atlas → lente Domínio → vê as lacunas → abre o tópico com lacuna → Tocar.',
    ],
    visible: ['O mapa inteiro, com o seu lugar', 'No tópico, as quatro faces do assunto'],
    onDemand: ['Detalhes de cada nó (prévia ao clicar)', 'Domínio (lente do mapa)', 'Busca global'],
    pros: [
      'Acaba com a duplicação de taxonomias, que é a raiz da confusão trilha × aula.',
      'Melhor direção para Explorar: as relações entre assuntos ficam visíveis.',
      'Evolução sem estatística: você vê o mapa ganhar cor.',
    ],
    cons: [
      'Mudança grande no modelo de conteúdo (verbetes e competências precisam virar faces de um tópico).',
      'Mapas pesam no celular; ali vira uma lista por faixas.',
      'A aula fica menos isolada; o foco depende da disciplina do aluno.',
    ],
    start: 'c-atlas',
    tour: [
      { label: 'Atlas', screen: 'c-atlas' },
      { label: 'Tópico', screen: 'c-topico' },
      { label: 'Domínio', screen: 'c-dominio' },
      { label: 'Estúdio', screen: 'c-estudio' },
    ],
  },
]

/** Problemas encontrados na auditoria do app atual. */
export const AUDIT: readonly { readonly title: string; readonly body: string }[] = [
  {
    title: 'Duas taxonomias paralelas',
    body: 'Cursos › módulos › aulas (Aprender) e trilhas › níveis › competências (barra lateral, Início, Trilha, Diagnóstico) descrevem o mesmo conteúdo de dois jeitos. As trilhas ficam sempre visíveis na barra lateral, parecem aulas e por isso precisaram do aviso “Esta página não é uma aula”. Quando uma tela precisa explicar o que ela não é, a arquitetura está errada.',
  },
  {
    title: 'Evolução espalhada em cinco lugares',
    body: 'Nível por área aparece na barra lateral, no Início, na Trilha, na Competência e no Diagnóstico. Na prática, compete com a ação principal de quase toda tela.',
  },
  {
    title: 'A aula não tem foco',
    body: 'A barra lateral de 248 px fica durante a aula; o cabeçalho (trilha de navegação, título, resumo, linha de metadados, régua) empurra o conteúdo para baixo; a introdução repete o roteiro que já está na coluna de etapas; os verbetes entram inteiros no meio do texto.',
  },
  {
    title: 'Consultar exige sair',
    body: 'Para ver um verbete ou um acorde é preciso ir à Biblioteca e perder o lugar na aula. A Biblioteca é uma página-lista com 16 verbetes e um atalho para 158 músicas numa página de 24 mil pixels.',
  },
  {
    title: 'Prática parece formulário',
    body: 'O Treino empilha quatro blocos de “seletor + Começar”. Sessão, Treino, Repertório e Ensaios estão em quatro páginas ligadas por botões secundários. A sessão com cronômetro não sabe das aulas, e a aula não conta tempo de prática.',
  },
  {
    title: 'Ferramentas de uso único na navegação principal',
    body: '“O que já sei” (diagnóstico de 4 mil pixels) e Configurações ocupam o mesmo nível de Aprender e Prática.',
  },
  {
    title: 'Texto explicando a interface',
    body: '“Como funciona: cada curso tem módulos…”, “Não são aulas: é o quanto você domina…”, “Esta página não é uma aula…”. São remendos de arquitetura; com lugares claros, somem.',
  },
  {
    title: 'Composição sem estrutura',
    body: 'Muitas telas são uma coluna de seções do mesmo peso, separadas pela régua pontilhada. Colunas de largura igual para coisas de importância diferente (Início: “A seguir”, níveis e semana lado a lado). Estatísticas vazias em destaque (“0 min”, “0 de 45 aulas”).',
  },
]

/** O que o moodboard propõe e onde eu discordo. */
export const MOODBOARD_NOTES: readonly string[] = [
  'Concordo: início orientado à retomada, trilho mínimo durante a aula, painel contextual de consulta, exercícios dentro do conteúdo.',
  'Mudaria: o bloco “Sua jornada · Nível 2” no Início repete a Evolução e compete com “Continuar”. Fica só em Evolução.',
  'Mudaria: a aula do moodboard tem trilho de ícones + coluna de etapas + painel. Três colunas comem a largura do texto; as etapas cabem no topo.',
  'Mudaria: a foto grande no Início é bonita, mas decorativa. O ponto focal deve ser a próxima ação; uma imagem só onde ela significa algo (a música, o instrumento).',
  'Mudaria: “Retomar trilha / Praticar / Explorar biblioteca” como três botões iguais — são intenções de pesos diferentes.',
  'Sem as folhas, como pedido.',
]

export const RECOMMENDATION = {
  pick: 'a',
  title: 'Recomendo a A, com duas peças das outras',
  body: [
    'A direção A resolve os problemas da auditoria com o menor risco. Cada intenção ganha um lugar, os níveis saem da navegação, a aula ganha foco e a consulta vira gaveta. E reaproveita quase tudo o que já funciona: sessões, treino, cifras, ensaios e progresso.',
    'Da B, eu traria o programa curto de sessão para o Hoje (“Tocar agora · 20 min”). É o que liga aula e prática sem obrigar o aluno a um fluxo fechado.',
    'Da C, eu traria a página de módulo com faces (entender, consultar, tocar, ouvir) e a lente de domínio dentro de Evolução. Assim o mesmo assunto deixa de morar em quatro lugares, sem precisar reescrever o modelo de conteúdo agora.',
    'A B é a mais acolhedora, mas troca liberdade por condução. Fica melhor como um modo dentro da A do que como a estrutura inteira. A C é a mais ambiciosa e vale como passo seguinte, quando houver mais tópicos para o mapa compensar.',
  ],
} as const
