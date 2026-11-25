import { useEffect, useState } from 'react';
import CurrentUserContext from '../logic/currentUserContext.js';
import { clearSavedToken, getCurrentUser, hasSavedToken } from '../api/auth.js';

function CurrentUserProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [isCheckingUser, setIsCheckingUser] = useState(hasSavedToken());

    // Load the logged in user
    useEffect(function loadCurrentUser() {
        if (!hasSavedToken()) {
            return;
        }

        getCurrentUser()
            .then(function saveUser(user) {
                setCurrentUser(user);
            })
            .catch(function forgetToken() {
                clearSavedToken();
                setCurrentUser(null);
            })
            .finally(function stopChecking() {
                setIsCheckingUser(false);
            });
    }, []);

    const contextValue = {
        currentUser: currentUser,
        isCheckingUser: isCheckingUser,
        setCurrentUser: setCurrentUser,
    };

    return (
        <CurrentUserContext.Provider value={contextValue}>
            {children}
        </CurrentUserContext.Provider>
    );
}

export default CurrentUserProvider;
