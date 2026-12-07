import { useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AppLayout } from '../components/Layout.jsx';
import { RecordPopup, RecordsTable, RecordsToolbar } from '../components/Records.jsx';
import { SkeletonTable, StatusMessage } from '../components/Feedback.jsx';
import CurrentUserContext from '../logic/currentUserContext.js';
import { SAVED_PLACES_PATH, createRecord, updateRecord } from '../api/admin.js';
import { getCities } from '../api/cities.js';
import { useAdminList } from '../logic/useAdminList.js';
import { getErrorMessage } from '../logic/errors.js';
import { findAqiLevel } from '../logic/aqi.js';
import { pickStartingCity } from '../logic/cities.js';
import { findPlaceErrors } from '../logic/placeValidation.js';
import { formatDate, formatDateTime } from '../logic/dates.js';

// AQI with its level name, or "No reading"
const renderAqi = (place) => {
    const reading = place.city.latest_reading;

    if (!reading) {
        return 'No reading';
    }

    return (
        <span className="inline-flex items-center gap-1.5">
            {reading.aqi}
            <span className="px-1.5 py-px rounded-tag bg-muted text-xs whitespace-nowrap">{findAqiLevel(reading.aqi).name}</span>
        </span>
    );
};

const COLUMNS = [
    { label: 'Place', render: (place) => place.label },
    { label: 'City', render: (place) => place.city.name },
    { label: 'AQI now', render: renderAqi },
    { label: 'Created', render: (place) => formatDateTime(place.created_at) },
    { label: 'Updated', render: (place) => formatDateTime(place.updated_at) },
];

const getPhoneRow = (place) => ({
    title: place.label,
    tag: place.city.name,
    detail: place.city.latest_reading ? `AQI ${place.city.latest_reading.aqi}` : '',
    updatedLine: `Updated ${formatDate(place.updated_at)}`,
});

// Form values for a place
const buildPlaceValues = (place, cities) => {
    if (place) {
        return { label: place.label, city_id: String(place.city_id) };
    }

    return { label: '', city_id: String(pickStartingCity(cities, null, null)?.id ?? '') };
};

// The list itself, shown only when logged in so the hook never asks without a token
function SavedPlacesList() {
    const list = useAdminList(SAVED_PLACES_PATH, null);
    const [cities, setCities] = useState([]);
    const [citiesError, setCitiesError] = useState('');
    const [openPlace, setOpenPlace] = useState(undefined);

    // Load cities for the place form
    useEffect(() => {
        getCities()
            .then((loadedCities) => setCities(loadedCities))
            .catch((error) => setCitiesError(getErrorMessage(error)));
    }, []);

    const cityOptions = cities.map((city) => ({ value: String(city.id), label: city.name }));

    if (openPlace && !cities.some((city) => city.id === openPlace.city_id)) {
        cityOptions.push({ value: String(openPlace.city_id), label: openPlace.city.name });
    }

    const placeFields = [
        { name: 'label', label: 'Place name', type: 'text', placeholder: 'Home, School, Work…' },
        { name: 'city_id', label: 'City', type: 'select', options: cityOptions },
    ];

    const savePlace = ({ label, city_id }) => {
        const details = { label: label.trim(), city_id: Number(city_id) };
        return openPlace ? updateRecord(SAVED_PLACES_PATH, openPlace.id, details) : createRecord(SAVED_PLACES_PATH, details);
    };

    return (
        <>
            <main className="min-h-[calc(100vh-56px)] md:min-h-screen pb-24 md:px-10 md:py-8 flex flex-col gap-4 md:gap-5">
                <RecordsToolbar title="Saved places" list={list} searchLabel="Search saved places" addLabel="Add place" onAdd={() => setOpenPlace(null)} />
                {citiesError && <div className="px-4 md:p-0"><StatusMessage kind="error">{citiesError}</StatusMessage></div>}
                <RecordsTable
                    list={list}
                    basePath={SAVED_PLACES_PATH}
                    itemName="saved places"
                    getRecordLabel={(place) => place.label}
                    columns={COLUMNS}
                    getPhoneRow={getPhoneRow}
                    onView={setOpenPlace}
                    emptyText="No saved places yet. Use + Add place to save your home, school or work."
                    deleteText="It moves to Recently deleted, where you can restore it."
                />
            </main>

            {openPlace !== undefined && cities.length > 0 && (
                <RecordPopup
                    recordName="Place"
                    record={openPlace}
                    fields={placeFields}
                    startingValues={buildPlaceValues(openPlace, cities)}
                    validate={(values) => findPlaceErrors(values.label)}
                    onSave={savePlace}
                    onClose={() => setOpenPlace(undefined)}
                    onChanged={list.refresh}
                />
            )}
        </>
    );
}

function SavedPlacesPage() {
    const { currentUser, isCheckingUser } = useContext(CurrentUserContext);

    if (isCheckingUser) {
        return (
            <AppLayout>
                <main className="px-4 py-5 md:px-10 md:py-8">
                    <SkeletonTable label="Checking your account" />
                </main>
            </AppLayout>
        );
    }

    if (!currentUser) {
        return <Navigate to={`/login?redirect=${encodeURIComponent('/saved-places')}`} replace />;
    }

    return (
        <AppLayout>
            <SavedPlacesList />
        </AppLayout>
    );
}

export default SavedPlacesPage;
