import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

import '@/styles/index.css'
import App from '@/App'
import { liftServerDocument } from '@/blog/lib/server-document'
import { SiteContentProvider } from '@/content/SiteContentContext'
import { LanguageProvider } from '@/i18n/LanguageContext'
import { registerConsoleEasterEgg } from '@/lib/console-easter-egg'

// The admin bundle (Firebase Auth/Firestore + editor UI) is code-split so the
// public site never downloads it. (Entry file — fast-refresh rule N/A.)
// eslint-disable-next-line react-refresh/only-export-components
const AdminApp = lazy(() => import('@/admin/AdminApp'))

// The blog carries its own Markdown renderer and syntax highlighter, neither of
// which the portfolio page has any use for. `App` stays eagerly imported
// because the home route is the LCP-critical one — putting it behind a lazy
// boundary would add a network round-trip before the hero can hydrate.
// eslint-disable-next-line react-refresh/only-export-components
const BlogApp = lazy(() => import('@/blog/BlogApp'))

// The interactive dossier console (`/ask` and `/en/ask`) is code-split so the
// home page keeps its exact 4 static chunks.
// eslint-disable-next-line react-refresh/only-export-components
const AgentPage = lazy(() => import('@/agent/AgentPage'))

// eslint-disable-next-line react-refresh/only-export-components
const ArcadePage = lazy(() => import('@/arcade/ArcadePage'))

const root = document.getElementById('root')!
liftServerDocument(root)
registerConsoleEasterEgg()

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route
          path="/arcade"
          element={
            <LanguageProvider>
              <Suspense fallback={<div aria-busy="true" className="min-h-svh bg-ink" />}>
                <ArcadePage />
              </Suspense>
            </LanguageProvider>
          }
        />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div className="min-h-svh bg-ink" />}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route
          path="/en/blog/*"
          element={
            <LanguageProvider>
              <Suspense fallback={<div className="min-h-svh bg-ink" />}>
                <BlogApp routeLang="en" />
              </Suspense>
            </LanguageProvider>
          }
        />
        <Route
          path="/blog/*"
          element={
            <LanguageProvider>
              <Suspense fallback={<div className="min-h-svh bg-ink" />}>
                <BlogApp routeLang="pt" />
              </Suspense>
            </LanguageProvider>
          }
        />
        <Route
          path="/en/ask"
          element={
            <LanguageProvider>
              <SiteContentProvider>
                <Suspense fallback={<div className="min-h-svh bg-ink" />}>
                  <AgentPage routeLang="en" />
                </Suspense>
              </SiteContentProvider>
            </LanguageProvider>
          }
        />
        <Route
          path="/ask"
          element={
            <LanguageProvider>
              <SiteContentProvider>
                <Suspense fallback={<div className="min-h-svh bg-ink" />}>
                  <AgentPage routeLang="pt" />
                </Suspense>
              </SiteContentProvider>
            </LanguageProvider>
          }
        />
        <Route
          path="/*"
          element={
            <LanguageProvider>
              <SiteContentProvider>
                <App />
              </SiteContentProvider>
            </LanguageProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
