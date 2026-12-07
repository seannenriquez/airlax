import apiClient from './client.js';

// Ids of the cities I saved
export async function getSavedCityIds() {
    const response = await apiClient.get('/saved-places/city-ids');
    return response.data.data;
}

// Towns outside Metro Manila I saved, for the map
export async function getSavedTowns() {
    const response = await apiClient.get('/saved-places/towns');
    return response.data.data;
}
