export const paths = {
  home: '/',
  learn: '/atlas',
  course: (id: string) => `/atlas?curso=${id}`,
  module: (id: string) => `/atlas/${id}`,
  track: (id: string) => `/trilhas/${id}`,
  competency: (id: string) => `/competencias/${id}`,
  lesson: (id: string, checkpoint?: string) =>
    `/aulas/${id}${checkpoint ? `?parte=${checkpoint}` : ''}`,
  exercise: (id: string) => `/exercicios/${id}`,
  library: '/biblioteca',
  songs: '/biblioteca/musicas',
  concept: (id: string) => `/biblioteca/${id}`,
  diagnosis: '/diagnostico',
  settings: '/configuracoes',
} as const
