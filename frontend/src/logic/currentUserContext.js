import { createContext } from 'react';

const CurrentUserContext = createContext({
    currentUser: null,
    isCheckingUser: false,
    setCurrentUser: function setCurrentUser() {},
});

export default CurrentUserContext;
