import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import MoodScreen from './pages/MoodScreen.jsx';
import AuthorsScreen from './pages/AuthorsScreen.jsx';
import BlogPage from './pages/BlogPage.jsx';
import TermsPage from './pages/TermsPage.jsx';
import SavedPage from './pages/SavedPage.jsx';

const QuoteScreen = lazy(() => import('./pages/QuoteScreen.jsx'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage.jsx'));
const TopQuotesPage = lazy(() => import('./pages/TopQuotesPage.jsx'));

const routeFallback = (
  <div className="flex min-h-dvh items-center justify-center bg-[var(--paper)] text-[14px] text-[var(--ink-3)]">
    Loading…
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MoodScreen />} />
      <Route path="/authors" element={<AuthorsScreen />} />
      <Route
        path="/authors/:authorId"
        element={
          <Suspense fallback={routeFallback}>
            <QuoteScreen />
          </Suspense>
        }
      />
      <Route
        path="/feedback"
        element={
          <Suspense fallback={routeFallback}>
            <FeedbackPage />
          </Suspense>
        }
      />
      <Route
        path="/top"
        element={
          <Suspense fallback={routeFallback}>
            <TopQuotesPage />
          </Suspense>
        }
      />
      <Route path="/saved" element={<SavedPage />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/blog/:slug" element={<BlogPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
