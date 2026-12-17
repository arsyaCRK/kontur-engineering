import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PortalLayout } from './components/layout/PortalLayout';
import { ThemeProvider } from './context/ThemeContext';
import { AboutPage } from './pages/AboutPage';
import { CasesPage } from './pages/CasesPage';
import { ComprehensivePage } from './pages/ComprehensivePage';
import { ContactsPage } from './pages/ContactsPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SlaPage } from './pages/SlaPage';
import { SystemDetailPage } from './pages/SystemDetailPage';

export function AppRoutes() {
  return (
    <ThemeProvider>
      <Routes>
        <Route element={<PortalLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/systems/:slug" element={<SystemDetailPage />} />
          <Route path="/comprehensive" element={<ComprehensivePage />} />
          <Route path="/sla-24-7" element={<SlaPage />} />
          <Route path="/cases" element={<CasesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ThemeProvider>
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
