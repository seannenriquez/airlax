import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import ForecastPage from './pages/ForecastPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import SavedPlacesPage from './pages/SavedPlacesPage.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';

function App() {
    return (
        <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/forecast" element={<ForecastPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/saved-places" element={<SavedPlacesPage />} />
            <Route path="/admin/*" element={<ComingSoonPage title="Admin" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
