export const practicePaths = {
  home: '/pratica',
  repertoire: '/pratica/repertorio',
  training: '/pratica/treino',
  setlists: '/pratica/ensaios',
  setlist: (id: string) => `/pratica/ensaios/${id}`,
  stage: (id: string) => `/pratica/ensaios/${id}/palco`,
  song: (id: string) => `/pratica/repertorio/${id}`,
  session: (id: string) => `/pratica/sessoes/${id}`,
} as const
