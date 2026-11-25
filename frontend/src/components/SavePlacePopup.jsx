import { useState } from 'react';
import { Link } from 'react-router-dom';
import Popup from './Popup.jsx';
import TextField from './TextField.jsx';
import StatusMessage from './StatusMessage.jsx';
import { DetailList, SuccessMark } from './SuccessDetails.jsx';
import { createSavedPlace } from '../api/savedPlaces.js';
import { getErrorMessage } from '../logic/errors.js';
import { findPlaceErrors, readServerFieldErrors } from '../logic/placeValidation.js';
import { formatDateTime } from '../logic/dates.js';
import { DEFAULT_ALERT_ABOVE, HIGHEST_ALERT_ABOVE, LOWEST_ALERT_ABOVE } from '../constants/options.js';

function SavePlacePopup({ city, onClose, onSaved }) {
    const [label, setLabel] = useState('');
    const [alertAbove, setAlertAbove] = useState(String(DEFAULT_ALERT_ABOVE));
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [savedResult, setSavedResult] = useState(null);

    async function savePlace() {
        const errors = findPlaceErrors(label, alertAbove);
        setFieldErrors(errors);
        setServerError('');

        if (Object.keys(errors).length > 0) {
            return;
        }

        setIsSaving(true);

        try {
            const response = await createSavedPlace({
                label: label.trim(),
                city_id: city.id,
                alert_above: Number(alertAbove),
            });
            setSavedResult(response);
            onSaved(city.id);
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

    if (savedResult !== null) {
        const savedPlace = savedResult.data;

        return (
            <Popup onClose={onClose} labelledBy="saved-title">
                <SuccessMark />
                <h2 id="saved-title" className="text-[17px] font-semibold">{savedResult.message}</h2>
                <DetailList
                    rows={[
                        {
                            name: 'Place name',
                            value: savedPlace.label,
                        },
                        {
                            name: 'City',
                            value: city.name,
                        },
                        {
                            name: 'Alert above',
                            value: 'AQI ' + savedPlace.alert_above,
                        },
                        {
                            name: 'Created',
                            value: formatDateTime(savedPlace.created_at),
                        },
                    ]}
                />
                <div className="flex items-center justify-between">
                    <Link to="/saved-places" className="text-sm underline">Go to saved places</Link>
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

    return (
        <Popup onClose={onClose} labelledBy="save-title">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                <h2 id="save-title" className="text-[17px] font-semibold">Save {city.name}</h2>
                <TextField
                    label="Place name"
                    value={label}
                    onChange={setLabel}
                    error={fieldErrors.label}
                    placeholder="Home, School, Work…"
                />
                <TextField
                    label="Alert me when AQI goes above"
                    type="number"
                    value={alertAbove}
                    onChange={setAlertAbove}
                    error={fieldErrors.alert_above}
                    inputMode="numeric"
                    min={LOWEST_ALERT_ABOVE}
                    max={HIGHEST_ALERT_ABOVE}
                />
                {serverError !== '' && Object.keys(fieldErrors).length === 0 ? (
                    <StatusMessage kind="error">{serverError}</StatusMessage>
                ) : null}
                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={label.trim() === '' || isSaving}
                        className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                    >
                        {isSaving ? 'Saving…' : 'Save place'}
                    </button>
                </div>
            </form>
        </Popup>
    );
}

export default SavePlacePopup;
