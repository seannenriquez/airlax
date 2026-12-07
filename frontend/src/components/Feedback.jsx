import { CheckIcon, InfoLetterIcon } from './Icons.jsx';

const SUCCESS_ICON_SIZE = 20;
const HOURS_OF_BARS = 24;

// Popup with a dark backdrop, closes when clicked outside
// fadeIn is off when it replaces another popup, so the backdrop doesn't flash
export function Popup({ onClose, children, labelledBy, fadeIn = true }) {
    const closeOnBackdrop = (event) => {
        if (event.target === event.currentTarget) {
            onClose();
        }
    };

    return (
        <div className={`${fadeIn ? 'popup-fade ' : ''}fixed inset-0 z-[2000] bg-overlay flex items-center justify-center p-4`} onClick={closeOnBackdrop}>
            <div role="dialog" aria-modal="true" aria-labelledby={labelledBy} className="w-full max-w-[420px] max-h-full overflow-y-auto bg-background rounded-panel p-5 flex flex-col gap-3.5">
                {children}
            </div>
        </div>
    );
}

// Ask before deleting or logging out
export function ConfirmPopup({ title, text, confirmLabel, workingLabel, isWorking, errorMessage, onConfirm, onClose }) {
    return (
        <Popup onClose={onClose} labelledBy="confirm-title">
            <h2 id="confirm-title" className="text-[17px] font-semibold break-words">{title}</h2>
            {text && <p className="text-sm text-muted-foreground">{text}</p>}
            {errorMessage && <StatusMessage kind="error">{errorMessage}</StatusMessage>}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onClose} className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium">Cancel</button>
                <button type="button" onClick={onConfirm} disabled={isWorking} className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium disabled:bg-disabled">
                    {isWorking ? workingLabel : confirmLabel}
                </button>
            </div>
        </Popup>
    );
}

// Error or information message
export function StatusMessage({ kind, children }) {
    if (kind === 'error') {
        return <div role="alert" className="border border-border rounded-control px-4 py-3 text-sm">{children}</div>;
    }

    return <div role="status" className="px-1 py-3 text-sm text-muted-foreground">{children}</div>;
}

// Message in the middle of an empty page
export function EmptyState({ message }) {
    return (
        <div role="status" className="flex-1 min-h-[40vh] px-4 py-10 flex items-center justify-center text-center">
            <p className="max-w-[340px] text-sm text-muted-foreground leading-normal">{message}</p>
        </div>
    );
}

// Icon in a thin circle
function CircleMark({ children }) {
    return (
        <div className="w-10 h-10 rounded-full border-[1.5px] border-foreground flex items-center justify-center">
            {children}
        </div>
    );
}

// Check icon in a thin circle
export function SuccessMark() {
    return <CircleMark><CheckIcon size={SUCCESS_ICON_SIZE} /></CircleMark>;
}

// Notice laid out like the success popup but with an "i"; children go under the text
export function InfoPopup({ title, text, children, confirmLabel, cancelLabel, onConfirm, onClose, fadeIn = true }) {
    return (
        <Popup onClose={onClose} labelledBy="info-title" fadeIn={fadeIn}>
            <div className="flex flex-col items-center gap-3 text-center">
                <CircleMark><InfoLetterIcon size={SUCCESS_ICON_SIZE} /></CircleMark>
                <h2 id="info-title" className="text-[17px] font-semibold break-words">{title}</h2>
            </div>
            {text && <p className="text-sm text-muted-foreground">{text}</p>}
            {children}
            <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={onClose} className="h-[38px] px-3.5 border border-border rounded-control text-sm font-medium">{cancelLabel}</button>
                {confirmLabel && <button type="button" onClick={onConfirm} className="h-[38px] px-4 rounded-control bg-primary text-primary-foreground text-sm font-medium">{confirmLabel}</button>}
            </div>
        </Popup>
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

// Rows that each open something, with a detail on the right
export function LinkList({ rows }) {
    return (
        <ul className="border border-border rounded-control">
            {rows.map((row) => (
                <li key={row.key} className="border-b border-muted last:border-b-0">
                    <button type="button" onClick={row.onClick} className="w-full flex justify-between gap-4 px-3 py-2.5 text-[13px] text-left hover:bg-muted-subtle">
                        <span className="font-medium underline underline-offset-2 break-words">{row.label}</span>
                        <span className="text-muted-foreground tabular-nums whitespace-nowrap">{row.detail}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}

// Rows of name and value
export function DetailList({ rows }) {
    return (
        <dl className="border border-border rounded-control">
            {rows.map((row) => (
                <div key={row.name} className="flex justify-between gap-4 px-3 py-2.5 border-b border-muted last:border-b-0 text-[13px]">
                    <dt className="text-muted-foreground">{row.name}</dt>
                    <dd className="font-medium text-right break-all">{row.value}</dd>
                </div>
            ))}
        </dl>
    );
}

// Rows of field, old value and new value
export function ChangeList({ changes }) {
    return (
        <div className="border border-border rounded-control" aria-label="What changed">
            {changes.map((change) => (
                <div key={change.field} className="flex justify-between gap-4 px-3 py-2.5 border-b border-muted last:border-b-0 text-[13px]">
                    <span className="text-muted-foreground">{change.field}</span>
                    <span className="text-right">
                        <span className="text-muted-foreground">{String(change.old)}</span>
                        <span aria-hidden="true"> → </span>
                        <span className="sr-only"> changed to </span>
                        <span className="font-medium">{String(change.new)}</span>
                    </span>
                </div>
            ))}
        </div>
    );
}

// One grey placeholder shape
export function SkeletonBlock({ className }) {
    return <div className={`bg-muted rounded-item ${className}`} aria-hidden="true" />;
}

// Tells screen readers something is loading
function SkeletonArea({ label, className, children }) {
    return (
        <div role="status" className={className}>
            <span className="sr-only">{label}</span>
            {children}
        </div>
    );
}

// Numbers 0 to count - 1, for drawing placeholder rows
const countTo = (count) => [...Array(count).keys()];

// A bordered panel with a title and lines of text
export function SkeletonPanel({ label, lineCount = 3 }) {
    return (
        <SkeletonArea label={label} className="border border-border rounded-panel p-[18px] flex flex-col gap-3">
            <SkeletonBlock className="h-5 w-32" />
            {countTo(lineCount).map((line) => <SkeletonBlock key={line} className="h-4 w-full" />)}
        </SkeletonArea>
    );
}

// The Main Statistics card while it loads
export function SkeletonStatistics({ label }) {
    return (
        <SkeletonArea label={label} className="border border-border rounded-panel p-[18px] flex flex-col gap-4">
            <SkeletonBlock className="h-5 w-36" />
            <div className="flex items-end gap-3.5">
                <SkeletonBlock className="h-16 w-24" />
                <div className="flex flex-col gap-2 pb-1">
                    <SkeletonBlock className="h-4 w-24" />
                    <SkeletonBlock className="h-3 w-32" />
                </div>
            </div>
            <SkeletonBlock className="h-2.5 w-full" />
            <div className="grid grid-cols-3 gap-2">
                <SkeletonBlock className="h-10" />
                <SkeletonBlock className="h-10" />
                <SkeletonBlock className="h-10" />
            </div>
            <div className="flex items-end gap-[3px] h-16">
                {countTo(HOURS_OF_BARS).map((bar) => <SkeletonBlock key={bar} className="flex-1 h-10 rounded-[2px]" />)}
            </div>
        </SkeletonArea>
    );
}

// Table rows while a list loads
export function SkeletonTable({ label, rowCount = 5 }) {
    return (
        <SkeletonArea label={label} className="border-y md:border border-border md:rounded-panel">
            <div className="hidden md:flex px-5 py-3 border-b border-border">
                <SkeletonBlock className="h-3 w-24" />
            </div>
            {countTo(rowCount).map((row) => (
                <div key={row} className="px-4 md:px-5 py-3.5 border-b border-muted last:border-b-0 flex items-center gap-4">
                    <SkeletonBlock className="h-4 flex-[2]" />
                    <SkeletonBlock className="hidden md:block h-4 flex-1" />
                    <SkeletonBlock className="hidden md:block h-4 flex-1" />
                    <SkeletonBlock className="h-[34px] w-[34px] md:w-28" />
                </div>
            ))}
        </SkeletonArea>
    );
}

// Small cards in a row while the forecast loads
export function SkeletonCards({ label, cardCount = 12 }) {
    return (
        <SkeletonArea label={label} className="border border-border rounded-panel p-4 md:p-5 flex flex-col gap-3.5">
            <SkeletonBlock className="h-5 w-32" />
            <div className="flex gap-2 overflow-hidden">
                {countTo(cardCount).map((card) => <SkeletonBlock key={card} className="flex-[1_0_76px] h-[150px] rounded-control" />)}
            </div>
        </SkeletonArea>
    );
}

// Count cards while the dashboard loads
export function SkeletonCountCards({ label, cardCount }) {
    return (
        <SkeletonArea label={label} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {countTo(cardCount).map((card) => (
                <div key={card} className="border border-border rounded-panel p-4 flex flex-col gap-2">
                    <SkeletonBlock className="h-3 w-20" />
                    <SkeletonBlock className="h-8 w-12" />
                </div>
            ))}
        </SkeletonArea>
    );
}
