import apiClient, { TOKEN_STORAGE_KEY } from './client.js';

// Is a login token saved
export function hasSavedToken() {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);

    return Boolean(token);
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
