import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import { AppDataProvider } from './context/AppDataContext.jsx';
import { ToastProvider } from './components/common/Toast.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';

// Route-level code splitting keeps charts, OCR and PDF code out of the first load.
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const ContentChecker = lazy(() => import('./pages/ContentChecker.jsx'));
const RuleManagement = lazy(() => import('./pages/RuleManagement.jsx'));
const DetectionSettings = lazy(() => import('./pages/DetectionSettings.jsx'));
const CheckHistory = lazy(() => import('./pages/CheckHistory.jsx'));
const HistoryDetail = lazy(() => import('./pages/HistoryDetail.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  return (
    <AppDataProvider>
      <ToastProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="checker" element={<ContentChecker />} />
            <Route path="rules" element={<RuleManagement />} />
            <Route path="detection" element={<DetectionSettings />} />
            <Route path="history" element={<CheckHistory />} />
            <Route path="history/:id" element={<HistoryDetail />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AppDataProvider>
  );
}
