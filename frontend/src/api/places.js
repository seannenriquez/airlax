import apiClient from './client.js';

// Values the server needs to know a place
function placeParams(place) {
    return {
        name: place.name,
        province: place.province,
        latitude: place.latitude,
        longitude: place.longitude,
    };
}

// Places in the Philippines that match a name
export async function searchPlaces(name) {
    const response = await apiClient.get('/places/search', {
        params: {
            name: name,
        },
    });

    return response.data.data;
}

// Air quality right now for a searched place
export async function getPlaceConditions(place) {
    const response = await apiClient.get('/places/conditions', {
        params: placeParams(place),
    });

    return response.data.data;
}

// Forecast for a searched place
export async function getPlaceForecast(place) {
    const response = await apiClient.get('/places/forecast', {
        params: placeParams(place),
    });

    return response.data.data;
}
