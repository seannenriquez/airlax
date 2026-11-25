import { useState } from 'react';
import Popup from './Popup.jsx';
import TextField from './TextField.jsx';
import StatusMessage from './StatusMessage.jsx';
import { ChangeList, DetailList, SuccessMark } from './SuccessDetails.jsx';
import { createSavedPlace, updateSavedPlace } from '../api/savedPlaces.js';
import { getErrorMessage } from '../logic/errors.js';
import { findPlaceErrors, readServerFieldErrors } from '../logic/placeValidation.js';
import { findCityById, pickStartingCity } from '../logic/cities.js';
import { formatDateTime } from '../logic/dates.js';
import { DEFAULT_ALERT_ABOVE, HIGHEST_ALERT_ABOVE, LOWEST_ALERT_ABOVE } from '../constants/options.js';

// Starting form values
function buildStartingValues(place, cities) {
    if (place === null) {
        const startingCity = pickStartingCity(cities, null, null);

        return {
            label: '',
            cityId: startingCity === null ? '' : String(startingCity.id),
            alertAbove: String(DEFAULT_ALERT_ABOVE),
        };
    }

    return {
        label: place.label,
        cityId: String(place.city_id),
        alertAbove: String(place.alert_above),
    };
}

function PlacePopup({ place, cities, onClose, onChanged }) {
    const isNewPlace = place === null;
    const startingValues = buildStartingValues(place, cities);

    const [isEditing, setIsEditing] = useState(isNewPlace);
    const [label, setLabel] = useState(startingValues.label);
    const [cityId, setCityId] = useState(startingValues.cityId);
    const [alertAbove, setAlertAbove] = useState(startingValues.alertAbove);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [result, setResult] = useState(null);

    function cancelEditing() {
        if (isNewPlace) {
            onClose();
            return;
        }

        setLabel(startingValues.label);
        setCityId(startingValues.cityId);
        setAlertAbove(startingValues.alertAbove);
        setFieldErrors({});
        setServerError('');
        setIsEditing(false);
    }

    async function savePlace() {
        const errors = findPlaceErrors(label, alertAbove);
        setFieldErrors(errors);
        setServerError('');

        if (Object.keys(errors).length > 0) {
            return;
        }

        const isUnchanged = !isNewPlace
            && label.trim() === startingValues.label
            && cityId === startingValues.cityId
            && String(Number(alertAbove)) === startingValues.alertAbove;

        if (isUnchanged) {
            setServerError('Nothing changed.');
            return;
        }

        const placeDetails = {
            label: label.trim(),
            city_id: Number(cityId),
            alert_above: Number(alertAbove),
        };

        setIsSaving(true);

        try {
            let response = null;

            if (isNewPlace) {
                response = await createSavedPlace(placeDetails);
            } else {
                response = await updateSavedPlace(place.id, placeDetails);
            }

            setResult(response);
            onChanged();
        } catch (error) {
            setFieldErrors(readServerFieldErrors(error));
            setServerError(getErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    }

    function handleSubmit(event) {
        event.preventDefault();
        savePlace();
    }

    if (result !== null) {
        let details = <ChangeList changes={result.data.changes} />;

        if (isNewPlace) {
            const chosenCity = findCityById(cities, result.data.city_id);

            details = (
                <DetailList
                    rows={[
                        {
                            name: 'Place name',
                            value: result.data.label,
                        },
                        {
                            name: 'City',
                            value: chosenCity === null ? '' : chosenCity.name,
                        },
                        {
                            name: 'Alert above',
                            value: 'AQI ' + result.data.alert_above,
                        },
                        {
                            name: 'Created',
                            value: formatDateTime(result.data.created_at),
                        },
                    ]}
                />
            );
        }

        return (
            <Popup onClose={onClose} labelledBy="place-result-title">
                <SuccessMark />
                <h2 id="place-result-title" className="text-[17px] font-semibold break-words">{result.message}</h2>
                {details}
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-[38px] px-[18px] rounded-control bg-primary text-primary-foreground text-sm font-medium"
                    >
                        Done
                    </button>
                </div>
            </Popup>
        );
    }

    let title = 'Place details';

    if (isNewPlace) {
        title = 'Add place';
    } else if (isEditing) {
        title = 'Edit place';
    }

    const isLocked = !isEditing;

    return (
        <Popup onClose={onClose} labelledBy="place-title">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3">
                    <h2 id="place-title" className="text-[17px] font-semibold">{title}</h2>
                    {isNewPlace ? null : (
                        <span className="px-2 py-0.5 rounded-tag bg-muted text-xs font-medium">{isEditing ? 'Editing' : 'View only'}</span>
                    )}
                </div>
                <TextField
                    label="Place name"
                    value={label}
                    onChange={setLabel}
                    error={fieldErrors.label}
                    placeholder="Home, School, Work…"
                    readOnly={isLocked}
                />
                <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    City
                    <select
                        value={cityId}
                        onChange={function chooseCity(event) {
                            setCityId(event.target.value);
                        }}
                        disabled={isLocked}
                        className={'h-10 px-3 border border-border rounded-control text-sm font-normal disabled:opacity-100 disabled:text-foreground ' + (isLocked ? 'bg-muted-subtle' : 'bg-background')}
                    >
                        {cities.map(function renderOption(city) {
                            return <option key={city.id} value={city.id}>{city.name}</option>;
                        })}
                    </select>
                    {fieldErrors.city_id ? <span className="text-xs font-normal">{fieldErrors.city_id}</span> : null}
                </label>
                <TextField
                    label="Alert me when AQI goes above"
                    type="number"
                    value={alertAbove}
                    onChange={setAlertAbove}
                    error={fieldErrors.alert_above}
                    inputMode="numeric"
                    min={LOWEST_ALERT_ABOVE}
                    max={HIGHEST_ALERT_ABOVE}
                    readOnly={isLocked}
                />
                {isNewPlace ? null : (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                        <span>Created {formatDateTime(place.created_at)}</span>
                        <span>Updated {formatDateTime(place.updated_at)}</span>
                    </div>
                )}
                {serverError !== '' && Object.keys(fieldErrors).length === 0 ? (
                    <StatusMessage kind="error">{serverError}</StatusMessage>
                ) : null}
                <div className="flex justify-end gap-2">
                    {isLocked ? (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={function startEditing() {
                                    setIsEditing(true);
                                }}
                                className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium"
                            >
                                Edit
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={cancelEditing}
                                className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSaving || label.trim() === ''}
                                className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                            >
                                {isSaving ? 'Saving…' : (isNewPlace ? 'Add place' : 'Save changes')}
                            </button>
                        </>
                    )}
                </div>
            </form>
        </Popup>
    );
}

export default PlacePopup;
