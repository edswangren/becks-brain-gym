import { createHashRouter, RouterProvider } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './components/Landing'
import TopicList from './components/TopicList'
import SessionHistory from './components/SessionHistory'
import WeakSpots from './components/WeakSpots'
import CoreStation from './components/CoreStation'
import TrophyCase from './components/TrophyCase'

// Practice and print pull in KaTeX (~270 kB); load them on first visit so the landing page stays light.
const router = createHashRouter([
  {
    path: '/',
    element: <Layout />,
    // Opening a practice/print link directly waits a moment for its chunk; the page background shows meanwhile.
    HydrateFallback: () => null,
    children: [
      { index: true, element: <Landing /> },
      { path: 'strand/:strandId', element: <TopicList /> },
      { path: 'core', element: <CoreStation /> },
      {
        path: 'practice/:teksCode',
        lazy: () => import('./components/PracticeSession').then((m) => ({ Component: m.default })),
      },
      {
        path: 'print/:teksCode',
        lazy: () => import('./components/PrintWorksheet').then((m) => ({ Component: m.default })),
      },
      { path: 'history', element: <SessionHistory /> },
      { path: 'weak-spots', element: <WeakSpots /> },
      { path: 'trophies', element: <TrophyCase /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
