import { DEFAULT_CITY_NAME } from '../constants/options.js';

// Find a city by its id
export function findCityById(cities, cityId) {
    for (const city of cities) {
        if (city.id === cityId) {
            return city;
        }
    }

    return null;
}

// Starting city
export function pickStartingCity(cities, requestedCityId, homeCityId) {
    const requestedCity = findCityById(cities, requestedCityId);

    if (requestedCity !== null) {
        return requestedCity;
    }

    const homeCity = findCityById(cities, homeCityId);

    if (homeCity !== null) {
        return homeCity;
    }

    for (const city of cities) {
        if (city.name === DEFAULT_CITY_NAME) {
            return city;
        }
    }

    if (cities.length > 0) {
        return cities[0];
    }

    return null;
}
