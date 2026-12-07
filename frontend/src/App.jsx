import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import ForecastPage from './pages/ForecastPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import SavedPlacesPage from './pages/SavedPlacesPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AdminAdvisoriesPage from './pages/AdminAdvisoriesPage.jsx';
import AdminCitiesPage from './pages/AdminCitiesPage.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';
import { AdminRoute } from './components/Layout.jsx';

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
            <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
            <Route path="/admin/advisories" element={<AdminRoute><AdminAdvisoriesPage /></AdminRoute>} />
            <Route path="/admin/cities" element={<AdminRoute><AdminCitiesPage /></AdminRoute>} />
            <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
