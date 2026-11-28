export const DEFAULT_CITY_NAME = 'Quezon City';
export const CODE_LENGTH = 6;
export const RESEND_DELAY_SECONDS = 45;
export const DEFAULT_ALERT_ABOVE = 100;
export const LOWEST_ALERT_ABOVE = 1;
export const HIGHEST_ALERT_ABOVE = 500;
export const SHORTEST_PLACE_NAME = 2;
export const LONGEST_PLACE_NAME = 60;

export const DATA_SOURCE_LABELS = {
    'open-meteo': 'Estimated by Open-Meteo (CAMS)',
    sample: 'Sample data',
};

export const ROLE_OPTIONS = [
    {
        value: 'admin',
        label: 'Admin',
    },
    {
        value: 'viewer',
        label: 'Viewer',
    },
];

export const ROLE_FILTER_OPTIONS = [
    {
        value: 'all',
        label: 'All roles',
    },
    {
        value: 'admin',
        label: 'Admin',
    },
    {
        value: 'viewer',
        label: 'Viewer',
    },
];

export const CITY_STATUS_FILTER_OPTIONS = [
    {
        value: 'all',
        label: 'All cities',
    },
    {
        value: 'active',
        label: 'Active',
    },
    {
        value: 'inactive',
        label: 'Inactive',
    },
];

export const MAP_LAYERS = [
    {
        value: 'aqi',
        label: 'AQI',
    },
    {
        value: 'temperature',
        label: 'Temperature',
    },
    {
        value: 'wind',
        label: 'Wind',
    },
];

export const WEATHER_LABELS = {
    sunny: 'Sunny',
    cloudy: 'Cloudy',
    rain: 'Rain showers',
    clear_night: 'Clear night',
};
