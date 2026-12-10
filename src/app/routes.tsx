import { Navigate, useLocation, type RouteObject } from 'react-router'
import { LearnPage } from '@/features/aprender/LearnPage'
import { ModulePage } from '@/features/aprender/ModulePage'
import { ConceptPage } from '@/features/biblioteca/ConceptPage'
import { LibraryPage } from '@/features/biblioteca/LibraryPage'
import { SongsPage } from '@/features/biblioteca/SongsPage'
import { LessonPage } from '@/features/aulas/LessonPage'
import { ExercisePage } from '@/features/exercicios/ExercisePage'
import { PracticePage } from '@/features/pratica/PracticePage'
import { SessionPage } from '@/features/pratica/SessionPage'
import { RepertoirePage } from '@/features/pratica/RepertoirePage'
import { SongPage } from '@/features/pratica/SongPage'
import { TrainingPage } from '@/features/pratica/TrainingPage'
import { SetlistPage } from '@/features/pratica/SetlistPage'
import { SetlistsPage } from '@/features/pratica/SetlistsPage'
import { StagePage } from '@/features/pratica/StagePage'
import { CompetencyPage } from '@/features/competencias/CompetencyPage'
import { SettingsPage } from '@/features/configuracoes/SettingsPage'
import { DiagnosisPage } from '@/features/diagnostico/DiagnosisPage'
import { NotFoundPage } from '@/features/NotFoundPage'
import { SessionRunPage } from '@/features/sessao/SessionRunPage'
import { StartPage } from '@/features/sessao/StartPage'
import { TrackPage } from '@/features/trilhas/TrackPage'
import { Layout } from './Layout.tsx'

/** "Aprender" virou o Atlas; links antigos (com ?curso=) continuam funcionando. */
function ToAtlas() {
  const { search } = useLocation()
  return <Navigate to={`/atlas${search}`} replace />
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <StartPage /> },
      { path: 'sessao', element: <SessionRunPage /> },
      { path: 'atlas', element: <LearnPage /> },
      { path: 'atlas/:moduleId', element: <ModulePage /> },
      { path: 'aprender', element: <ToAtlas /> },
      { path: 'aprender/:moduleId', element: <ModulePage /> },
      { path: 'trilhas/:trackId', element: <TrackPage /> },
      { path: 'competencias/:competencyId', element: <CompetencyPage /> },
      { path: 'aulas/:lessonId', element: <LessonPage /> },
      { path: 'exercicios/:exerciseId', element: <ExercisePage /> },
      { path: 'biblioteca', element: <LibraryPage /> },
      { path: 'biblioteca/musicas', element: <SongsPage /> },
      { path: 'biblioteca/:conceptId', element: <ConceptPage /> },
      { path: 'pratica', element: <PracticePage /> },
      { path: 'pratica/sessoes/:sessionId', element: <SessionPage /> },
      { path: 'pratica/repertorio', element: <RepertoirePage /> },
      { path: 'pratica/treino', element: <TrainingPage /> },
      { path: 'pratica/ensaios', element: <SetlistsPage /> },
      { path: 'pratica/ensaios/:setlistId', element: <SetlistPage /> },
      { path: 'pratica/ensaios/:setlistId/palco', element: <StagePage /> },
      { path: 'pratica/repertorio/:songId', element: <SongPage /> },
      { path: 'diagnostico', element: <DiagnosisPage /> },
      { path: 'configuracoes', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
