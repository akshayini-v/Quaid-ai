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
import { ForgotPasswordPage, LoginPage, SignupPage } from './pages/AuthPages';
import { ContactPage, PrivacyPage, TermsPage } from './pages/LegalPages';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="check" element={<ProtectedRoute><CheckPage /></ProtectedRoute>} />
        <Route path="results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
        <Route path="company" element={<ProtectedRoute><CompanyPage /></ProtectedRoute>} />
        <Route path="quiz" element={<QuizPage />} />
        <Route path="learn" element={<LearnPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="whatsapp" element={<WhatsAppDemoPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </AuthProvider>
  );
}
