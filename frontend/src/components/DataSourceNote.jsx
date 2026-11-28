import { formatDateTime } from '../logic/dates.js';

function DataSourceNote({ reading, isStale }) {
    return (
        <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
            <span className="tabular-nums">Updated {formatDateTime(reading.recorded_at)}</span>
            {isStale ? (
                <p role="status" className="text-foreground">
                    Live data could not be loaded, so this is the last saved reading.
                </p>
            ) : null}
        </div>
    );
}

export default DataSourceNote;
