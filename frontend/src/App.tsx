import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import CheckPage from './pages/CheckPage';
import ResultsPage from './pages/ResultsPage';
import CompanyPage from './pages/CompanyPage';
import QuizPage from './pages/QuizPage';
import LearnPage from './pages/LearnPage';
import AboutPage from './pages/AboutPage';
import WhatsAppDemoPage from './pages/WhatsAppDemoPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="check" element={<CheckPage />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="company" element={<CompanyPage />} />
        <Route path="quiz" element={<QuizPage />} />
        <Route path="learn" element={<LearnPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="whatsapp" element={<WhatsAppDemoPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
