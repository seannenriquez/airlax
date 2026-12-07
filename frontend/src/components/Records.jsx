import { useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import CurrentUserContext from '../logic/currentUserContext.js';
import { ChangeList, ConfirmPopup, DetailList, EmptyState, Popup, SkeletonPanel, SkeletonTable, StatusMessage, SuccessHeader } from './Feedback.jsx';
import { PasswordChecklist, PasswordField, TextField } from './FormFields.jsx';
import { BookmarkIcon, ChevronLeftIcon, ChevronRightIcon, FilterIcon, PlusIcon, SearchIcon, TrashIcon } from './Icons.jsx';
import { SAVED_PLACES_PATH, SAVED_TOWNS_PATH, USERS_PATH, createRecord, deleteRecord, forceDeleteRecord, getAdvisoryHistory, restoreRecord } from '../api/admin.js';
import { getSavedCityIds } from '../api/savedPlaces.js';
import { getErrorMessage } from '../logic/errors.js';
import { arePasswordRulesMet, isValidEmail } from '../logic/validation.js';
import { findPlaceErrors, readServerFieldErrors } from '../logic/placeValidation.js';
import { formatDate, formatDateTime } from '../logic/dates.js';
import { ROLE_OPTIONS } from '../constants/options.js';

const ICON_SIZE = 18;
const SMALL_ICON_SIZE = 16;
const TEXTAREA_ROWS = 4;
const SHORTEST_NAME = 2;

const OUTLINE_BUTTON = 'h-[38px] px-3.5 border border-border rounded-control text-sm font-medium';
const PRIMARY_BUTTON = 'h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled';
const SMALL_OUTLINE_BUTTON = 'h-[34px] px-3 border border-border rounded-control text-[13px] font-medium';

// Text shown for a field value
const displayValue = (field, value) => {
    if (field.type === 'checkbox') {
        return value ? 'Yes' : 'No';
    }

    if (field.type === 'select') {
        return field.options.find((option) => String(option.value) === String(value))?.label ?? '—';
    }

    return String(value);
};

// One popup to view, edit or add a record
export function RecordPopup({ recordName, record, fields, startingValues, editingValues, validate, onSave, onClose, onChanged, title, submitLabel, requiredFieldName, extraSavedRows = [], successLink, onSaveError, fadeIn = true }) {
    const isNewRecord = record === null;
    const [isEditing, setIsEditing] = useState(isNewRecord || Boolean(editingValues));
    const [values, setValues] = useState(editingValues ?? startingValues);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [result, setResult] = useState(null);

    const setValue = (name, value) => setValues({ ...values, [name]: value });
    const isUnchanged = fields.every((field) => String(values[field.name]) === String(startingValues[field.name]));

    const cancelEditing = () => {
        if (isNewRecord) {
            onClose();
            return;
        }

        setValues(startingValues);
        setFieldErrors({});
        setServerError('');
        setIsEditing(false);
    };

    const saveRecord = async (event) => {
        event.preventDefault();
        const errors = validate(values);
        setFieldErrors(errors);
        setServerError('');

        if (Object.keys(errors).length > 0) {
            return;
        }

        if (!isNewRecord && isUnchanged) {
            setServerError('Nothing changed.');
            return;
        }

        setIsSaving(true);

        try {
            setResult(await onSave(values));
            onChanged();
        } catch (error) {
            // The page can take over the error, like showing its own popup
            if (onSaveError?.(error, values)) {
                return;
            }

            setFieldErrors(readServerFieldErrors(error));
            setServerError(getErrorMessage(error));
            setIsSaving(false);
            return;
        }

        setIsSaving(false);
    };

    if (result) {
        const savedRows = [
            ...fields.map((field) => ({ name: field.label, value: displayValue(field, values[field.name]) })),
            ...extraSavedRows,
            { name: 'Created', value: formatDateTime(result.data.created_at) },
        ];

        return (
            <Popup onClose={onClose} labelledBy="record-result-title" fadeIn={fadeIn}>
                <SuccessHeader titleId="record-result-title" message={result.message} />
                {isNewRecord ? <DetailList rows={savedRows} /> : <ChangeList changes={result.data.changes} />}
                <div className={`flex items-center ${successLink ? 'justify-between' : 'justify-end'}`}>
                    {successLink && <Link to={successLink.to} className="text-sm underline">{successLink.label}</Link>}
                    <button type="button" onClick={onClose} className={PRIMARY_BUTTON}>Done</button>
                </div>
            </Popup>
        );
    }

    const isLocked = !isEditing;
    const lockedClass = isLocked ? 'bg-muted-subtle' : 'bg-background';
    let popupTitle = `${recordName} details`;

    if (title) {
        popupTitle = title;
    } else if (isNewRecord) {
        popupTitle = `Add ${recordName.toLowerCase()}`;
    } else if (isEditing) {
        popupTitle = `Edit ${recordName.toLowerCase()}`;
    }

    // One form field, by its type
    const renderField = (field) => {
        const error = fieldErrors[field.name];
        const classes = `border rounded-control text-sm font-normal ${error ? 'border-foreground' : 'border-border'} ${lockedClass}`;
        const update = (event) => setValue(field.name, field.type === 'checkbox' ? event.target.checked : event.target.value);

        if (field.type === 'checkbox') {
            return (
                <label key={field.name} className="flex items-center gap-2 text-[13px] font-medium">
                    <input type="checkbox" checked={values[field.name]} disabled={isLocked} onChange={update} className="w-4 h-4 accent-primary" />
                    {field.label}
                </label>
            );
        }

        let input = <input type={field.type} value={values[field.name]} readOnly={isLocked} placeholder={field.placeholder} inputMode={field.inputMode} step={field.step} min={field.min} max={field.max} onChange={update} className={`h-10 w-full px-3 ${classes}`} />;

        if (field.type === 'textarea') {
            input = <textarea value={values[field.name]} readOnly={isLocked} rows={TEXTAREA_ROWS} placeholder={field.placeholder} onChange={update} className={`w-full px-3 py-2 leading-normal ${classes}`} />;
        }

        if (field.type === 'select') {
            input = (
                <select value={values[field.name]} disabled={isLocked} onChange={update} className={`h-10 px-3 disabled:opacity-100 disabled:text-foreground ${classes}`}>
                    {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
            );
        }

        return (
            <label key={field.name} className="flex flex-col gap-1.5 text-[13px] font-medium">
                {field.label}
                {input}
                {error && <span className="text-xs font-normal">{error}</span>}
            </label>
        );
    };

    return (
        <Popup onClose={onClose} labelledBy="record-title" fadeIn={fadeIn}>
            <form onSubmit={saveRecord} noValidate className="flex flex-col gap-3.5">
                <h2 id="record-title" className="text-[17px] font-semibold">{popupTitle}</h2>

                {fields.map(renderField)}

                {!isNewRecord && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                        <span>Created {formatDateTime(record.created_at)}</span>
                        <span>Updated {formatDateTime(record.updated_at)}</span>
                    </div>
                )}

                {serverError && Object.keys(fieldErrors).length === 0 && <StatusMessage kind="error">{serverError}</StatusMessage>}

                <div className="flex justify-end gap-2">
                    {isLocked ? (
                        <>
                            <button type="button" onClick={onClose} className={OUTLINE_BUTTON}>Close</button>
                            <button type="button" onClick={() => setIsEditing(true)} className={PRIMARY_BUTTON}>Edit</button>
                        </>
                    ) : (
                        <>
                            <button type="button" onClick={cancelEditing} className={OUTLINE_BUTTON}>Cancel</button>
                            <button type="submit" disabled={isSaving || (requiredFieldName && !String(values[requiredFieldName]).trim())} className={PRIMARY_BUTTON}>
                                {isSaving ? 'Saving…' : (submitLabel ?? (isNewRecord ? `Add ${recordName.toLowerCase()}` : 'Save changes'))}
                            </button>
                        </>
                    )}
                </div>
            </form>
        </Popup>
    );
}

// Fixed bar at the bottom with Previous, page number and Next
function Pagination({ pageData, itemName, onChangePage }) {
    if (!pageData || pageData.total === 0) {
        return null;
    }

    const { current_page: currentPage, last_page: lastPage, from, to, total } = pageData;
    const buttonClass = 'h-9 px-2 md:px-3 border border-border rounded-control font-medium flex items-center gap-1 disabled:text-disabled';

    return (
        <nav aria-label="Pages" className="pagination-bar fixed right-0 bottom-0 z-30 h-14 px-4 md:px-10 bg-background border-t border-border flex items-center justify-between gap-3 text-[13px]">
            <span className="hidden md:inline text-muted-foreground tabular-nums">Showing {from}–{to} of {total} {itemName}</span>
            <span className="md:hidden flex gap-3 text-muted-foreground tabular-nums">
                <span>Page {currentPage} of {lastPage}</span>
                <span>{total} total</span>
            </span>
            <div className="flex items-center gap-2">
                <button type="button" onClick={() => onChangePage(currentPage - 1)} disabled={currentPage <= 1} aria-label="Previous page" className={buttonClass}>
                    <ChevronLeftIcon size={ICON_SIZE} />
                    <span className="hidden md:inline">Previous</span>
                </button>
                <span className="hidden md:inline px-1 tabular-nums">Page {currentPage} of {lastPage}</span>
                <button type="button" onClick={() => onChangePage(currentPage + 1)} disabled={currentPage >= lastPage} aria-label="Next page" className={buttonClass}>
                    <span className="hidden md:inline">Next</span>
                    <ChevronRightIcon size={ICON_SIZE} />
                </button>
            </div>
        </nav>
    );
}

// Title, search, filter, Deleted and Add, with an icon row on phones
export function RecordsToolbar({ title, list, searchLabel, addLabel, onAdd, filterLabel, filterOptions }) {
    const [isPhoneSearchOpen, setIsPhoneSearchOpen] = useState(false);
    const [isPhoneFilterOpen, setIsPhoneFilterOpen] = useState(false);
    const iconButton = 'w-10 h-10 border border-border rounded-control flex items-center justify-center';

    if (list.isShowingDeleted) {
        return (
            <div className="px-4 pt-4 md:p-0 flex items-center gap-2">
                <button type="button" onClick={() => list.showDeleted(false)} aria-label={`Back to ${title.toLowerCase()}`} className={iconButton}>
                    <ChevronLeftIcon size={ICON_SIZE} />
                </button>
                <h1 className="text-[22px] md:text-[28px] font-semibold">Recently deleted</h1>
            </div>
        );
    }

    const searchBox = (
        <div className="relative w-full md:w-[280px]">
            <label>
                <span className="sr-only">{searchLabel}</span>
                <input type="search" value={list.searchText} onChange={(event) => list.updateSearch(event.target.value)} placeholder={searchLabel} className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-background text-sm" />
            </label>
            <span className="absolute left-3 top-3 text-muted-foreground pointer-events-none">
                <SearchIcon size={SMALL_ICON_SIZE} />
            </span>
        </div>
    );

    const filterSelect = filterOptions && (
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span className="md:sr-only">{filterLabel}</span>
            <select value={list.filter} onChange={(event) => list.updateFilter(event.target.value)} aria-label={filterLabel} className="h-10 px-3 border border-border rounded-control bg-background text-sm text-foreground">
                {filterOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
        </label>
    );

    return (
        <>
            <div className="hidden md:flex items-center justify-between gap-3">
                <h1 className="text-[28px] font-semibold">{title}</h1>
                <div className="flex items-center gap-2">
                    {searchBox}
                    {filterSelect}
                    <button type="button" onClick={() => list.showDeleted(true)} className="h-10 px-3.5 border border-border rounded-control text-sm font-medium whitespace-nowrap tabular-nums">
                        Deleted ({list.deletedTotal})
                    </button>
                    <button type="button" onClick={onAdd} className="h-10 px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium flex items-center gap-1.5 whitespace-nowrap">
                        <PlusIcon size={SMALL_ICON_SIZE} />
                        {addLabel}
                    </button>
                </div>
            </div>

            <div className="md:hidden px-4 pt-4 flex flex-col gap-3">
                <h1 className="sr-only">{title}</h1>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setIsPhoneSearchOpen(!isPhoneSearchOpen)} aria-label="Search" aria-expanded={isPhoneSearchOpen} className={`${iconButton} ${isPhoneSearchOpen ? 'bg-muted' : ''}`}>
                        <SearchIcon size={ICON_SIZE} />
                    </button>
                    {filterOptions && (
                        <button type="button" onClick={() => setIsPhoneFilterOpen(!isPhoneFilterOpen)} aria-label={list.isFiltered ? 'Filter, one filter on' : 'Filter'} aria-expanded={isPhoneFilterOpen} className={`relative ${iconButton} ${isPhoneFilterOpen ? 'bg-muted' : ''}`}>
                            <FilterIcon size={ICON_SIZE} />
                            {list.isFiltered && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />}
                        </button>
                    )}
                    <button type="button" onClick={() => list.showDeleted(true)} aria-label={`Recently deleted (${list.deletedTotal})`} className={iconButton}>
                        <TrashIcon size={ICON_SIZE} />
                    </button>
                    <div className="flex-1" />
                    <button type="button" onClick={onAdd} aria-label={addLabel} className="w-10 h-10 rounded-control bg-primary text-primary-foreground flex items-center justify-center">
                        <PlusIcon size={ICON_SIZE} />
                    </button>
                </div>
                {isPhoneSearchOpen && searchBox}
                {isPhoneFilterOpen && filterSelect}
            </div>
        </>
    );
}

// Table on desktop, rows on phones, with View, Delete, Restore and Delete for good
export function RecordsTable({ list, basePath, itemName, getRecordLabel, columns, getPhoneRow, onView, renderExtraActions, emptyText = 'Nothing here yet.', deleteText = 'It moves to Recently deleted, where you can restore it.' }) {
    const [confirmAction, setConfirmAction] = useState(null);
    const [isConfirming, setIsConfirming] = useState(false);
    const [confirmError, setConfirmError] = useState('');
    const [actionError, setActionError] = useState('');

    const runConfirmedAction = async () => {
        setIsConfirming(true);
        setConfirmError('');

        try {
            const deleteNow = confirmAction.kind === 'delete' ? deleteRecord : forceDeleteRecord;
            await deleteNow(basePath, confirmAction.record.id);
            setConfirmAction(null);
            list.refresh();
        } catch (error) {
            setConfirmError(getErrorMessage(error));
        } finally {
            setIsConfirming(false);
        }
    };

    const restore = async (record) => {
        setActionError('');

        try {
            await restoreRecord(basePath, record.id);
            list.refresh();
        } catch (error) {
            setActionError(getErrorMessage(error));
        }
    };

    const askToDelete = (record, kind) => {
        setConfirmError('');
        setConfirmAction({ kind, record });
    };

    // Buttons at the end of a row
    const renderActions = (record) => (list.isShowingDeleted ? (
        <div className="flex shrink-0 justify-end gap-2">
            <button type="button" onClick={() => restore(record)} className={SMALL_OUTLINE_BUTTON}>Restore</button>
            <button type="button" onClick={() => askToDelete(record, 'force')} aria-label={`Delete ${getRecordLabel(record)} for good`} className="h-[34px] w-[34px] md:w-auto md:px-3 rounded-control bg-primary text-primary-foreground text-[13px] font-medium flex items-center justify-center whitespace-nowrap">
                <span className="md:hidden"><TrashIcon size={SMALL_ICON_SIZE} /></span>
                <span className="hidden md:inline">Delete for good</span>
            </button>
        </div>
    ) : (
        <div className="flex shrink-0 justify-end gap-2">
            <button type="button" onClick={() => onView(record)} className={SMALL_OUTLINE_BUTTON}>View</button>
            {renderExtraActions?.(record)}
            <button type="button" onClick={() => askToDelete(record, 'delete')} aria-label={`Delete ${getRecordLabel(record)}`} className="w-[34px] h-[34px] rounded-control bg-primary text-primary-foreground flex items-center justify-center">
                <TrashIcon size={SMALL_ICON_SIZE} />
            </button>
        </div>
    ));

    let emptyMessage = emptyText;

    if (list.isShowingDeleted) {
        emptyMessage = 'Recently deleted is empty.';
    } else if (list.search) {
        emptyMessage = `No ${itemName.slice(0, -1)} matches “${list.search}”`;
    } else if (list.isFiltered) {
        emptyMessage = `No ${itemName} match this filter.`;
    }

    const tableColumns = list.isShowingDeleted
        ? [columns[0], { label: 'Deleted on', render: (record) => formatDateTime(record.deleted_at) }]
        : columns;

    const confirmLabel = getRecordLabel(confirmAction?.record ?? {});

    return (
        <>
            {actionError && <div className="px-4 md:p-0"><StatusMessage kind="error">{actionError}</StatusMessage></div>}
            {list.isLoading && <SkeletonTable label={`Loading ${itemName}`} />}
            {list.listError && <div className="px-4 md:p-0"><StatusMessage kind="error">{list.listError}</StatusMessage></div>}
            {!list.isLoading && !list.listError && list.records.length === 0 && <EmptyState message={emptyMessage} />}

            {list.records.length > 0 && (
                <section className="border-y md:border border-border md:rounded-panel overflow-hidden">
                    <div className="hidden md:block overflow-x-auto">
                        <table className="data-table w-full border-collapse">
                            <thead>
                                <tr>
                                    {tableColumns.map((column, index) => <th key={column.label} className={index === 0 ? 'pl-5' : ''}>{column.label}</th>)}
                                    <th className="pr-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {list.records.map((record) => (
                                    <tr key={record.id}>
                                        {tableColumns.map((column, index) => (
                                            <td key={column.label} className={`${index === 0 ? 'pl-5 font-medium' : ''} tabular-nums`}>{column.render(record)}</td>
                                        ))}
                                        <td className="pr-5">{renderActions(record)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <ul className="md:hidden">
                        {list.records.map((record) => {
                            const { title, tag, detail, updatedLine } = getPhoneRow(record);

                            return (
                                <li key={record.id} className="px-4 py-3 border-b border-muted last:border-b-0 flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="font-medium truncate">{title}</div>
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
                                            {tag && <span className="px-1.5 py-px rounded-tag bg-muted text-xs">{tag}</span>}
                                            {detail && <span className="tabular-nums">{detail}</span>}
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                                            {list.isShowingDeleted ? `Deleted ${formatDate(record.deleted_at)}` : updatedLine}
                                        </div>
                                    </div>
                                    {renderActions(record)}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            <Pagination pageData={list.pageData} itemName={list.isShowingDeleted ? `deleted ${itemName}` : itemName} onChangePage={list.changePage} />

            {confirmAction && (
                <ConfirmPopup
                    title={confirmAction.kind === 'delete' ? `Delete “${confirmLabel}”?` : `Delete “${confirmLabel}” for good?`}
                    text={confirmAction.kind === 'delete' ? deleteText : "This can't be undone."}
                    confirmLabel={confirmAction.kind === 'delete' ? 'Delete' : 'Delete for good'}
                    workingLabel="Deleting…"
                    isWorking={isConfirming}
                    errorMessage={confirmError}
                    onConfirm={runConfirmedAction}
                    onClose={() => setConfirmAction(null)}
                />
            )}
        </>
    );
}

// Who changed an advisory, and what
export function HistoryPopup({ advisory, onClose }) {
    const [historyResult, setHistoryResult] = useState(null);

    useEffect(() => {
        getAdvisoryHistory(advisory.id)
            .then((data) => setHistoryResult({ history: data.history, errorMessage: '' }))
            .catch((error) => setHistoryResult({ history: [], errorMessage: getErrorMessage(error) }));
    }, [advisory.id]);

    return (
        <Popup onClose={onClose} labelledBy="history-title">
            <div>
                <h2 id="history-title" className="text-[17px] font-semibold">History</h2>
                <p className="mt-1 text-sm text-muted-foreground break-words">{advisory.title}</p>
            </div>
            {!historyResult && <SkeletonPanel label="Loading history" lineCount={4} />}
            {historyResult?.errorMessage && <StatusMessage kind="error">{historyResult.errorMessage}</StatusMessage>}
            {historyResult && !historyResult.errorMessage && historyResult.history.length === 0 && <StatusMessage kind="empty">No changes recorded yet.</StatusMessage>}
            {historyResult?.history.length > 0 && (
                <ol className="max-h-[50vh] overflow-y-auto border border-border rounded-control">
                    {historyResult.history.map((entry) => (
                        <li key={entry.id} className="px-3 py-2.5 border-b border-muted last:border-b-0 text-[13px]">
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                                <span className="font-medium capitalize">{entry.action}</span>
                                <span>{entry.user?.name ?? 'Someone'}</span>
                                <span className="text-muted-foreground tabular-nums">{formatDateTime(entry.created_at)}</span>
                            </div>
                            {entry.changes?.length > 0 && (
                                <ul className="mt-1.5 flex flex-col gap-1">
                                    {entry.changes.map((change) => (
                                        <li key={change.field} className="text-muted-foreground break-words">
                                            <span className="text-foreground">{change.field}</span>
                                            {change.old === null ? ': ' : `: ${change.old} → `}
                                            <span className="text-foreground">{String(change.new)}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </li>
                    ))}
                </ol>
            )}
            <div className="flex justify-end">
                <button type="button" onClick={onClose} className={PRIMARY_BUTTON}>Done</button>
            </div>
        </Popup>
    );
}

// Add user with password rules
export function AddUserPopup({ onClose, onChanged }) {
    const [form, setForm] = useState({ name: '', email: '', role: 'viewer', password: '', confirmation: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [result, setResult] = useState(null);

    const setField = (name) => (value) => setForm({ ...form, [name]: value });
    const isReady = form.name.trim().length >= SHORTEST_NAME && isValidEmail(form.email) && arePasswordRulesMet(form.password, form.confirmation);
    const emailError = fieldErrors.email || (form.email && !isValidEmail(form.email) ? 'Enter a valid email address, like name@email.com.' : '');

    const createUser = async (event) => {
        event.preventDefault();

        if (!isReady) {
            return;
        }

        setIsSaving(true);
        setFieldErrors({});
        setServerError('');

        try {
            setResult(await createRecord(USERS_PATH, {
                name: form.name.trim(),
                email: form.email.trim(),
                role: form.role,
                password: form.password,
                password_confirmation: form.confirmation,
            }));
            onChanged();
        } catch (error) {
            setFieldErrors(readServerFieldErrors(error));
            setServerError(getErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    if (result) {
        const user = result.data;

        return (
            <Popup onClose={onClose} labelledBy="user-created-title">
                <SuccessHeader titleId="user-created-title" message={result.message} />
                <DetailList
                    rows={[
                        { name: 'Full name', value: user.name },
                        { name: 'Email', value: user.email },
                        { name: 'Role', value: ROLE_OPTIONS.find((option) => option.value === user.role)?.label },
                        { name: 'Created', value: formatDateTime(user.created_at) },
                    ]}
                />
                <div className="flex justify-end">
                    <button type="button" onClick={onClose} className={PRIMARY_BUTTON}>Done</button>
                </div>
            </Popup>
        );
    }

    return (
        <Popup onClose={onClose} labelledBy="add-user-title">
            <form onSubmit={createUser} noValidate className="flex flex-col gap-3.5">
                <h2 id="add-user-title" className="text-[17px] font-semibold">Add user</h2>
                <TextField label="Full name" value={form.name} onChange={setField('name')} error={fieldErrors.name} autoComplete="off" />
                <TextField label="Email" type="email" value={form.email} onChange={setField('email')} error={emailError} placeholder="name@email.com" autoComplete="off" />
                <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                    Role
                    <select value={form.role} onChange={(event) => setField('role')(event.target.value)} className="h-10 px-3 border border-border rounded-control bg-background text-sm font-normal">
                        {ROLE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                </label>
                <PasswordField label="Password" value={form.password} onChange={setField('password')} error={fieldErrors.password} autoComplete="new-password" />
                <PasswordChecklist password={form.password} confirmation={form.confirmation} />
                <PasswordField label="Confirm password" value={form.confirmation} onChange={setField('confirmation')} autoComplete="new-password" />
                {serverError && Object.keys(fieldErrors).length === 0 && <StatusMessage kind="error">{serverError}</StatusMessage>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className={OUTLINE_BUTTON}>Cancel</button>
                    <button type="submit" disabled={!isReady || isSaving} className={PRIMARY_BUTTON}>{isSaving ? 'Creating…' : 'Create user'}</button>
                </div>
            </form>
        </Popup>
    );
}

// Fields of the Save place popup, the city is already chosen
const SAVE_PLACE_FIELDS = [
    { name: 'label', label: 'Place name', type: 'text', placeholder: 'Home, School, Work…' },
];

// Save place button: log in first, open the popup, or show Saved
// A searched town has no id until someone saves it
export function SavePlaceButton({ city, onSaved }) {
    const { currentUser } = useContext(CurrentUserContext);
    const location = useLocation();
    const [savedCityIds, setSavedCityIds] = useState([]);
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [savedTownKeys, setSavedTownKeys] = useState([]);
    const buttonClasses = 'inline-flex items-center gap-1.5 h-10 px-3.5 border border-border rounded-control text-sm font-medium whitespace-nowrap';
    const currentUserId = currentUser?.id ?? null;

    // Load the cities I saved
    useEffect(() => {
        if (currentUserId === null) {
            return;
        }

        getSavedCityIds()
            .then((cityIds) => setSavedCityIds(cityIds))
            .catch(() => setSavedCityIds([]));
    }, [currentUserId]);

    if (!currentUser) {
        return (
            <Link to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} className={`${buttonClasses} bg-background`}>
                <BookmarkIcon size={SMALL_ICON_SIZE} />
                Save place
            </Link>
        );
    }

    const townKey = city ? `${city.latitude},${city.longitude}` : '';
    const isSaved = city && (savedCityIds.includes(city.id) || savedTownKeys.includes(townKey));

    // A Metro Manila city saves by id, a searched town by name and coordinates
    const savePlace = async ({ label }) => {
        const details = { label: label.trim() };

        if (city.id) {
            return createRecord(SAVED_PLACES_PATH, { ...details, city_id: city.id });
        }

        const { name, province, latitude, longitude } = city;
        return createRecord(SAVED_TOWNS_PATH, { ...details, name, province, latitude, longitude });
    };

    const rememberSaved = () => {
        if (city.id) {
            setSavedCityIds([...savedCityIds, city.id]);
        } else {
            setSavedTownKeys([...savedTownKeys, townKey]);
        }

        onSaved?.();
    };

    return (
        <>
            {isSaved ? (
                <Link to="/saved-places" className={`${buttonClasses} bg-muted`}>
                    <BookmarkIcon size={SMALL_ICON_SIZE} filled />
                    Saved
                </Link>
            ) : (
                <button type="button" onClick={() => setIsPopupOpen(true)} disabled={!city} className={`${buttonClasses} bg-background`}>
                    <BookmarkIcon size={SMALL_ICON_SIZE} />
                    Save place
                </button>
            )}
            {isPopupOpen && (
                <RecordPopup
                    recordName="Place"
                    record={null}
                    title={`Save ${city.name}`}
                    submitLabel="Save place"
                    requiredFieldName="label"
                    fields={SAVE_PLACE_FIELDS}
                    startingValues={{ label: '' }}
                    validate={(values) => findPlaceErrors(values.label)}
                    onSave={savePlace}
                    onClose={() => setIsPopupOpen(false)}
                    onChanged={rememberSaved}
                    extraSavedRows={[{ name: 'City', value: city.name }]}
                    successLink={{ to: '/saved-places', label: 'Go to saved places' }}
                />
            )}
        </>
    );
}
