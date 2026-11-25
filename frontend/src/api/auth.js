import apiClient, { TOKEN_STORAGE_KEY } from './client.js';

// Is a login token saved
export function hasSavedToken() {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);

    return Boolean(token);
}

// Keep the login token
export function saveToken(token, remember) {
    clearSavedToken();

    if (remember) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
}

// Log in
export async function login(email, password, remember) {
    const response = await apiClient.post('/login', {
        email: email,
        password: password,
        remember: remember,
    });

    return response.data;
}

// Create an account
export async function register(accountDetails) {
    const response = await apiClient.post('/register', accountDetails);

    return response.data;
}

// Check the email code for a new account
export async function verifyRegistration(email, code) {
    const response = await apiClient.post('/register/verify', {
        email: email,
        code: code,
    });

    return response.data;
}

// Send a new code
export async function resendCode(email, purpose) {
    const response = await apiClient.post('/verification-codes/resend', {
        email: email,
        purpose: purpose,
    });

    return response.data;
}

// Ask for a password reset code
export async function sendPasswordResetCode(email) {
    const response = await apiClient.post('/forgot-password', {
        email: email,
    });

    return response.data;
}

// Check the password reset code
export async function verifyPasswordResetCode(email, code) {
    const response = await apiClient.post('/forgot-password/verify', {
        email: email,
        code: code,
    });

    return response.data;
}

// Set a new password
export async function resetPassword(email, code, password, passwordConfirmation) {
    const response = await apiClient.post('/reset-password', {
        email: email,
        code: code,
        password: password,
        password_confirmation: passwordConfirmation,
    });

    return response.data;
}

// Forget the login token
export function clearSavedToken() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

// Logged in user
export async function getCurrentUser() {
    const response = await apiClient.get('/me');

    return response.data.data;
}

// Log out
export async function logout() {
    const response = await apiClient.post('/logout');

    return response.data;
}
