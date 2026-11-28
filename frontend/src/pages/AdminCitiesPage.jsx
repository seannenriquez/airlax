import { useState } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import AdminToolbar from '../components/AdminToolbar.jsx';
import AdminRecords from '../components/AdminRecords.jsx';
import RecordPopup from '../components/RecordPopup.jsx';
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

const CITY_FIELDS = [
    {
        name: 'name',
        label: 'Name',
        type: 'text',
    },
    {
        name: 'latitude',
        label: 'Latitude',
        type: 'number',
        inputMode: 'decimal',
        step: COORDINATE_STEP,
    },
    {
        name: 'longitude',
        label: 'Longitude',
        type: 'number',
        inputMode: 'decimal',
        step: COORDINATE_STEP,
    },
    {
        name: 'is_active',
        label: 'Active (shown on the map)',
        type: 'checkbox',
    },
];

// Problems with a city before sending it
function findCityErrors(values) {
    const errors = {};
    const name = values.name.trim();
    const latitude = Number(values.latitude);
    const longitude = Number(values.longitude);

    if (name.length < SHORTEST_NAME) {
        errors.name = 'The city name needs at least 2 characters.';
    } else if (name.length > LONGEST_NAME) {
        errors.name = 'Keep the city name under 100 characters.';
    }

    if (String(values.latitude).trim() === '' || Number.isNaN(latitude) || latitude < SOUTHMOST_LATITUDE || latitude > NORTHMOST_LATITUDE) {
        errors.latitude = 'The latitude must be inside Metro Manila, between 14.3 and 14.9.';
    }

    if (String(values.longitude).trim() === '' || Number.isNaN(longitude) || longitude < WESTMOST_LONGITUDE || longitude > EASTMOST_LONGITUDE) {
        errors.longitude = 'The longitude must be inside Metro Manila, between 120.8 and 121.2.';
    }

    return errors;
}

// Form values for a city
function buildCityValues(city) {
    if (city === null) {
        return {
            name: '',
            latitude: '',
            longitude: '',
            is_active: true,
        };
    }

    return {
        name: city.name,
        latitude: String(city.latitude),
        longitude: String(city.longitude),
        is_active: city.is_active,
    };
}

function AdminCitiesPage() {
    const list = useAdminList(CITIES_PATH, 'status');
    const [openCity, setOpenCity] = useState(undefined);

    async function saveCity(values) {
        const details = {
            name: values.name.trim(),
            latitude: Number(values.latitude),
            longitude: Number(values.longitude),
            is_active: values.is_active,
        };

        if (openCity === null) {
            return createRecord(CITIES_PATH, details);
        }

        return updateRecord(CITIES_PATH, openCity.id, details);
    }

    const columns = [
        {
            label: 'City',
            render: function renderName(city) {
                return city.name;
            },
        },
        {
            label: 'Latitude',
            render: function renderLatitude(city) {
                return city.latitude.toFixed(COORDINATE_DECIMALS);
            },
        },
        {
            label: 'Longitude',
            render: function renderLongitude(city) {
                return city.longitude.toFixed(COORDINATE_DECIMALS);
            },
        },
        {
            label: 'Status',
            render: function renderStatus(city) {
                return <span className="px-1.5 py-px rounded-tag bg-muted text-xs">{city.is_active ? 'Active' : 'Inactive'}</span>;
            },
        },
        {
            label: 'AQI now',
            render: function renderAqi(city) {
                return city.latest_reading ? city.latest_reading.aqi : '—';
            },
        },
        {
            label: 'Updated',
            render: function renderUpdated(city) {
                return formatDateTime(city.updated_at);
            },
        },
    ];

    return (
        <AdminLayout>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <AdminToolbar
                    title="Cities"
                    list={list}
                    searchLabel="Search cities"
                    addLabel="Add city"
                    onAdd={function addCity() {
                        setOpenCity(null);
                    }}
                    filterLabel="Status"
                    filterOptions={CITY_STATUS_FILTER_OPTIONS}
                />
                <AdminRecords
                    list={list}
                    basePath={CITIES_PATH}
                    itemName="cities"
                    getRecordLabel={function label(city) {
                        return city.name;
                    }}
                    columns={columns}
                    getPhoneRow={function phoneRow(city) {
                        return {
                            title: city.name,
                            tag: city.is_active ? 'Active' : 'Inactive',
                            detail: city.latitude.toFixed(COORDINATE_DECIMALS) + ', ' + city.longitude.toFixed(COORDINATE_DECIMALS),
                            updatedLine: 'Updated ' + formatDate(city.updated_at),
                        };
                    }}
                    onView={setOpenCity}
                />
            </main>

            {openCity !== undefined ? (
                <RecordPopup
                    recordName="City"
                    record={openCity}
                    fields={CITY_FIELDS}
                    startingValues={buildCityValues(openCity)}
                    validate={findCityErrors}
                    onSave={saveCity}
                    onClose={function closeCity() {
                        setOpenCity(undefined);
                    }}
                    onChanged={list.refresh}
                />
            ) : null}
        </AdminLayout>
    );
}

export default AdminCitiesPage;
