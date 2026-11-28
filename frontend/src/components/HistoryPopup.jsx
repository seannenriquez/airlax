import { useEffect, useState } from 'react';
import Popup from './Popup.jsx';
import StatusMessage from './StatusMessage.jsx';
import { SkeletonPanel } from './Skeleton.jsx';
import { getAdvisoryHistory } from '../api/admin.js';
import { getErrorMessage } from '../logic/errors.js';
import { formatDateTime } from '../logic/dates.js';

function HistoryPopup({ advisory, onClose }) {
    const [historyResult, setHistoryResult] = useState(null);

    // Load the history
    useEffect(function loadHistory() {
        getAdvisoryHistory(advisory.id)
            .then(function saveHistory(data) {
                setHistoryResult({
                    history: data.history,
                    errorMessage: '',
                });
            })
            .catch(function showError(error) {
                setHistoryResult({
                    history: [],
                    errorMessage: getErrorMessage(error),
                });
            });
    }, [advisory.id]);

    return (
        <Popup onClose={onClose} labelledBy="history-title">
            <div>
                <h2 id="history-title" className="text-[17px] font-semibold">History</h2>
                <p className="mt-1 text-sm text-muted-foreground break-words">{advisory.title}</p>
            </div>
            {historyResult === null ? <SkeletonPanel label="Loading history" lineCount={4} /> : null}
            {historyResult !== null && historyResult.errorMessage !== '' ? (
                <StatusMessage kind="error">{historyResult.errorMessage}</StatusMessage>
            ) : null}
            {historyResult !== null && historyResult.errorMessage === '' && historyResult.history.length === 0 ? (
                <StatusMessage kind="empty">No changes recorded yet.</StatusMessage>
            ) : null}
            {historyResult !== null && historyResult.history.length > 0 ? (
                <ol className="max-h-[50vh] overflow-y-auto border border-border rounded-control">
                    {historyResult.history.map(function renderEntry(entry) {
                        const changes = entry.changes || [];

                        return (
                            <li key={entry.id} className="px-3 py-2.5 border-b border-muted last:border-b-0 text-[13px]">
                                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                                    <span className="font-medium capitalize">{entry.action}</span>
                                    <span>{entry.user ? entry.user.name : 'Someone'}</span>
                                    <span className="text-muted-foreground tabular-nums">{formatDateTime(entry.created_at)}</span>
                                </div>
                                {changes.length > 0 ? (
                                    <ul className="mt-1.5 flex flex-col gap-1">
                                        {changes.map(function renderChange(change) {
                                            return (
                                                <li key={change.field} className="text-muted-foreground break-words">
                                                    <span className="text-foreground">{change.field}</span>
                                                    {change.old === null ? ': ' : ': ' + String(change.old) + ' → '}
                                                    <span className="text-foreground">{String(change.new)}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : null}
                            </li>
                        );
                    })}
                </ol>
            ) : null}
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

export default HistoryPopup;
