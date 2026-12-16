import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PortalLayout } from './components/layout/PortalLayout';
import { AboutPage } from './pages/AboutPage';
import { CasesPage } from './pages/CasesPage';
import { ComprehensivePage } from './pages/ComprehensivePage';
import { ContactsPage } from './pages/ContactsPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SystemDetailPage } from './pages/SystemDetailPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PortalLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/systems/:slug" element={<SystemDetailPage />} />
        <Route path="/comprehensive" element={<ComprehensivePage />} />
        <Route path="/cases" element={<CasesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
  return (
    <BrowserRouter basename={basename}>
      <AppRoutes />
    </BrowserRouter>
  );
}
