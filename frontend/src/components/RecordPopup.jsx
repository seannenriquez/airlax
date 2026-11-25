import { useState } from 'react';
import Popup from './Popup.jsx';
import StatusMessage from './StatusMessage.jsx';
import { ChangeList, DetailList, SuccessMark } from './SuccessDetails.jsx';
import { getErrorMessage } from '../logic/errors.js';
import { readServerFieldErrors } from '../logic/placeValidation.js';
import { formatDateTime } from '../logic/dates.js';

const TEXTAREA_ROWS = 4;

// Text shown for a field value
function displayValue(field, value) {
    if (field.type === 'checkbox') {
        return value ? 'Yes' : 'No';
    }

    if (field.type === 'select') {
        for (const option of field.options) {
            if (String(option.value) === String(value)) {
                return option.label;
            }
        }

        return '—';
    }

    return String(value);
}

// Are two sets of values the same
function hasSameValues(fields, firstValues, secondValues) {
    for (const field of fields) {
        if (String(firstValues[field.name]) !== String(secondValues[field.name])) {
            return false;
        }
    }

    return true;
}

function RecordPopup({ recordName, record, fields, startingValues, validate, onSave, onClose, onChanged }) {
    const isNewRecord = record === null;

    const [isEditing, setIsEditing] = useState(isNewRecord);
    const [values, setValues] = useState(startingValues);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [result, setResult] = useState(null);

    function setValue(fieldName, value) {
        const nextValues = Object.assign({}, values);
        nextValues[fieldName] = value;
        setValues(nextValues);
    }

    function cancelEditing() {
        if (isNewRecord) {
            onClose();
            return;
        }

        setValues(startingValues);
        setFieldErrors({});
        setServerError('');
        setIsEditing(false);
    }

    async function saveRecord() {
        const errors = validate(values);
        setFieldErrors(errors);
        setServerError('');

        if (Object.keys(errors).length > 0) {
            return;
        }

        if (!isNewRecord && hasSameValues(fields, values, startingValues)) {
            setServerError('Nothing changed.');
            return;
        }

        setIsSaving(true);

        try {
            const response = await onSave(values);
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
        saveRecord();
    }

    if (result !== null) {
        let details = <ChangeList changes={result.data.changes} />;

        if (isNewRecord) {
            const savedRows = fields.map(function describeField(field) {
                return {
                    name: field.label,
                    value: displayValue(field, values[field.name]),
                };
            });

            savedRows.push({
                name: 'Created',
                value: formatDateTime(result.data.created_at),
            });

            details = <DetailList rows={savedRows} />;
        }

        return (
            <Popup onClose={onClose} labelledBy="record-result-title">
                <SuccessMark />
                <h2 id="record-result-title" className="text-[17px] font-semibold break-words">{result.message}</h2>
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

    let title = recordName + ' details';

    if (isNewRecord) {
        title = 'Add ' + recordName.toLowerCase();
    } else if (isEditing) {
        title = 'Edit ' + recordName.toLowerCase();
    }

    const isLocked = !isEditing;
    const lockedClass = isLocked ? ' bg-muted-subtle' : ' bg-background';

    return (
        <Popup onClose={onClose} labelledBy="record-title">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3">
                    <h2 id="record-title" className="text-[17px] font-semibold">{title}</h2>
                    {isNewRecord ? null : (
                        <span className="px-2 py-0.5 rounded-tag bg-muted text-xs font-medium">{isEditing ? 'Editing' : 'View only'}</span>
                    )}
                </div>

                {fields.map(function renderField(field) {
                    const error = fieldErrors[field.name];
                    const borderClass = error ? ' border-foreground' : ' border-border';
                    let input;

                    if (field.type === 'checkbox') {
                        return (
                            <label key={field.name} className="flex items-center gap-2 text-[13px] font-medium">
                                <input
                                    type="checkbox"
                                    checked={values[field.name]}
                                    disabled={isLocked}
                                    onChange={function toggle(event) {
                                        setValue(field.name, event.target.checked);
                                    }}
                                    className="w-4 h-4 accent-primary"
                                />
                                {field.label}
                            </label>
                        );
                    }

                    if (field.type === 'textarea') {
                        input = (
                            <textarea
                                value={values[field.name]}
                                readOnly={isLocked}
                                rows={TEXTAREA_ROWS}
                                placeholder={field.placeholder}
                                onChange={function update(event) {
                                    setValue(field.name, event.target.value);
                                }}
                                className={'w-full px-3 py-2 border rounded-control text-sm font-normal leading-normal' + borderClass + lockedClass}
                            />
                        );
                    } else if (field.type === 'select') {
                        input = (
                            <select
                                value={values[field.name]}
                                disabled={isLocked}
                                onChange={function update(event) {
                                    setValue(field.name, event.target.value);
                                }}
                                className={'h-10 px-3 border rounded-control text-sm font-normal disabled:opacity-100 disabled:text-foreground' + borderClass + lockedClass}
                            >
                                {field.options.map(function renderOption(option) {
                                    return <option key={option.value} value={option.value}>{option.label}</option>;
                                })}
                            </select>
                        );
                    } else {
                        input = (
                            <input
                                type={field.type}
                                value={values[field.name]}
                                readOnly={isLocked}
                                placeholder={field.placeholder}
                                inputMode={field.inputMode}
                                step={field.step}
                                onChange={function update(event) {
                                    setValue(field.name, event.target.value);
                                }}
                                className={'h-10 w-full px-3 border rounded-control text-sm font-normal' + borderClass + lockedClass}
                            />
                        );
                    }

                    return (
                        <label key={field.name} className="flex flex-col gap-1.5 text-[13px] font-medium">
                            {field.label}
                            {input}
                            {error ? <span className="text-xs font-normal">{error}</span> : null}
                        </label>
                    );
                })}

                {isNewRecord ? null : (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                        <span>Created {formatDateTime(record.created_at)}</span>
                        <span>Updated {formatDateTime(record.updated_at)}</span>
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
                                disabled={isSaving}
                                className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled"
                            >
                                {isSaving ? 'Saving…' : (isNewRecord ? 'Add ' + recordName.toLowerCase() : 'Save changes')}
                            </button>
                        </>
                    )}
                </div>
            </form>
        </Popup>
    );
}

export default RecordPopup;
