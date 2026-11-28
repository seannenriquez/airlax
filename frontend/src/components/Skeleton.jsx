const DEFAULT_LINE_COUNT = 3;
const DEFAULT_ROW_COUNT = 5;
const DEFAULT_CARD_COUNT = 12;
const HOURS_OF_BARS = 24;

// One grey placeholder shape
export function SkeletonBlock({ className }) {
    return <div className={'bg-muted rounded-item ' + className} aria-hidden="true" />;
}

// Wrapper that tells screen readers something is loading
function SkeletonArea({ label, className, children }) {
    return (
        <div role="status" className={className}>
            <span className="sr-only">{label}</span>
            {children}
        </div>
    );
}

// A bordered panel with a title and lines of text
export function SkeletonPanel({ label, lineCount = DEFAULT_LINE_COUNT }) {
    const lines = [];

    for (let lineNumber = 0; lineNumber < lineCount; lineNumber++) {
        lines.push(<SkeletonBlock key={lineNumber} className="h-4 w-full" />);
    }

    return (
        <SkeletonArea label={label} className="border border-border rounded-panel p-[18px] flex flex-col gap-3">
            <SkeletonBlock className="h-5 w-32" />
            {lines}
        </SkeletonArea>
    );
}

// The Main Statistics card while it loads
export function SkeletonStatistics({ label }) {
    const bars = [];

    for (let barNumber = 0; barNumber < HOURS_OF_BARS; barNumber++) {
        bars.push(<SkeletonBlock key={barNumber} className="flex-1 h-10 rounded-[2px]" />);
    }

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
            <div className="flex items-end gap-[3px] h-16">{bars}</div>
        </SkeletonArea>
    );
}

// Table rows while a list loads
export function SkeletonTable({ label, rowCount = DEFAULT_ROW_COUNT }) {
    const rows = [];

    for (let rowNumber = 0; rowNumber < rowCount; rowNumber++) {
        rows.push(
            <div key={rowNumber} className="px-4 md:px-5 py-3.5 border-b border-muted last:border-b-0 flex items-center gap-4">
                <SkeletonBlock className="h-4 flex-[2]" />
                <SkeletonBlock className="hidden md:block h-4 flex-1" />
                <SkeletonBlock className="hidden md:block h-4 flex-1" />
                <SkeletonBlock className="h-[34px] w-[34px] md:w-28" />
            </div>,
        );
    }

    return (
        <SkeletonArea label={label} className="border-y md:border border-border md:rounded-panel">
            <div className="hidden md:flex px-5 py-3 border-b border-border">
                <SkeletonBlock className="h-3 w-24" />
            </div>
            {rows}
        </SkeletonArea>
    );
}

// Small cards in a row while the forecast loads
export function SkeletonCards({ label, cardCount = DEFAULT_CARD_COUNT }) {
    const cards = [];

    for (let cardNumber = 0; cardNumber < cardCount; cardNumber++) {
        cards.push(<SkeletonBlock key={cardNumber} className="flex-[1_0_76px] h-[150px] rounded-control" />);
    }

    return (
        <SkeletonArea label={label} className="border border-border rounded-panel p-4 md:p-5 flex flex-col gap-3.5">
            <SkeletonBlock className="h-5 w-32" />
            <div className="flex gap-2 overflow-hidden">{cards}</div>
        </SkeletonArea>
    );
}

// Count cards while the dashboard loads
export function SkeletonCountCards({ label, cardCount }) {
    const cards = [];

    for (let cardNumber = 0; cardNumber < cardCount; cardNumber++) {
        cards.push(
            <div key={cardNumber} className="border border-border rounded-panel p-4 flex flex-col gap-2">
                <SkeletonBlock className="h-3 w-20" />
                <SkeletonBlock className="h-8 w-12" />
            </div>,
        );
    }

    return (
        <SkeletonArea label={label} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {cards}
        </SkeletonArea>
    );
}
