import axios from 'axios';

const DEFAULT_API_URL = '/api';
export const TOKEN_STORAGE_KEY = 'airlax_token';

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || DEFAULT_API_URL,
    headers: {
        Accept: 'application/json',
    },
});

// Add the login token
apiClient.interceptors.request.use(function addToken(config) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);

    if (token) {
        config.headers.Authorization = 'Bearer ' + token;
    }

    return config;
});

export default apiClient;
