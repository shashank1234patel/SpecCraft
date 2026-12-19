import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider } from './context/AppContext';
import AIAnalysis from './pages/AIAnalysis';
import CreateProject from './pages/CreateProject';
import Dashboard from './pages/Dashboard';
import DocumentPreviewPage from './pages/DocumentPreviewPage';
import ForgotPassword from './pages/ForgotPassword';
import HelpSupport from './pages/HelpSupport';
import Home from './pages/Home';
import Login from './pages/Login';
import MyDocuments from './pages/MyDocuments';
import Requirements from './pages/Requirements';
import Settings from './pages/Settings';
import Signup from './pages/Signup';
import Templates from './pages/Templates';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/projects/new" element={<CreateProject />} />
          <Route path="/requirements" element={<Requirements />} />
          <Route path="/ai-assistant" element={<AIAnalysis />} />
          <Route path="/documents" element={<MyDocuments />} />
          <Route path="/documents/:id" element={<DocumentPreviewPage />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<HelpSupport />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
