import { useState } from 'react';
import { AdminLayout } from '../components/Layout.jsx';
import { RecordPopup, RecordsTable, RecordsToolbar } from '../components/Records.jsx';
import { CITIES_PATH, createRecord, updateRecord } from '../api/admin.js';
import { useAdminList } from '../logic/useAdminList.js';
import { formatDate, formatDateTime } from '../logic/dates.js';
import { CITY_STATUS_FILTER_OPTIONS } from '../constants/options.js';

const SHORTEST_NAME = 2;
const LONGEST_NAME = 100;
const SOUTHMOST_LATITUDE = 14.3;
const NORTHMOST_LATITUDE = 14.9;
const WESTMOST_LONGITUDE = 120.8;
const EASTMOST_LONGITUDE = 121.2;
const COORDINATE_DECIMALS = 3;
const COORDINATE_STEP = '0.001';
const EMPTY_CITY = { name: '', latitude: '', longitude: '', is_active: true };

const CITY_FIELDS = [
    { name: 'name', label: 'Name', type: 'text' },
    { name: 'latitude', label: 'Latitude', type: 'number', inputMode: 'decimal', step: COORDINATE_STEP },
    { name: 'longitude', label: 'Longitude', type: 'number', inputMode: 'decimal', step: COORDINATE_STEP },
    { name: 'is_active', label: 'Active (shown on the map)', type: 'checkbox' },
];

// True when a typed number is missing or outside the range
const isOutside = (text, lowest, highest) => {
    const number = Number(text);
    return String(text).trim() === '' || Number.isNaN(number) || number < lowest || number > highest;
};

// Problems with a city before sending it
const findCityErrors = ({ name, latitude, longitude }) => {
    const errors = {};
    const trimmedName = name.trim();

    if (trimmedName.length < SHORTEST_NAME) {
        errors.name = 'The city name needs at least 2 characters.';
    } else if (trimmedName.length > LONGEST_NAME) {
        errors.name = 'Keep the city name under 100 characters.';
    }

    if (isOutside(latitude, SOUTHMOST_LATITUDE, NORTHMOST_LATITUDE)) {
        errors.latitude = 'The latitude must be inside Metro Manila, between 14.3 and 14.9.';
    }

    if (isOutside(longitude, WESTMOST_LONGITUDE, EASTMOST_LONGITUDE)) {
        errors.longitude = 'The longitude must be inside Metro Manila, between 120.8 and 121.2.';
    }

    return errors;
};

// Form values for a city
const buildCityValues = (city) => (city
    ? { name: city.name, latitude: String(city.latitude), longitude: String(city.longitude), is_active: city.is_active }
    : EMPTY_CITY);

const formatCoordinate = (number) => number.toFixed(COORDINATE_DECIMALS);
const statusName = (city) => (city.is_active ? 'Active' : 'Inactive');

const COLUMNS = [
    { label: 'City', render: (city) => city.name },
    { label: 'Latitude', render: (city) => formatCoordinate(city.latitude) },
    { label: 'Longitude', render: (city) => formatCoordinate(city.longitude) },
    { label: 'Status', render: (city) => <span className="px-1.5 py-px rounded-tag bg-muted text-xs">{statusName(city)}</span> },
    { label: 'AQI now', render: (city) => city.latest_reading?.aqi ?? '—' },
    { label: 'Updated', render: (city) => formatDateTime(city.updated_at) },
];

const getPhoneRow = (city) => ({
    title: city.name,
    tag: statusName(city),
    detail: `${formatCoordinate(city.latitude)}, ${formatCoordinate(city.longitude)}`,
    updatedLine: `Updated ${formatDate(city.updated_at)}`,
});

function AdminCitiesPage() {
    const list = useAdminList(CITIES_PATH, 'status');
    const [openCity, setOpenCity] = useState(undefined);

    const saveCity = ({ name, latitude, longitude, is_active }) => {
        const details = { name: name.trim(), latitude: Number(latitude), longitude: Number(longitude), is_active };
        return openCity ? updateRecord(CITIES_PATH, openCity.id, details) : createRecord(CITIES_PATH, details);
    };

    return (
        <AdminLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <RecordsToolbar
                    title="Cities"
                    list={list}
                    searchLabel="Search cities"
                    addLabel="Add city"
                    onAdd={() => setOpenCity(null)}
                    filterLabel="Status"
                    filterOptions={CITY_STATUS_FILTER_OPTIONS}
                />
                <RecordsTable
                    list={list}
                    basePath={CITIES_PATH}
                    itemName="cities"
                    getRecordLabel={(city) => city.name}
                    columns={COLUMNS}
                    getPhoneRow={getPhoneRow}
                    onView={setOpenCity}
                />
            </main>

            {openCity !== undefined && (
                <RecordPopup
                    recordName="City"
                    record={openCity}
                    fields={CITY_FIELDS}
                    startingValues={buildCityValues(openCity)}
                    validate={findCityErrors}
                    onSave={saveCity}
                    onClose={() => setOpenCity(undefined)}
                    onChanged={list.refresh}
                />
            )}
        </AdminLayout>
    );
}

export default AdminCitiesPage;
