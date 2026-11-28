import { CheckIcon } from './Icons.jsx';

const SUCCESS_ICON_SIZE = 20;

export function SuccessMark() {
    return (
        <div className="w-10 h-10 rounded-full border-[1.5px] border-foreground flex items-center justify-center">
            <CheckIcon size={SUCCESS_ICON_SIZE} />
        </div>
    );
}

// Check and message, centered
export function SuccessHeader({ titleId, message }) {
    return (
        <div className="flex flex-col items-center gap-3 text-center">
            <SuccessMark />
            <h2 id={titleId} className="text-[17px] font-semibold break-words">{message}</h2>
        </div>
    );
}

// Rows of name and value
export function DetailList({ rows }) {
    return (
        <dl className="border border-border rounded-control">
            {rows.map(function renderRow(row) {
                return (
                    <div key={row.name} className="flex justify-between gap-4 px-3 py-2.5 border-b border-muted last:border-b-0 text-[13px]">
                        <dt className="text-muted-foreground">{row.name}</dt>
                        <dd className="font-medium text-right break-all">{row.value}</dd>
                    </div>
                );
            })}
        </dl>
    );
}

// Rows of field, old value and new value
export function ChangeList({ changes }) {
    return (
        <div className="border border-border rounded-control" aria-label="What changed">
            {changes.map(function renderChange(change) {
                return (
                    <div key={change.field} className="flex justify-between gap-4 px-3 py-2.5 border-b border-muted last:border-b-0 text-[13px]">
                        <span className="text-muted-foreground">{change.field}</span>
                        <span className="text-right">
                            <span className="text-muted-foreground">{String(change.old)}</span>
                            <span aria-hidden="true"> → </span>
                            <span className="sr-only"> changed to </span>
                            <span className="font-medium">{String(change.new)}</span>
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
