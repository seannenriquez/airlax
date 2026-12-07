// Searched place from the page address, or null
export function readPlaceFromAddress(searchParams) {
    const name = searchParams.get('place');
    const latitudeText = searchParams.get('lat');
    const longitudeText = searchParams.get('lon');

    if (name === null || latitudeText === null || longitudeText === null) {
        return null;
    }

    const latitude = Number(latitudeText);
    const longitude = Number(longitudeText);

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
        return null;
    }

    return {
        id: null,
        name: name,
        province: searchParams.get('province') || '',
        latitude: latitude,
        longitude: longitude,
    };
}

// Page address values for a searched place
export function buildPlaceAddress(place) {
    return {
        place: place.name,
        province: place.province || '',
        lat: String(place.latitude),
        lon: String(place.longitude),
    };
}

// Page address text for a searched place
export function buildPlaceQuery(place) {
    return new URLSearchParams(buildPlaceAddress(place)).toString();
}
