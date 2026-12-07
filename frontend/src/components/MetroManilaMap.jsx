import { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
    LARGEST_ZOOM,
    MAP_ATTRIBUTION,
    MAP_TILE_URL,
    MARKER_SIZE,
    METRO_MANILA_CENTER,
    SELECTED_MARKER_LAYER,
    SELECTED_MARKER_SIZE,
    SMALLEST_ZOOM,
    STARTING_ZOOM,
} from '../constants/map.js';

// Text shown on a city marker
function getMarkerLabel(city, layer) {
    const reading = city.latest_reading;

    if (reading === null || reading === undefined) {
        return '–';
    }

    if (layer === 'temperature') {
        return Math.round(reading.temperature) + '°';
    }

    return String(reading.aqi);
}

// Name read out by screen readers
function getMarkerDescription(city, layer) {
    const label = getMarkerLabel(city, layer);

    if (layer === 'temperature') {
        return city.name + ', ' + label + 'C';
    }

    return city.name + ', AQI ' + label;
}

function MetroManilaMap({ cities, selectedCityId, searchedPlace, layer, zoom, onPickCity, onZoomChange }) {
    const containerRef = useRef(null);
    const searchedLatitude = searchedPlace ? searchedPlace.latitude : null;
    const searchedLongitude = searchedPlace ? searchedPlace.longitude : null;
    const mapRef = useRef(null);
    const markerLayerRef = useRef(null);

    // Create the map once
    useEffect(function createMap() {
        const map = L.map(containerRef.current, {
            center: METRO_MANILA_CENTER,
            zoom: STARTING_ZOOM,
            minZoom: SMALLEST_ZOOM,
            maxZoom: LARGEST_ZOOM,
            zoomControl: false,
        });

        L.tileLayer(MAP_TILE_URL, {
            attribution: MAP_ATTRIBUTION,
            maxZoom: LARGEST_ZOOM,
            className: 'grey-map-tiles',
        }).addTo(map);

        map.attributionControl.setPosition('topright');
        markerLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        map.on('zoomend', function shareZoom() {
            onZoomChange(map.getZoom());
        });

        return function removeMap() {
            map.remove();
            mapRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Draw the city markers
    useEffect(function drawMarkers() {
        const markerLayer = markerLayerRef.current;
        markerLayer.clearLayers();

        for (const city of cities) {
            const isSelected = city.id === selectedCityId;
            const markerSize = isSelected ? SELECTED_MARKER_SIZE : MARKER_SIZE;

            const icon = L.divIcon({
                className: isSelected ? 'city-marker city-marker-selected' : 'city-marker',
                html: getMarkerLabel(city, layer),
                iconSize: [markerSize, markerSize],
            });

            const marker = L.marker([city.latitude, city.longitude], {
                icon: icon,
                title: getMarkerDescription(city, layer),
                alt: getMarkerDescription(city, layer),
                keyboard: true,
                zIndexOffset: isSelected ? SELECTED_MARKER_LAYER : 0,
            });

            marker.on('click', function pickThisCity() {
                onPickCity(city);
            });

            marker.addTo(markerLayer);
        }

        if (searchedPlace) {
            const searchedIcon = L.divIcon({
                className: 'city-marker city-marker-selected',
                html: getMarkerLabel(searchedPlace, layer),
                iconSize: [SELECTED_MARKER_SIZE, SELECTED_MARKER_SIZE],
            });

            L.marker([searchedPlace.latitude, searchedPlace.longitude], {
                icon: searchedIcon,
                title: getMarkerDescription(searchedPlace, layer),
                alt: getMarkerDescription(searchedPlace, layer),
                zIndexOffset: SELECTED_MARKER_LAYER,
            }).addTo(markerLayer);
        }
    }, [cities, selectedCityId, searchedPlace, layer, onPickCity]);

    // Move to the chosen city or searched place
    useEffect(function moveToSelection() {
        if (searchedLatitude !== null) {
            mapRef.current.panTo([searchedLatitude, searchedLongitude]);
            return;
        }

        for (const city of cities) {
            if (city.id === selectedCityId) {
                mapRef.current.panTo([city.latitude, city.longitude]);
            }
        }
    }, [cities, selectedCityId, searchedLatitude, searchedLongitude]);

    // Follow the zoom buttons
    useEffect(function followZoom() {
        if (mapRef.current.getZoom() !== zoom) {
            mapRef.current.setZoom(zoom);
        }
    }, [zoom]);

    return (
        <div
            ref={containerRef}
            className="absolute inset-0"
            role="region"
            aria-label="Map of the Philippines with a reading for each city"
        />
    );
}

export default MetroManilaMap;
