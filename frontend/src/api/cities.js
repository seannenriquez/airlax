import apiClient from './client.js';

// All active cities with their latest reading
export async function getCities() {
    const response = await apiClient.get('/cities');

    return response.data.data;
}

// One city with its last 24 readings and advisory
export async function getCity(cityId) {
    const response = await apiClient.get('/cities/' + cityId);

    return response.data.data;
}

// Fetch new readings for one city, then return it like getCity
export async function refreshCity(cityId) {
    const response = await apiClient.post('/cities/' + cityId + '/refresh');

    return response.data.data;
}

// Forecast for one city
export async function getCityForecast(cityId) {
    const response = await apiClient.get('/cities/' + cityId + '/forecast');

    return response.data.data;
}
