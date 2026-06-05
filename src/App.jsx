import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext.jsx';
import { CsvMappingProvider } from './contexts/CsvMappingContext.jsx';
import { StudentModeProvider } from './contexts/StudentModeContext.jsx';
import { ToastProvider } from './contexts/ToastContext.jsx';
import Layout from './components/layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import ClassesPage from './pages/ClassesPage.jsx';
import EvaluationPage from './pages/EvaluationPage.jsx';
import StudentPage from './pages/StudentPage.jsx';
import DataPage from './pages/DataPage.jsx';
import StudentModePage from './pages/StudentModePage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <CsvMappingProvider>
            <StudentModeProvider>
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/classes" element={<ClassesPage />} />
                  <Route path="/evaluation" element={<EvaluationPage />} />
                  <Route path="/students" element={<StudentPage />} />
                  <Route path="/data" element={<DataPage />} />
                  <Route path="/student-mode" element={<StudentModePage />} />
                </Routes>
              </Layout>
            </StudentModeProvider>
          </CsvMappingProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
