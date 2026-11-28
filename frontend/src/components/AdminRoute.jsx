import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import { SkeletonPanel } from './Skeleton.jsx';

const ADMIN_ROLE = 'admin';

function AdminRoute({ children }) {
    const { currentUser, isCheckingUser } = useContext(CurrentUserContext);
    const location = useLocation();

    if (isCheckingUser) {
        return (
            <main className="p-6 max-w-3xl">
                <SkeletonPanel label="Checking your account" lineCount={4} />
            </main>
        );
    }

    if (currentUser === null) {
        return <Navigate to={'/login?redirect=' + encodeURIComponent(location.pathname)} replace />;
    }

    if (currentUser.role !== ADMIN_ROLE) {
        return <Navigate to="/" replace />;
    }

    return children;
}

export default AdminRoute;
