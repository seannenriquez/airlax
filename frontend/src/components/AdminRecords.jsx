import { useState } from 'react';
import ConfirmPopup from './ConfirmPopup.jsx';
import Pagination from './Pagination.jsx';
import StatusMessage from './StatusMessage.jsx';
import { TrashIcon } from './Icons.jsx';
import { deleteRecord, forceDeleteRecord, restoreRecord } from '../api/admin.js';
import { getErrorMessage } from '../logic/errors.js';
import { formatDate, formatDateTime } from '../logic/dates.js';

const ACTION_ICON_SIZE = 16;

function AdminRecords({ list, basePath, itemName, getRecordLabel, columns, getPhoneRow, onView, renderExtraActions }) {
    const [confirmAction, setConfirmAction] = useState(null);
    const [isConfirming, setIsConfirming] = useState(false);
    const [confirmError, setConfirmError] = useState('');
    const [actionError, setActionError] = useState('');

    async function runConfirmedAction() {
        setIsConfirming(true);
        setConfirmError('');

        try {
            if (confirmAction.kind === 'delete') {
                await deleteRecord(basePath, confirmAction.record.id);
            } else {
                await forceDeleteRecord(basePath, confirmAction.record.id);
            }

            setConfirmAction(null);
            list.refresh();
        } catch (error) {
            setConfirmError(getErrorMessage(error));
        } finally {
            setIsConfirming(false);
        }
    }

    async function restoreThis(record) {
        setActionError('');

        try {
            await restoreRecord(basePath, record.id);
            list.refresh();
        } catch (error) {
            setActionError(getErrorMessage(error));
        }
    }

    function askToDelete(record, kind) {
        setConfirmError('');
        setConfirmAction({
            kind: kind,
            record: record,
        });
    }

    // Buttons at the end of a row
    function renderActions(record) {
        if (list.isShowingDeleted) {
            return (
                <div className="flex shrink-0 justify-end gap-2">
                    <button
                        type="button"
                        onClick={function restoreRecordNow() {
                            restoreThis(record);
                        }}
                        className="h-[34px] px-3 border border-border rounded-control text-[13px] font-medium"
                    >
                        Restore
                    </button>
                    <button
                        type="button"
                        onClick={function deleteForGood() {
                            askToDelete(record, 'force');
                        }}
                        aria-label={'Delete ' + getRecordLabel(record) + ' for good'}
                        className="h-[34px] w-[34px] md:w-auto md:px-3 rounded-control bg-primary text-primary-foreground text-[13px] font-medium flex items-center justify-center whitespace-nowrap"
                    >
                        <span className="md:hidden"><TrashIcon size={ACTION_ICON_SIZE} /></span>
                        <span className="hidden md:inline">Delete for good</span>
                    </button>
                </div>
            );
        }

        return (
            <div className="flex shrink-0 justify-end gap-2">
                <button
                    type="button"
                    onClick={function viewRecord() {
                        onView(record);
                    }}
                    className="h-[34px] px-3 border border-border rounded-control text-[13px] font-medium"
                >
                    View
                </button>
                {renderExtraActions ? renderExtraActions(record) : null}
                <button
                    type="button"
                    onClick={function deleteThis() {
                        askToDelete(record, 'delete');
                    }}
                    aria-label={'Delete ' + getRecordLabel(record)}
                    className="w-[34px] h-[34px] rounded-control bg-primary text-primary-foreground flex items-center justify-center"
                >
                    <TrashIcon size={ACTION_ICON_SIZE} />
                </button>
            </div>
        );
    }

    let emptyMessage = 'Nothing here yet.';

    if (list.isShowingDeleted) {
        emptyMessage = 'Recently deleted is empty.';
    } else if (list.search !== '') {
        emptyMessage = 'No ' + itemName.slice(0, -1) + ' matches “' + list.search + '”';
    } else if (list.isFiltered) {
        emptyMessage = 'No ' + itemName + ' match this filter.';
    }

    let tableColumns = columns;

    if (list.isShowingDeleted) {
        tableColumns = [
            columns[0],
            {
                label: 'Deleted on',
                render: function renderDeletedOn(record) {
                    return formatDateTime(record.deleted_at);
                },
            },
        ];
    }

    return (
        <>
            {actionError !== '' ? <div className="px-4 md:p-0"><StatusMessage kind="error">{actionError}</StatusMessage></div> : null}
            {list.isLoading ? <div className="px-4 md:p-0"><StatusMessage kind="loading">Loading {itemName}…</StatusMessage></div> : null}
            {list.listError !== '' ? <div className="px-4 md:p-0"><StatusMessage kind="error">{list.listError}</StatusMessage></div> : null}
            {!list.isLoading && list.listError === '' && list.records.length === 0 ? (
                <div className="px-4 md:p-0"><StatusMessage kind="empty">{emptyMessage}</StatusMessage></div>
            ) : null}

            {list.records.length > 0 ? (
                <section className="border-y md:border border-border md:rounded-panel overflow-hidden">
                    <div className="hidden md:block overflow-x-auto">
                        <table className="data-table w-full border-collapse">
                            <thead>
                                <tr>
                                    {tableColumns.map(function renderHeader(column, index) {
                                        return <th key={column.label} className={index === 0 ? 'pl-5' : ''}>{column.label}</th>;
                                    })}
                                    <th className="pr-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {list.records.map(function renderRow(record) {
                                    return (
                                        <tr key={record.id}>
                                            {tableColumns.map(function renderCell(column, index) {
                                                return (
                                                    <td key={column.label} className={(index === 0 ? 'pl-5 font-medium ' : '') + 'tabular-nums'}>
                                                        {column.render(record)}
                                                    </td>
                                                );
                                            })}
                                            <td className="pr-5">{renderActions(record)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <ul className="md:hidden">
                        {list.records.map(function renderPhoneRow(record) {
                            const phoneRow = getPhoneRow(record);

                            return (
                                <li key={record.id} className="px-4 py-3 border-b border-muted last:border-b-0 flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="font-medium truncate">{phoneRow.title}</div>
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
                                            {phoneRow.tag ? <span className="px-1.5 py-px rounded-tag bg-muted text-xs">{phoneRow.tag}</span> : null}
                                            {phoneRow.detail ? <span className="tabular-nums">{phoneRow.detail}</span> : null}
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                                            {list.isShowingDeleted ? 'Deleted ' + formatDate(record.deleted_at) : phoneRow.updatedLine}
                                        </div>
                                    </div>
                                    {renderActions(record)}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ) : null}

            <Pagination
                pageData={list.pageData}
                itemName={list.isShowingDeleted ? 'deleted ' + itemName : itemName}
                onChangePage={list.changePage}
            />

            {confirmAction !== null ? (
                <ConfirmPopup
                    title={confirmAction.kind === 'delete'
                        ? 'Delete “' + getRecordLabel(confirmAction.record) + '”?'
                        : 'Delete “' + getRecordLabel(confirmAction.record) + '” for good?'}
                    text={confirmAction.kind === 'delete' ? 'It moves to Recently deleted, where you can restore it.' : "This can't be undone."}
                    confirmLabel={confirmAction.kind === 'delete' ? 'Delete' : 'Delete for good'}
                    workingLabel="Deleting…"
                    isWorking={isConfirming}
                    errorMessage={confirmError}
                    onConfirm={runConfirmedAction}
                    onClose={function closeConfirm() {
                        setConfirmAction(null);
                    }}
                />
            ) : null}
        </>
    );
}

export default AdminRecords;
