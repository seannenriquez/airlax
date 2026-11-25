import { startTransition, useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Popup from './Popup.jsx';
import StatusMessage from './StatusMessage.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { clearSavedToken, logout } from '../api/auth.js';
import { getErrorMessage } from '../logic/errors.js';

function LogoutConfirm({ onClose }) {
    const { setCurrentUser } = useContext(CurrentUserContext);
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    async function confirmLogout() {
        setIsLoggingOut(true);
        setErrorMessage('');

        try {
            await logout();
            clearSavedToken();
            onClose();
            navigate('/');
            startTransition(function forgetUser() {
                setCurrentUser(null);
            });
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
            setIsLoggingOut(false);
        }
    }

    return (
        <Popup onClose={onClose} labelledBy="logout-title">
            <h2 id="logout-title" className="text-[17px] font-semibold">Log out?</h2>
            {errorMessage !== '' ? <StatusMessage kind="error">{errorMessage}</StatusMessage> : null}
            <div className="flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={confirmLogout}
                    disabled={isLoggingOut}
                    className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                >
                    {isLoggingOut ? 'Logging out…' : 'Log out'}
                </button>
            </div>
        </Popup>
    );
}

export default LogoutConfirm;
