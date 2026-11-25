import apiClient from './client.js';

// My saved places, one page at a time
export async function getSavedPlaces(search, page) {
    const response = await apiClient.get('/saved-places', {
        params: {
            search: search,
            page: page,
        },
    });

    return response.data.data;
}

// Ids of the cities I saved
export async function getSavedCityIds() {
    const response = await apiClient.get('/saved-places/city-ids');

    return response.data.data;
}

// Save a place
export async function createSavedPlace(placeDetails) {
    const response = await apiClient.post('/saved-places', placeDetails);

    return response.data;
}

// Change a saved place
export async function updateSavedPlace(placeId, placeDetails) {
    const response = await apiClient.put('/saved-places/' + placeId, placeDetails);

    return response.data;
}

// Move a place to Recently deleted
export async function deleteSavedPlace(placeId) {
    const response = await apiClient.delete('/saved-places/' + placeId);

    return response.data;
}

// My recently deleted places
export async function getDeletedSavedPlaces(page) {
    const response = await apiClient.get('/saved-places/deleted', {
        params: {
            page: page,
        },
    });

    return response.data.data;
}

// Bring a place back
export async function restoreSavedPlace(placeId) {
    const response = await apiClient.patch('/saved-places/' + placeId + '/restore');

    return response.data;
}

// Delete a place for good
export async function forceDeleteSavedPlace(placeId) {
    const response = await apiClient.delete('/saved-places/' + placeId + '/force');

    return response.data;
}
