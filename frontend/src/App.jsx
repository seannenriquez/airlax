import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import ForecastPage from './pages/ForecastPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import ComingSoonPage from './pages/ComingSoonPage.jsx';

function App() {
    return (
        <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/forecast" element={<ForecastPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/login" element={<ComingSoonPage title="Log in" />} />
            <Route path="/register" element={<ComingSoonPage title="Create your account" />} />
            <Route path="/forgot-password" element={<ComingSoonPage title="Forgot password" />} />
            <Route path="/saved-places" element={<ComingSoonPage title="Saved places" />} />
            <Route path="/admin/*" element={<ComingSoonPage title="Admin" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
